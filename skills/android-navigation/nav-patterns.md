# Navigation Patterns — Navigating, Results, Back Stack

> **When to read:** Any task involving `navigate()`, `popBackStack()`, `SavedStateHandle`, result passing between screens, back stack manipulation, bottom navigation, tab navigation, cross-feature navigation.

---

## Basic Navigation

```kotlin
// Forward navigation
navController.navigate(DetailRoute(id = "123"))

// Back
navController.popBackStack()

// Pop to specific destination (inclusive = also pop that destination)
navController.popBackStack(route = HomeScreenRoute, inclusive = false)

// Navigate and clear entire back stack (after login)
navController.navigate(HomeGraphRoot) {
    popUpTo(navController.graph.id) { inclusive = true }
}

// Navigate replacing current screen (no back entry)
navController.navigate(SearchRoute) {
    launchSingleTop = true
}
```

---

## Bottom Navigation — Tab Pattern

```kotlin
val navController = rememberNavController()
val currentEntry by navController.currentBackStackEntryAsState()

NavigationBar {
    tabs.forEach { tab ->
        NavigationBarItem(
            selected = currentEntry?.destination?.hasRoute(tab.route::class) == true,
            onClick = {
                navController.navigate(tab.route) {
                    // Pop to start destination — prevents back-stack buildup
                    popUpTo(navController.graph.startDestinationId) {
                        saveState = true    // save tab state for restoration
                    }
                    launchSingleTop = true  // avoid duplicate destination
                    restoreState = true     // restore scroll/state when reselecting
                }
            },
            icon = { Icon(tab.icon, contentDescription = null) },
            label = { Text(stringResource(tab.labelRes)) },
        )
    }
}
```

---

## Cross-Feature Navigation — Lambda Callback

> Never pass `NavController` into sub-composables. Always use lambda callbacks.

```kotlin
// ❌ WRONG: NavController passed into feature composable
HomeFeedScreen(navController = navController)

// ✅ CORRECT: Navigation intent expressed as lambda
HomeFeedScreen(
    onNavigateToDetail = { contentId -> navController.navigate(DetailRoute(contentId)) },
    onNavigateToProfile = { userId -> navController.navigateToProfile(userId) },
)

// ✅ Or bundle into sealed class if many nav callbacks
sealed interface HomeNavAction {
    data class OpenDetail(val contentId: String) : HomeNavAction
    data class OpenProfile(val userId: String) : HomeNavAction
    data object OpenSearch : HomeNavAction
}

HomeFeedScreen(
    onNavAction = { action ->
        when (action) {
            is HomeNavAction.OpenDetail  -> navController.navigate(DetailRoute(action.contentId))
            is HomeNavAction.OpenProfile -> navController.navigateToProfile(action.userId)
            HomeNavAction.OpenSearch     -> navController.navigate(SearchRoute)
        }
    }
)
```

---

## Passing Data Back — SavedStateHandle

> Use when the destination needs to return a result to the caller (e.g., picker screen).

```kotlin
// ── DESTINATION screen — set result before popping ──────────────
Button(onClick = {
    navController.previousBackStackEntry
        ?.savedStateHandle
        ?.set("selected_item", selectedItem)   // must be Parcelable or Serializable
    navController.popBackStack()
})

// ── CALLER screen — observe result ──────────────────────────────
val selectedItem by navController.currentBackStackEntry
    ?.savedStateHandle
    ?.getStateFlow<SelectedItem?>("selected_item", null)
    ?.collectAsStateWithLifecycle()
    ?: remember { mutableStateOf(null) }

LaunchedEffect(selectedItem) {
    selectedItem ?: return@LaunchedEffect
    viewModel.onTriggerEvent(Event.ItemSelected(selectedItem))
    // Always remove after consuming — prevent re-trigger on recomposition
    navController.currentBackStackEntry
        ?.savedStateHandle
        ?.remove<SelectedItem>("selected_item")
}
```

### Reusable result helper

```kotlin
@Composable
fun <T> NavController.GetResultOnce(
    key: String,
    onResult: (T) -> Unit,
) {
    val entry = currentBackStackEntry ?: return
    val value = entry.savedStateHandle.getStateFlow<T?>(key, null)
        .collectAsStateWithLifecycle()

    LaunchedEffect(value.value) {
        val result = value.value ?: return@LaunchedEffect
        onResult(result)
        entry.savedStateHandle.remove<T>(key)
    }
}

// Usage
navController.GetResultOnce<SelectedCategory>("category") { category ->
    viewModel.onTriggerEvent(Event.CategorySelected(category))
}
```

---

## Navigate from ViewModel — Effect Pattern

```kotlin
// ViewModel emits navigation effect
sealed interface Effect {
    data class NavigateTo(val route: Any) : Effect
    data object NavigateBack : Effect
    data class NavigateAndClearStack(val route: Any) : Effect
    data class NavigateAndPopTo(val route: Any, val popTo: Any) : Effect
}

// Screen collects and delegates to NavController
LaunchedEffect(Unit) {
    viewModel.effect.collect { effect ->
        when (effect) {
            is Effect.NavigateTo -> navController.navigate(effect.route)
            Effect.NavigateBack -> navController.popBackStack()
            is Effect.NavigateAndClearStack -> navController.navigate(effect.route) {
                popUpTo(navController.graph.id) { inclusive = true }
            }
            is Effect.NavigateAndPopTo -> navController.navigate(effect.route) {
                popUpTo(effect.popTo) { inclusive = false }
            }
        }
    }
}
```

---

## Back Press Handling

```kotlin
// Custom back press behavior
BackHandler(enabled = isOverlayVisible) {
    // Handle back press before system default
    isOverlayVisible = false
}

// Intercept back in a screen
BackHandler {
    if (hasUnsavedChanges) {
        showDiscardDialog = true
    } else {
        navController.popBackStack()
    }
}
```

---

## NavController Utility Extensions

```kotlin
// Safe navigate — ignore if already on destination
fun NavController.navigateSafe(route: Any) {
    val current = currentBackStackEntry?.destination
    if (current?.hasRoute(route::class) == true) return
    navigate(route)
}

// Check if can pop before popping
fun NavController.popSafe(): Boolean {
    return if (previousBackStackEntry != null) {
        popBackStack()
        true
    } else false
}

// Navigate to profile with role-based route selection
fun NavController.navigateToProfile(
    targetId: String,
    localUserId: String,
    source: ProfileOpenSourceType = ProfileOpenSourceType.NONE,
) {
    navigate(
        ProfileRoute(
            profileId = targetId,
            profileType = if (targetId == localUserId) ProfileType.MY_PROFILE
                          else ProfileType.OTHER_PROFILE,
            profileOpenSourceType = source,
        )
    )
}
```

---

## Anti-Patterns

| ❌ NEVER | ✅ ALWAYS | Why |
|----------|----------|-----|
| `navController.navigate()` in ViewModel | Emit Effect, handle in Screen | ViewModel must not depend on Android framework |
| Pass `NavController` into sub-composables | Lambda navigation callbacks | Tight coupling, untestable |
| Nav callbacks as 3+ separate lambdas | Sealed class `NavAction` | Scales poorly |
| `SavedStateHandle.set()` without `remove()` after consuming | Always remove after reading result | Triggers again on config change |
| `popBackStack()` without checking previous entry | Check `previousBackStackEntry != null` | No-op or unexpected behavior |
| Bottom tab navigation without `saveState`/`restoreState` | Always set both flags | Loses scroll position on tab switch |
| `navigate()` without `launchSingleTop` for tabs | Set `launchSingleTop = true` | Duplicate destinations in back stack |
