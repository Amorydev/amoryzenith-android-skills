# Side Effects

> **When to read:** Any task involving `LaunchedEffect`, `DisposableEffect`, `SideEffect`, `rememberCoroutineScope`, `snapshotFlow`, `derivedStateOf`, `effect`, `collect`, `Flow`, `cleanup`, `dispose`, `listener`, `one-shot event`, `ViewEffect`, `navigate`, `snackbar`.

---

## Decision Table — Which Side Effect to Use?

| Side Effect | Use when | Key rule |
|-------------|----------|----------|
| `LaunchedEffect(key)` | Run a suspend block when `key` changes | Cancels & restarts when key changes |
| `LaunchedEffect(Unit)` | Run a suspend block once on composition entry | Never restarts (Unit never changes) |
| `DisposableEffect(key)` | Setup + teardown (register/unregister listener) | `onDispose {}` always runs on key change or exit |
| `SideEffect` | Sync Compose state to non-Compose system after every successful recomposition | Runs after every recompose, not a coroutine |
| `rememberCoroutineScope()` | Launch coroutines from callbacks (click, gesture) | Tied to composition lifecycle, cancels on exit |
| `derivedStateOf {}` | Compute a value from other Compose state | Only recomposes consumers when result changes |
| `snapshotFlow {}` | Convert Compose state → Flow (to use Flow operators) | Emits when snapshot state inside changes |

> **Golden rule:** Side effects belong in `LaunchedEffect` / `DisposableEffect`, **never** in the composable body directly.

---

## LaunchedEffect — Suspend on key change

```kotlin
// Collect one-shot ViewEffect events from ViewModel
LaunchedEffect(Unit) {
    viewModel.effect.collect { effect ->
        when (effect) {
            is Effect.ShowSnackbar -> snackbarHostState.showSnackbar(effect.message)
            is Effect.NavigateTo   -> navController.navigate(effect.route)
            is Effect.OpenDialog   -> dialogState.show()
        }
    }
}

// Re-trigger when a specific state flag changes
LaunchedEffect(uiState.errorMessage) {
    uiState.errorMessage?.let { message ->
        snackbarHostState.showSnackbar(message)
        viewModel.onTriggerEvent(Event.ClearError)
    }
}

// Scroll to item when selection changes
LaunchedEffect(selectedId) {
    val index = items.indexOfFirst { it.id == selectedId }
    if (index >= 0) listState.animateScrollToItem(index)
}
```

### State-driven reset pattern

```kotlin
// Show error → reset immediately to avoid re-triggering
LaunchedEffect(uiState.showActionError) {
    if (!uiState.showActionError) return@LaunchedEffect
    snackbarHostState.showSnackbar("Action failed")
    viewModel.onTriggerEvent(Event.ResetError)
}
```

---

## DisposableEffect — Setup + Cleanup

> Always paired with `onDispose {}`. Runs cleanup when: key changes OR composable leaves composition.

```kotlin
// Register/unregister a listener
DisposableEffect(lifecycleOwner) {
    val observer = LifecycleEventObserver { _, event ->
        if (event == Lifecycle.Event.ON_RESUME) viewModel.refresh()
    }
    lifecycleOwner.lifecycle.addObserver(observer)
    onDispose {
        lifecycleOwner.lifecycle.removeObserver(observer)
    }
}

// Start/stop a service or resource tied to composition
DisposableEffect(Unit) {
    val connection = mediaController.connect()
    onDispose {
        connection.disconnect()
    }
}

// Clear animation/overlay state on exit
DisposableEffect(Unit) {
    onDispose {
        reactionOffsets.clear()
        overlayState.dismiss()
    }
}
```

---

## SideEffect — Sync to non-Compose system

> Runs after **every successful recomposition**. Not a coroutine — no `suspend` here.

```kotlin
// Sync analytics with current screen state
SideEffect {
    analytics.setCurrentScreen(uiState.screenName)
}

// Sync a non-Compose view with Compose state
SideEffect {
    mapView.setZoom(uiState.zoomLevel)
}
```

---

## rememberCoroutineScope — Coroutines from callbacks

> Use when you need to launch a coroutine from a non-composable context (click handler, gesture).

```kotlin
val coroutineScope = rememberCoroutineScope()

// Scroll to page from button click
Button(onClick = {
    coroutineScope.launch {
        pagerState.animateScrollToPage(targetPage)
    }
})

// Scroll list to top from FAB
FloatingActionButton(onClick = {
    coroutineScope.launch {
        listState.animateScrollToItem(0)
    }
})

// Show snackbar from callback
Button(onClick = {
    coroutineScope.launch {
        snackbarHostState.showSnackbar("Saved!")
    }
})
```

---

## snapshotFlow — Compose State → Flow

> Use when you need Flow operators (`distinctUntilChanged`, `filter`, `debounce`, etc.) on Compose state.

```kotlin
// Track pager page changes (classic pattern)
LaunchedEffect(pagerState) {
    snapshotFlow { pagerState.settledPage }
        .distinctUntilChanged()
        .collect { page ->
            viewModel.onTriggerEvent(Event.PageChanged(page))
            // Load more when near end
            if (page >= items.size - 2) viewModel.onTriggerEvent(Event.LoadMore)
        }
}

// Observe scroll position for lazy load trigger
LaunchedEffect(listState) {
    snapshotFlow {
        val lastVisible = listState.layoutInfo.visibleItemsInfo.lastOrNull()?.index ?: 0
        val total = listState.layoutInfo.totalItemsCount
        lastVisible to total
    }
        .distinctUntilChanged()
        .collect { (lastVisible, total) ->
            if (lastVisible >= total - 3) viewModel.onTriggerEvent(Event.LoadMore)
        }
}

// Debounce search input
LaunchedEffect(searchState) {
    snapshotFlow { searchState.text }
        .debounce(300)
        .distinctUntilChanged()
        .collect { query -> viewModel.onTriggerEvent(Event.Search(query)) }
}
```

---

## derivedStateOf — Computed Compose State

> Use when a **derived value** changes less frequently than the source state.
> Placed inside `remember { }` to avoid recreation every recomposition.

```kotlin
// Current item from pager position
val currentItem by remember {
    derivedStateOf {
        items.getOrNull(pagerState.settledPage)
    }
}

// Show FAB only when scrolled past threshold
val showScrollToTop by remember {
    derivedStateOf { listState.firstVisibleItemIndex > 5 }
}

// Form validation
val isSubmitEnabled by remember {
    derivedStateOf { email.isNotBlank() && password.length >= 8 }
}

// Selected count badge
val selectedCount by remember {
    derivedStateOf { items.count { it.isSelected } }
}
```

---

## Anti-Patterns

| ❌ NEVER | ✅ ALWAYS | Why |
|----------|----------|-----|
| `viewModel.loadData()` directly in composable body | `LaunchedEffect(Unit) { viewModel.loadData() }` | Body runs on every recomposition |
| `flow.collect {}` in composable body | `LaunchedEffect(Unit) { flow.collect {} }` | Leaks, reruns every frame |
| `coroutineScope.launch {}` at top-level composable | `rememberCoroutineScope()` inside composable | Top-level scope not tied to lifecycle |
| `DisposableEffect` without `onDispose {}` | Always provide `onDispose {}` | Resource leaks |
| `derivedStateOf { }` without `remember { }` | `remember { derivedStateOf { } }` | Recreated every recomposition = useless |
| `snapshotFlow` without `distinctUntilChanged()` | Add `.distinctUntilChanged()` | Emits on every snapshot, even same value |
| `LaunchedEffect(uiState)` with entire state object | `LaunchedEffect(uiState.specificField)` | Triggers on any UiState change |
| Side effects in `items {}` lambda of LazyColumn | Move to item composable's `LaunchedEffect` | `items` lambda is composition, not a callback |

---

## Common Patterns — Quick Reference

```kotlin
// ── One-shot ViewEffect ──────────────────────────────────────────
LaunchedEffect(Unit) {
    viewModel.effect.collect { effect -> when (effect) { ... } }
}

// ── Error flag → show snackbar → reset ──────────────────────────
LaunchedEffect(uiState.error) {
    uiState.error ?: return@LaunchedEffect
    snackbarHostState.showSnackbar(uiState.error)
    viewModel.onTriggerEvent(Event.ClearError)
}

// ── Pager page tracking ──────────────────────────────────────────
LaunchedEffect(pagerState) {
    snapshotFlow { pagerState.settledPage }
        .distinctUntilChanged()
        .collect { page -> viewModel.onTriggerEvent(Event.PageChanged(page)) }
}

// ── Lazy load trigger ────────────────────────────────────────────
LaunchedEffect(listState) {
    snapshotFlow { listState.layoutInfo.visibleItemsInfo.lastOrNull()?.index ?: 0 }
        .distinctUntilChanged()
        .collect { if (it >= items.size - 3) viewModel.onTriggerEvent(Event.LoadMore) }
}

// ── Current pager item ───────────────────────────────────────────
val currentItem by remember { derivedStateOf { items.getOrNull(pagerState.settledPage) } }

// ── Scroll from callback ─────────────────────────────────────────
val scope = rememberCoroutineScope()
Button(onClick = { scope.launch { listState.animateScrollToItem(0) } })

// ── Lifecycle listener ───────────────────────────────────────────
DisposableEffect(lifecycleOwner) {
    val obs = LifecycleEventObserver { _, e -> if (e == ON_RESUME) viewModel.refresh() }
    lifecycleOwner.lifecycle.addObserver(obs)
    onDispose { lifecycleOwner.lifecycle.removeObserver(obs) }
}
```
