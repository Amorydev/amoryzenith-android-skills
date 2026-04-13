# Transitions & Animations

> **When to read:** Any task involving `enterTransition`, `exitTransition`, `popEnterTransition`, `popExitTransition`, `slideIn`, `fadeIn`, `EnterTransition.None`, navigation animation, tab transition, push transition.

---

## Transition Strategy at a Glance

| Navigation type | Enter | Exit | Pop Enter | Pop Exit |
|----------------|-------|------|-----------|----------|
| **Bottom tab switch** | `None` | `None` | `None` | `None` |
| **Push (drill down)** | `slideInHorizontally` | `slideOutHorizontally(-it)` | `slideInHorizontally(-it)` | `slideOutHorizontally` |
| **Modal / Bottom sheet** | `slideInVertically` | `slideOutVertically` | `slideInVertically` | `slideOutVertically` |
| **Full-screen overlay** | `fadeIn` | `fadeOut` | `fadeIn` | `fadeOut` |

---

## Global Default Transitions — NavHost Level

```kotlin
// app/NavigationAnimations.kt
object NavigationAnimations {
    val enterTransition: AnimatedContentTransitionScope<NavBackStackEntry>.() -> EnterTransition = {
        slideInHorizontally(
            initialOffsetX = { it },
            animationSpec = tween(durationMillis = 300, easing = FastOutSlowInEasing),
        ) + fadeIn(tween(200))
    }

    val exitTransition: AnimatedContentTransitionScope<NavBackStackEntry>.() -> ExitTransition = {
        slideOutHorizontally(
            targetOffsetX = { -it },
            animationSpec = tween(durationMillis = 300, easing = FastOutSlowInEasing),
        ) + fadeOut(tween(200))
    }

    val popEnterTransition: AnimatedContentTransitionScope<NavBackStackEntry>.() -> EnterTransition = {
        slideInHorizontally(
            initialOffsetX = { -it },
            animationSpec = tween(durationMillis = 300, easing = FastOutSlowInEasing),
        ) + fadeIn(tween(200))
    }

    val popExitTransition: AnimatedContentTransitionScope<NavBackStackEntry>.() -> ExitTransition = {
        slideOutHorizontally(
            targetOffsetX = { it },
            animationSpec = tween(durationMillis = 300, easing = FastOutSlowInEasing),
        ) + fadeOut(tween(200))
    }
}

// Apply to NavHost
NavHost(
    navController = navController,
    startDestination = HomeGraphRoot,
    enterTransition = NavigationAnimations.enterTransition,
    exitTransition = NavigationAnimations.exitTransition,
    popEnterTransition = NavigationAnimations.popEnterTransition,
    popExitTransition = NavigationAnimations.popExitTransition,
)
```

---

## Per-Destination Overrides

### Tab screens — disable all transitions

```kotlin
composable(
    route = DestinationRoute.HOME_FEED_SCREEN_ROUTE,
    enterTransition = { EnterTransition.None },
    exitTransition = { ExitTransition.None },
    popEnterTransition = { EnterTransition.None },
    popExitTransition = { ExitTransition.None },
) {
    HomeFeedScreen()
}
```

### Modal / overlay — vertical slide

```kotlin
composable<SearchRoute>(
    enterTransition = {
        slideInVertically(
            initialOffsetY = { it },
            animationSpec = tween(300),
        ) + fadeIn(tween(200))
    },
    exitTransition = {
        slideOutVertically(
            targetOffsetY = { it },
            animationSpec = tween(250),
        ) + fadeOut(tween(200))
    },
    popEnterTransition = { EnterTransition.None },
    popExitTransition = {
        slideOutVertically(
            targetOffsetY = { it },
            animationSpec = tween(250),
        )
    },
) {
    SearchScreen()
}
```

### Scale in — cards / detail expansion

```kotlin
composable<DetailRoute>(
    enterTransition = {
        scaleIn(
            initialScale = 0.92f,
            animationSpec = tween(300, easing = FastOutSlowInEasing),
        ) + fadeIn(tween(250))
    },
    exitTransition = {
        scaleOut(
            targetScale = 0.92f,
            animationSpec = tween(250),
        ) + fadeOut(tween(200))
    },
) { ... }
```

---

## Shared Element Transitions (Compose 1.7+)

```kotlin
// Wrap NavHost with SharedTransitionLayout
SharedTransitionLayout {
    NavHost(navController = navController, startDestination = ListRoute) {

        composable<ListRoute> {
            AnimatedContent(targetState = ...) {
                ItemListScreen(
                    onItemClick = { item -> navController.navigate(DetailRoute(item.id)) },
                    sharedTransitionScope = this@SharedTransitionLayout,
                    animatedVisibilityScope = this@composable,
                )
            }
        }

        composable<DetailRoute> { backStackEntry ->
            val route = backStackEntry.toRoute<DetailRoute>()
            ItemDetailScreen(
                itemId = route.id,
                sharedTransitionScope = this@SharedTransitionLayout,
                animatedVisibilityScope = this@composable,
            )
        }
    }
}

// In list item composable
@Composable
fun ItemCard(
    item: Item,
    sharedTransitionScope: SharedTransitionScope,
    animatedVisibilityScope: AnimatedVisibilityScope,
    modifier: Modifier = Modifier,
) {
    with(sharedTransitionScope) {
        AsyncImage(
            model = item.thumbnailUrl,
            contentDescription = null,
            modifier = modifier.sharedElement(
                state = rememberSharedContentState(key = "thumbnail_${item.id}"),
                animatedVisibilityScope = animatedVisibilityScope,
            ),
        )
    }
}
```

---

## Anti-Patterns

| ❌ NEVER | ✅ ALWAYS | Why |
|----------|----------|-----|
| Same transition for tabs and push navigation | `None` for tabs, slide for push | Tabs shouldn't animate — it's disorienting |
| Animation duration > 400ms | Keep ≤ 300ms for push, ≤ 250ms for exit | Sluggish feel |
| Missing `popEnterTransition` / `popExitTransition` | Always define all 4 transitions | Default = wrong direction on pop |
| `fadeIn` + `slideIn` with different durations | Align durations or use same `tween` | Desync looks broken |
| Shared element key not unique | `"thumbnail_${item.id}"` — include ID | Wrong element animates |
| `AnimatedContent` without `label` | Pass `label = "screen_name"` | Tooling can't inspect unnamed animations |
