# Kotlin Idioms — AI Common Mistakes

> **When to read:** Any Kotlin code generation task. These are patterns AI frequently gets wrong.

---

## Idiomatic Kotlin vs Java-style

| ❌ Java-style Kotlin | ✅ Idiomatic Kotlin | Note |
|----------------------|---------------------|------|
| `sealed class UiState` | `sealed interface UiState` | Prefer `sealed interface` — no constructor overhead, allows multiple inheritance |
| `if (x != null) { x.doSomething() }` | `x?.doSomething()` | Safe call operator |
| `fun getType(): String { return type }` | `val type: String get() = ...` | Property access pattern |
| `class Id(val value: String)` | `@JvmInline value class Id(val value: String)` | Value class for type-safe wrappers, zero allocation |
| `list.filter { }.map { }` (2 allocations) | `list.asSequence().filter { }.map { }.toList()` | Use `Sequence` for large collections with chained operations |
| `when (x) { ... else -> ... }` on sealed type | Remove `else` branch for sealed types | Compiler enforces exhaustiveness without `else` |
| `object : ClickListener { override fun onClick() {} }` | SAM conversion: `ClickListener { }` | Kotlin SAM for Java interfaces |
| `"Hello " + name + "!"` | `"Hello $name!"` or `"Hello ${user.name}!"` | String templates |
| `try { } catch (e: Exception) { }` | `runCatching { }` or `Result.reduce()` | Use project's Result pattern |
| `companion object { const val TAG = "MyClass" }` | Top-level `private const val TAG = "MyClass"` | Avoid companion object for simple constants |

---

## Coroutine Patterns

```kotlin
// ❌ WRONG: Blocking main thread
runBlocking { repository.fetchData() }

// ✅ CORRECT: Suspend in ViewModel scope
viewModelScope.launch {
    val result = withContext(ioDispatcher) { repository.fetchData() }
    result.reduce(onSuccess = { ... }, onFailure = { ... })
}

// ❌ WRONG: Fire-and-forget without scope
GlobalScope.launch { ... }

// ✅ CORRECT: Structured concurrency
viewModelScope.launch { ... }  // Auto-cancelled on ViewModel clear
```

---

## Flow Collection Patterns

```kotlin
// ❌ WRONG: Collecting in Composable without lifecycle awareness
LaunchedEffect(Unit) {
    viewModel.events.collect { handleEvent(it) }  // Leaks!
}

// ✅ CORRECT: Lifecycle-aware state collection
val uiState by viewModel.uiState.collectAsStateWithLifecycle()

// ✅ CORRECT: One-shot effects via ViewEffect
LaunchedEffect(Unit) {
    viewModel.effect.collect { effect ->
        when (effect) {
            is Effect.Navigate -> navController.navigate(effect.route)
            is Effect.ShowToast -> { /* ... */ }
        }
    }
}
```

---

## Scope Functions

```kotlin
// ❌ Verbose
val user = getUser()
if (user != null) {
    user.name = "Updated"
    user.save()
}

// ✅ Concise
getUser()?.apply {
    name = "Updated"
    save()
}

// Use `let` for nullable transformations
val length = name?.let { it.trim().length } ?: 0

// Use `also` for side effects (logging, debugging)
return result.also { Log.d(TAG, "Result: $it") }

// Use `run` for scoped operations
val result = service.run {
    configure()
    execute()
}
```
