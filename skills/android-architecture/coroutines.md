# Coroutine & Flow Patterns

> **When to read:** Any task involving `launch`, `async`, `Flow`, `collect`, `debounce`, `combine`, `dispatcher`, `suspend`.
> **Prerequisite:** Basic coroutine safety rules are in [kotlin-idioms.md](kotlin-idioms.md). This file goes deeper.

---

## Dispatcher Rules

### Always inject, never hardcode

```kotlin
// ❌ WRONG: Hardcoded dispatcher
viewModelScope.launch(Dispatchers.IO) { ... }

// ✅ CORRECT: Injected dispatcher (testable)
@HiltViewModel
class HomeViewModel @Inject constructor(
    private val repository: HomeRepository,
    @IoDispatcher private val ioDispatcher: CoroutineDispatcher,
) : BaseViewModelWithViewEffect<...>(...) {

    private fun loadData() {
        viewModelScope.launch(ioDispatcher) {
            val result = repository.fetchItems()
            // update state on any thread — StateFlow is thread-safe
            viewModelState.update { it.copy(items = result) }
        }
    }
}
```

### Which dispatcher for what

| Dispatcher | Use for | Examples |
|-----------|---------|---------|
| `Main` (default) | UI work, state updates | `viewModelScope.launch { }` |
| `IO` | Network, database, file I/O | API calls, Room queries, DataStore |
| `Default` | CPU-intensive computation | Sorting large lists, JSON parsing, image processing |
| `Main.immediate` | Already on Main, avoid re-dispatch | Side effects that must run synchronously on Main |

> **Rule:** `viewModelScope.launch` defaults to `Main`. For IO work, always specify `ioDispatcher`.

---

## Structured Concurrency

### Parallel requests

```kotlin
// ❌ WRONG: Sequential (slow)
val user = repository.getUser(id)
val posts = repository.getUserPosts(id)
// total time = user_time + posts_time

// ✅ CORRECT: Parallel (fast)
viewModelScope.launch(ioDispatcher) {
    val userDeferred = async { repository.getUser(id) }
    val postsDeferred = async { repository.getUserPosts(id) }

    val user = userDeferred.await()
    val posts = postsDeferred.await()
    // total time = max(user_time, posts_time)

    viewModelState.update { it.copy(user = user, posts = posts) }
}
```

### Timeout protection

```kotlin
// ✅ Prevent hanging requests
viewModelScope.launch(ioDispatcher) {
    val result = withTimeoutOrNull(10_000L) {
        repository.fetchLargeData()
    }
    if (result == null) {
        viewModelState.update { it.copy(error = "Request timed out") }
    }
}
```

### Scope cancellation awareness

```kotlin
// ❌ WRONG: Work continues after ViewModel is cleared
GlobalScope.launch { repository.syncData() }

// ✅ CORRECT: Auto-cancelled when ViewModel is cleared
viewModelScope.launch { repository.syncData() }

// ✅ CORRECT: Check cancellation in long loops
viewModelScope.launch(ioDispatcher) {
    items.forEach { item ->
        ensureActive() // throws CancellationException if cancelled
        processItem(item)
    }
}
```

---

## Exception Handling

### CancellationException — NEVER swallow

```kotlin
// ❌ WRONG: Swallows CancellationException → breaks structured concurrency
viewModelScope.launch {
    try {
        fetchData()
    } catch (e: Exception) {
        // CancellationException caught here = BUG
        handleError(e)
    }
}

// ✅ CORRECT: Re-throw CancellationException
viewModelScope.launch {
    try {
        fetchData()
    } catch (e: CancellationException) {
        throw e  // ALWAYS re-throw
    } catch (e: IOException) {
        viewModelState.update { it.copy(error = e.message) }
    }
}

// ✅ BETTER: Use project's Result.reduce() pattern
viewModelScope.launch(ioDispatcher) {
    useCase().reduce(
        onSuccess = { _, data ->
            viewModelState.update { it.copy(items = data, isLoading = false) }
        },
        onError = { message, _ ->
            viewModelState.update { it.copy(error = message, isLoading = false) }
            emitEffect(Effect.ShowSnackbar(message))
        },
        onDone = { }
    )
}
```

### SupervisorJob — isolate child failures

```kotlin
// ❌ WRONG: One failure cancels ALL children
viewModelScope.launch {
    launch { task1() } // if this fails...
    launch { task2() } // ...this gets cancelled too
}

// ✅ CORRECT: Child failures are independent
viewModelScope.launch {
    supervisorScope {
        launch { task1() } // if this fails...
        launch { task2() } // ...this continues running
    }
}
```

---

## Flow Patterns

### Search with debounce

```kotlin
// ✅ Standard search pattern
private fun observeSearch() {
    viewModelScope.launch {
        searchQuery
            .debounce(300L)
            .distinctUntilChanged()
            .filter { it.length >= 2 }  // min query length
            .flatMapLatest { query ->
                repository.search(query)  // cancels previous search
            }
            .catch { e -> emit(emptyList()) }  // graceful fallback
            .collect { results ->
                viewModelState.update { it.copy(searchResults = results) }
            }
    }
}
```

### Combine multiple flows

```kotlin
// ✅ Merge multiple data sources into single state
private fun observeState() {
    viewModelScope.launch {
        combine(
            repository.observeUser(),
            repository.observeSettings(),
            repository.observeNotifications(),
        ) { user, settings, notifications ->
            viewModelState.update { state ->
                state.copy(
                    user = user,
                    settings = settings,
                    notificationCount = notifications.size,
                )
            }
        }.collect()
    }
}
```

### StateFlow vs SharedFlow

| | `StateFlow` | `SharedFlow` |
|---|---|---|
| **Purpose** | Continuous state | One-shot events |
| **Initial value** | Required | Not required |
| **Replays** | Always latest value (replay = 1) | Configurable (default = 0) |
| **Collect in Compose** | `collectAsStateWithLifecycle()` | `LaunchedEffect { flow.collect { } }` |
| **Use for** | UiState, loading, data | Navigation, snackbar, toast |

### Flow operators quick reference

| Operator | Use when | Example |
|----------|----------|---------|
| `map` | Transform each emission | `.map { it.toUiModel() }` |
| `filter` | Skip unwanted emissions | `.filter { it.isValid }` |
| `debounce` | Wait for pause in emissions | `.debounce(300L)` for search |
| `distinctUntilChanged` | Skip duplicates | After `debounce` in search |
| `flatMapLatest` | Cancel previous, start new | Search query changes |
| `combine` | Merge multiple flows | Multiple data sources → single state |
| `conflate` | Skip backed-up emissions | High-frequency updates (e.g., sensor data) |
| `catch` | Handle upstream errors | `.catch { emit(fallback) }` |
| `onStart` | Emit before first value | `.onStart { emit(Loading) }` |
| `onEach` | Side effect per emission | `.onEach { Log.d(TAG, "Got: $it") }` |
| `stateIn` | Convert Flow → StateFlow | In ViewModel for Compose |
| `shareIn` | Share Flow among collectors | Expensive computation shared by multiple consumers |

### stateIn — correct usage

```kotlin
// ❌ WRONG: stateIn on every collect (creates new flow each time)
fun getUiState() = viewModelState.map { it.toUiState() }
    .stateIn(viewModelScope, SharingStarted.Eagerly, UiState())

// ✅ CORRECT: stateIn as property (created once)
val uiState: StateFlow<UiState> = viewModelState
    .map { it.toUiState() }
    .stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = viewModelState.value.toUiState()
    )
```

| SharingStarted | Use when |
|----------------|----------|
| `Eagerly` | Always need latest value, even without collectors |
| `Lazily` | Start on first collector, never stop |
| `WhileSubscribed(5_000)` | **Recommended** — stops 5s after last collector leaves (handles config changes) |

---

## Anti-Patterns

| ❌ NEVER | ✅ ALWAYS | Why |
|----------|----------|-----|
| `runBlocking` in ViewModel/UI | `viewModelScope.launch` | Blocks thread, causes ANR |
| `GlobalScope.launch` | `viewModelScope.launch` | No lifecycle, leaks work |
| Catch generic `Exception` | Catch specific + re-throw `CancellationException` | Breaks structured concurrency |
| `Dispatchers.IO` hardcoded | `@IoDispatcher` injected | Not testable |
| `flow { while(true) { ... } }` without delay | Add `delay()` or use `conflate` | Infinite loop, burns CPU |
| `collect` in `init {}` without launch | Wrap in `viewModelScope.launch` | `collect` is suspend, needs scope |
| `.stateIn()` inside function body | `.stateIn()` as val property | Creates new StateFlow per call |
| `MutableStateFlow` exposed publicly | Expose as `StateFlow` (read-only) | Encapsulation |
