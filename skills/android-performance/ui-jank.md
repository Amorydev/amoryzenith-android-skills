# UI Jank & Frame Performance

> **When to read:** Any task involving `jank`, `lag`, `frame drop`, `slow scroll`, `recomposition`, `animation stutter`, `Layout Inspector`, `smooth UI`, `overdraw`, `graphicsLayer`.

---

## What Causes Jank?

```
Target: 1 frame ≤ 16ms (60fps) | ≤ 11ms (90fps) | ≤ 8ms (120fps)

Common causes:
├── Excessive recomposition (unstable params, no key in LazyColumn)
├── Heavy computation on Main thread during composition
├── Object allocation inside composable body (creates GC pressure)
├── Layout-based animations (width/height/padding) instead of graphicsLayer
├── Nested LazyColumn (throws exception — but nested scrollables also)
└── Synchronous image decoding on Main thread
```

---

## Recomposition — Fix Scope & Stability

> See [recomposition.md](../android-compose-patterns/recomposition.md) for full detail. Key rules:

```kotlin
// ❌ Entire Screen recomposes on any state change
@Composable
fun FeedScreen(viewModel: FeedViewModel) {
    val uiState by viewModel.uiState.collectAsStateWithLifecycle()
    Column {
        Header(uiState.title)        // recomposes on ANY uiState change
        ExpensiveList(uiState.items) // pointless recompose
    }
}

// ✅ Each composable owns its slice — skips independently
@Composable
fun FeedScreen(viewModel: FeedViewModel) {
    val uiState by viewModel.uiState.collectAsStateWithLifecycle()
    Column {
        Header(title = uiState.title)         // skips if title unchanged
        ItemList(items = uiState.items)       // skips if items unchanged
    }
}

// ✅ UiState: @Immutable + ImmutableList = stable = skippable
@Immutable
data class FeedUiState(
    val title: String = "",
    val items: ImmutableList<Item> = persistentListOf(),
)
```

---

## LazyColumn / LazyRow — Jank Prevention

```kotlin
// ❌ No key → full list recompose on any item change
LazyColumn {
    items(items) { item -> ItemCard(item) }
}

// ✅ key + contentType — Compose reuses compositions efficiently
LazyColumn {
    items(
        items = items,
        key = { it.id },                     // stable unique key
        contentType = { it.type },           // reuse composition for same type
    ) { item ->
        ItemCard(
            item = item,
            modifier = Modifier.animateItem(), // smooth add/remove
        )
    }
}

// ✅ Extract item composable — smaller recompose scope
@Composable
private fun ItemCard(item: Item, modifier: Modifier = Modifier) {
    // Isolated — recomposes only when THIS item changes
}
```

---

## Computation — Move Heavy Work Out of Composition

```kotlin
// ❌ Runs on every recomposition
val sortedItems = items.sortedBy { it.name }
val filteredItems = items.filter { it.isActive }

// ✅ Cached — reruns only when inputs change
val sortedItems = remember(items) { items.sortedBy { it.name } }
val filteredItems = remember(items, filter) { items.filter { it.category == filter } }

// ✅ derivedStateOf — recomposes only when result changes
val showScrollToTop by remember {
    derivedStateOf { listState.firstVisibleItemIndex > 5 }
}

// ✅ Move to ViewModel for truly expensive ops
class FeedViewModel : ViewModel() {
    val processedItems = rawItems
        .map { items -> items.sortedBy { it.name }.filter { it.isActive } }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())
}
```

---

## Animations — GPU vs CPU

```kotlin
// ❌ Layout animation — triggers measure/layout every frame
Box(modifier = Modifier.size(animatedSize))      // CPU — triggers full layout
Box(modifier = Modifier.padding(animatedPadding)) // CPU

// ✅ graphicsLayer — GPU accelerated, no layout pass
Box(
    modifier = Modifier.graphicsLayer {
        alpha = animatedAlpha           // GPU
        scaleX = animatedScale          // GPU
        scaleY = animatedScale          // GPU
        translationX = animatedOffsetX  // GPU
        translationY = animatedOffsetY  // GPU
        rotationZ = animatedRotation    // GPU
    }
)

// ✅ Alpha animation with graphicsLayer
val alpha by animateFloatAsState(
    targetValue = if (isVisible) 1f else 0f,
    animationSpec = tween(300),
    label = "item_alpha",
)
Box(modifier = Modifier.graphicsLayer { this.alpha = alpha })
```

---

## Object Allocation — Avoid in Composition

```kotlin
// ❌ New list created every recomposition → GC pressure
Column {
    listOf("A", "B", "C").forEach { Text(it) }  // new list every time
}

// ✅ Static constant
private val staticList = listOf("A", "B", "C")
Column {
    staticList.forEach { Text(it) }
}

// ❌ New lambda every recomposition → child always recomposes
Button(onClick = { viewModel.doSomething() })

// ✅ Method reference or remember'd lambda
Button(onClick = viewModel::doSomething)
val onClick = remember { { viewModel.doSomething() } }
```

---

## Layout Inspector — Debug Recompositions

```
Android Studio → Tools → Layout Inspector
→ Connect to running app
→ Enable "Show Recomposition Counts"
→ Red = recomposing frequently = investigate

What to look for:
- Composable recomposing > 5 times per second → stability issue
- Entire screen recomposing on simple state change → scope too wide
- List item recomposing when siblings change → missing key
```

---

## Overdraw — Reduce Layered Backgrounds

```kotlin
// ❌ Multiple overlapping backgrounds = overdraw
Box(modifier = Modifier.background(Color.White)) {
    Card(modifier = Modifier.background(Color.White)) {  // redundant
        // ...
    }
}

// ✅ Single background per visual layer
Box {
    Card {
        // Card already has its own surface background
    }
}

// Debug: Developer Options → "Show GPU overdraw"
// Blue = 1x (ok), Green = 2x (ok), Pink = 3x (warning), Red = 4x+ (bad)
```

---

## Anti-Patterns

| ❌ NEVER | ✅ ALWAYS | Why |
|----------|----------|-----|
| Heavy sort/filter in composable body | `remember(key) {}` or ViewModel | Runs every recomposition |
| `List<T>` in UiState | `@Immutable` + `ImmutableList<T>` | Unstable → no skipping |
| `LazyColumn` without `key` | `key = { it.id }` | Full list recompose on any change |
| Layout animations (`size`, `padding` animation) | `graphicsLayer {}` | CPU layout pass every frame |
| `items(list.size)` with index | `items(list, key = { it.id })` | Not keyed, not type-safe |
| Nested `LazyColumn` | `item {}` for headers + flat list | Runtime exception |
| Inline lambdas `{ viewModel.doX() }` | Method reference or `remember {}` | New instance = child recomposes |
| `by mutableStateOf()` for list in VM | `StateFlow<ImmutableList>` | Not observable efficiently |
