# Recomposition & Performance

> **When to read:** Any task involving `recompose`, `performance`, `skip`, `stable`, `unstable`, `lambda`, `remember`, `derivedStateOf`, `key`, `ImmutableList`, `@Stable`, `@Immutable`, `snapshotFlow`, `expensive computation`, `unnecessary recomposition`.

---

## How Recomposition Works

```
State changes → Compose schedules recomposition
→ Only composables that READ the changed state recompose
→ Composables whose inputs did NOT change are SKIPPED (if stable)
```

> **Key insight:** Compose skips recomposition only if it can prove all parameters are **equal to previous values**. This requires parameters to be **stable**.

---

## Stability — Requirements to SKIP recomposition

### What makes a type Stable?

| Stable ✅ | Unstable ❌ | Fix |
|-----------|------------|-----|
| `data class` with all `val` primitive/stable fields | `data class` with `var` field | Make all fields `val` |
| `Boolean`, `Int`, `String`, `Float` | `List<T>`, `Map<K,V>`, `Set<T>` (Kotlin stdlib) | Use `ImmutableList` / `ImmutableMap` |
| `@Immutable` annotated class | `data class` containing `List<T>` | Annotate with `@Immutable` |
| `@Stable` annotated class | Class with mutable internal state | Annotate with `@Stable` (promise stability) |
| `ImmutableList<T>` (kotlinx) | `ArrayList`, `MutableList` | `toPersistentList()` |

```kotlin
// ❌ UNSTABLE → Compose cannot skip
data class User(val id: String, var name: String)          // var field
data class User(val id: String, val tags: List<String>)    // stdlib List = unstable

// ✅ STABLE → Compose can skip
data class User(val id: String, val name: String)          // all val primitives

// ✅ FIX 1: ImmutableList (kotlinx.collections.immutable)
data class User(val id: String, val tags: ImmutableList<String>)

// ✅ FIX 2: @Immutable annotation (promise: fields never change after construction)
@Immutable
data class User(val id: String, val tags: List<String>)

// ✅ FIX 3: @Stable (promise: notifyChange when equal() changes)
@Stable
class UserHolder(val id: String) {
    var name by mutableStateOf("")   // changes tracked by Compose
}
```

### UiState Pattern — Always Stable

```kotlin
// ✅ Correct UiState — all fields immutable + ImmutableList
@Immutable
data class HomeUiState(
    val isLoading: Boolean = false,
    val items: ImmutableList<Item> = persistentListOf(),
    val errorMessage: String? = null,
)

// ViewModel — convert to ImmutableList before exposing
val uiState: StateFlow<HomeUiState> = viewModelState
    .map { state ->
        HomeUiState(
            isLoading = state.isLoading,
            items = state.items.toPersistentList(),  // ← critical
        )
    }
    .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), HomeUiState())
```

---

## Narrow Recomposition Scope

> **Rule:** Smaller composable = narrower recomposition scope = less work.

```kotlin
// ❌ WRONG: Entire Screen recomposes when ANY state changes
@Composable
fun HomeScreen(viewModel: HomeViewModel = hiltViewModel()) {
    val uiState by viewModel.uiState.collectAsStateWithLifecycle()
    Column {
        Text(uiState.userName)         // userName change → entire Column recomposes
        ExpensiveList(uiState.items)   // → pointless recomposition
        Counter(uiState.count)
    }
}

// ✅ CORRECT: Each composable owns its state slice → skips independently
@Composable
fun HomeScreen(viewModel: HomeViewModel = hiltViewModel()) {
    val uiState by viewModel.uiState.collectAsStateWithLifecycle()
    Column {
        UserHeader(name = uiState.userName)      // Recomposes only when userName changes
        ItemList(items = uiState.items)           // Recomposes only when items change
        CounterBadge(count = uiState.count)      // Recomposes only when count changes
    }
}
```

### Split state reads to minimize scope

```kotlin
// ❌ WRONG: Read state at top level → taints entire parent scope
@Composable
fun FeedScreen(viewModel: FeedViewModel) {
    val items by viewModel.items.collectAsStateWithLifecycle()
    val isLoading by viewModel.isLoading.collectAsStateWithLifecycle()
    // Either state change causes FeedScreen to recompose

    LazyColumn {
        items(items, key = { it.id }) { item ->
            ItemCard(item)
        }
    }
    if (isLoading) LoadingOverlay()
}

// ✅ CORRECT: Push state reads down to leaf composables
@Composable
fun FeedScreen(viewModel: FeedViewModel) {
    // Defer reads — pass lambdas / state references instead of values
    FeedContent(
        itemsProvider = { viewModel.items.collectAsStateWithLifecycle().value },
        isLoadingProvider = { viewModel.isLoading.collectAsStateWithLifecycle().value },
    )
}
// Simpler alternative: split into separate composables that each collect their own slice
```

---

## Lambda Optimization

> Every lambda created inside a composable is a **new object** each recomposition → causes children to recompose.

```kotlin
// ❌ WRONG: New lambda object every recomposition → button always recomposes
Button(onClick = { viewModel.onTriggerEvent(Event.Submit) })

// ✅ Method reference — stable if viewModel is stable
Button(onClick = viewModel::onSubmit)

// ✅ remember lambda — stable, created once
val onSubmit = remember { { viewModel.onTriggerEvent(Event.Submit) } }
Button(onClick = onSubmit)

// ✅ Lambda captures a changing value → use rememberUpdatedState
val currentValue by rememberUpdatedState(value)
val onSubmit = remember { { process(currentValue) } }
```

### Callback passing pattern — use Action sealed class

```kotlin
// ❌ WRONG: Many separate lambdas → each is a new instance every recomposition
ItemCard(
    onLike = { viewModel.like(item.id) },
    onShare = { viewModel.share(item.id) },
    onDelete = { viewModel.delete(item.id) },
)

// ✅ CORRECT: Single stable callback — ≥ 3 callbacks → sealed class
ItemCard(
    item = item,
    onAction = viewModel::onTriggerEvent,   // single method reference
)

// In composable:
fun ItemCard(item: Item, onAction: (ItemAction) -> Unit) {
    Button(onClick = { onAction(ItemAction.Like(item.id)) })
    Button(onClick = { onAction(ItemAction.Share(item.id)) })
}
```

---

## `remember` & `derivedStateOf`

### remember — Cache expensive computation

```kotlin
// ❌ WRONG: Expensive work runs every recomposition
val sortedItems = items.sortedBy { it.name }

// ✅ CORRECT: Cached, only re-runs when `items` changes
val sortedItems = remember(items) { items.sortedBy { it.name } }

// ✅ Multiple keys — re-runs when ANY key changes
val filteredItems = remember(items, filter) {
    items.filter { it.category == filter }
}
```

### derivedStateOf — When result depends on frequently changing state

> Use `derivedStateOf` when state changes frequently but the **derived value** changes rarely.
> Classic case: scroll position (changes every frame) → "show FAB" (boolean, rarely changes).

```kotlin
// ❌ WRONG: Causes recomposition every scroll frame
val showScrollToTop = listState.firstVisibleItemIndex > 5

// ✅ CORRECT: derivedStateOf — recomposes only when boolean flips
val showScrollToTop by remember {
    derivedStateOf { listState.firstVisibleItemIndex > 5 }
}

// ✅ Other common derivedStateOf uses
val hasUnreadMessages by remember {
    derivedStateOf { messages.any { !it.isRead } }
}

val isFormValid by remember {
    derivedStateOf { email.isNotBlank() && password.length >= 8 }
}

val selectedCount by remember {
    derivedStateOf { items.count { it.isSelected } }
}
```

### rememberUpdatedState — Stable reference to latest value

```kotlin
// Capture latest callback in long-lived lambda (e.g. LaunchedEffect)
@Composable
fun Timer(onTimeout: () -> Unit) {
    val currentOnTimeout by rememberUpdatedState(onTimeout)

    LaunchedEffect(Unit) {   // Key = Unit → never restarts
        delay(5000)
        currentOnTimeout()   // Always calls the LATEST onTimeout
    }
}
```

---

## Key — Control Composition Identity

> `key()` tells Compose: "treat this as a NEW composable", forcing recreation.

```kotlin
// Force recompose/reset when userId changes (e.g. re-fetch data)
key(userId) {
    UserProfileContent(userId = userId)
}

// In LazyColumn — stable identity across reorders/inserts
LazyColumn {
    items(
        items = messages,
        key = { it.id },           // String/Int ID — stable, unique
    ) { message ->
        MessageItem(message)
    }
}

// Prefixed key to avoid collision in multi-section lists
items(popularItems, key = { "popular_${it.id}" }) { ... }
items(recentItems, key = { "recent_${it.id}" }) { ... }
```

---

## `movableContentOf` — Preserve state across position changes

```kotlin
// Preserve composable state when it moves in the layout tree
val movableProfile = remember {
    movableContentOf { UserProfileCard() }
}

if (isExpanded) {
    Column { movableProfile() }
} else {
    Row { movableProfile() }
}
// UserProfileCard's internal state (scroll, focus) is preserved
```

---

## Anti-Patterns Table

| ❌ NEVER | ✅ ALWAYS | Why |
|----------|----------|-----|
| `items.sortedBy { }` directly in composition | `remember(items) { items.sortedBy { } }` | Runs every frame |
| `listState.firstVisibleItemIndex > N` without derivedStateOf | `derivedStateOf { listState.firstVisibleItemIndex > N }` | Recomposes on every scroll |
| `List<T>` in UiState | `ImmutableList<T>` / `@Immutable` data class | Unstable → no skipping |
| `var` field in data class passed to composable | All `val` fields | Breaks stability |
| Large monolithic composable | Split into focused composables | Narrows recomposition scope |
| Lambda `{ viewModel.doX() }` inline | `remember { }` or method reference | New lambda = forced recompose |
| `collectAsState()` | `collectAsStateWithLifecycle()` | Lifecycle-unaware = leaks |
| Pass entire `uiState` to leaf composable | Pass only the field it needs | Tight coupling → more recompositions |
| `items(list)` without `key` | `items(list, key = { it.id })` | Full list recompose on any change |
| `remember` without keys when input changes | `remember(dependency) { ... }` | Stale cached value |

---

## Performance Checklist

```
Before submitting Compose UI code, verify:

Stability:
- [ ] UiState fields all val + @Immutable
- [ ] Lists use ImmutableList / persistentListOf()
- [ ] No var in data classes passed to composables

Recomposition scope:
- [ ] Large screens split into focused sub-composables
- [ ] State reads pushed as far down as possible
- [ ] Each composable receives only the data it needs

Lambdas:
- [ ] ≥ 3 callbacks → sealed class Action
- [ ] Inline lambdas → remember {} or method reference

Memory & compute:
- [ ] Expensive computation wrapped in remember(key) { }
- [ ] Scroll-derived booleans use derivedStateOf
- [ ] rememberUpdatedState for callbacks in long-lived effects

Lists:
- [ ] LazyColumn/LazyRow always have key = { it.id }
- [ ] contentType set for mixed-content lists
```

---

## Debugging Recomposition

```kotlin
// Add recomposition counter during development (remove before PR)
@Composable
fun DebugRecompositionCounter(tag: String) {
    val count = remember { mutableIntStateOf(0) }
    SideEffect { count.intValue++ }
    Text("[$tag] recomposed: ${count.intValue}", style = MaterialTheme.typography.labelSmall)
}

// Usage: place inside suspect composable temporarily
DebugRecompositionCounter("ItemCard")
```

> **Layout Inspector:** In Android Studio → Layout Inspector → enable **"Show recomposition counts"** to see recomposition frequency highlighted visually per composable.
