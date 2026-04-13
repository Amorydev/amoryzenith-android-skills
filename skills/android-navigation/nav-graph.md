# NavGraph — Building & Assembling Graphs

> **When to read:** Any task involving `NavGraphBuilder`, `NavHost`, `navigation()`, `composable()`, `addGraph`, nested navigation graphs, multi-module nav assembly, `AppNavHost`.

---

## Architecture — Multi-Module NavGraph

```
AppNavHost  (app module)
├── navigation(ROOT_HOME)  ──────────────────── addHomeGraph()
│   ├── homeFeedNavGraph()             → HomeFeedScreen
│   ├── discoveryNavGraph()            → DiscoveryScreen
│   ├── notificationNavGraph()         → NotificationScreen
│   └── profileV2NavGraph()            → ProfileScreen
├── navigation(ROOT_LOGIN)  ─────────────────── addLoginGraph()
│   └── loginNavGraph()                → LoginScreen, RegisterScreen
├── navigation<CreationGraphRoot>  ─────────── addCreationGraph()
│   └── uploadVideoNavGraph()          → UploadScreen, EditScreen
├── navigation<LivestreamGraphRoot>  ── addLivestreamGraph()
│   └── livestreamNavGraph()           → StreamerDetailScreen, ViewerScreen
├── navigation(ROOT_SETTING)  ──────────────── addSettingGraph()
└── addDetailGraph()                   → Detail screens (not nested)
```

> **Rule:** Each feature module defines its own `NavGraphBuilder` extension. The app module only calls `addXxxGraph()` — it never defines composable destinations directly.

---

## NavGraphBuilder Extension — Feature Module Pattern

```kotlin
// feature/home/navigation/HomeNavigation.kt
fun NavGraphBuilder.homeFeedNavGraph(
    navController: NavController,
    // Shared ViewModels passed down from app module
    playerViewModel: PlayerViewModel,
    // Cross-feature navigation via lambda (not NavController)
    onNavigateToDetail: (contentId: String) -> Unit,
    onNavigateToProfile: (userId: String) -> Unit,
) {
    composable(
        route = DestinationRoute.HOME_FEED_SCREEN_ROUTE,
        enterTransition = { EnterTransition.None },
        exitTransition = { ExitTransition.None },
        popEnterTransition = { EnterTransition.None },
        popExitTransition = { ExitTransition.None },
    ) {
        HomeFeedScreen(
            playerViewModel = playerViewModel,
            onNavigateToDetail = onNavigateToDetail,
            onNavigateToProfile = onNavigateToProfile,
        )
    }
}
```

```kotlin
// feature/home/navigation/HomeGraph.kt
fun NavGraphBuilder.addHomeGraph(
    navController: NavController,
    playerViewModel: PlayerViewModel,
    onNavigateToDetail: (contentId: String) -> Unit,
) {
    homeFeedNavGraph(
        navController = navController,
        playerViewModel = playerViewModel,
        onNavigateToDetail = onNavigateToDetail,
        onNavigateToProfile = { userId -> navController.navigateToProfile(userId) },
    )
    discoveryNavGraph(navController = navController)
    notificationNavGraph(navController = navController)
    profileNavGraph(navController = navController)
}
```

---

## AppNavHost — Assembly

```kotlin
// app/AppNavHost.kt
@Composable
fun AppNavHost(
    navController: NavHostController,
    playerViewModel: PlayerViewModel,
    modifier: Modifier = Modifier,
) {
    NavHost(
        navController = navController,
        startDestination = DestinationRoute.ROOT_HOME_SCREEN_ROUTE,
        enterTransition = NavigationAnimations.enterTransition,
        exitTransition = NavigationAnimations.exitTransition,
        popEnterTransition = NavigationAnimations.popEnterTransition,
        popExitTransition = NavigationAnimations.popExitTransition,
        modifier = modifier,
    ) {
        // String-route nested graph
        navigation(
            route = DestinationRoute.ROOT_HOME_SCREEN_ROUTE,
            startDestination = DestinationRoute.HOME_SCREEN_ROUTE,
        ) {
            addHomeGraph(
                navController = navController,
                playerViewModel = playerViewModel,
                onNavigateToDetail = { contentId ->
                    navController.navigate(DestinationRoute.detailScreenRoute(contentId))
                },
            )
        }

        // Type-safe nested graph
        navigation<CreationGraphRoot>(startDestination = CreationScreenRoute) {
            addCreationGraph(navController = navController)
        }

        navigation<LivestreamGraphRoot>(startDestination = LivestreamScreenRoute) {
            addLivestreamGraph(navController = navController, playerViewModel = playerViewModel)
        }

        navigation(
            route = DestinationRoute.ROOT_LOGIN_SCREEN_ROUTE,
            startDestination = DestinationRoute.LOGIN_SCREEN_ROUTE,
        ) {
            addLoginGraph(navController = navController)
        }

        // Flat (non-nested) destinations
        addDetailGraph(navController = navController)
    }
}
```

---

## Nested Graphs — When & Why

```kotlin
// Nested graph = logical grouping + shared back stack

// Use nested graph when:
// 1. Multiple screens that are navigated through in sequence (onboarding, wizard)
// 2. Screens that share a ViewModel scoped to the graph
// 3. Logical feature grouping (home tabs, auth flow)

navigation<OnboardingGraphRoot>(startDestination = WelcomeRoute) {
    composable<WelcomeRoute> {
        WelcomeScreen(onNext = { navController.navigate(SetupProfileRoute) })
    }
    composable<SetupProfileRoute> {
        SetupProfileScreen(onNext = { navController.navigate(SetupInterestsRoute) })
    }
    composable<SetupInterestsRoute> {
        // ViewModel scoped to OnboardingGraphRoot
        val parentEntry = remember(it) {
            navController.getBackStackEntry<OnboardingGraphRoot>()
        }
        val sharedViewModel: OnboardingViewModel = hiltViewModel(parentEntry)
        SetupInterestsScreen(viewModel = sharedViewModel)
    }
}
```

---

## ViewModel Scoped to NavGraph

```kotlin
// All screens in the graph share the same ViewModel instance
composable<StepTwoRoute> { backStackEntry ->
    val parentEntry = remember(backStackEntry) {
        navController.getBackStackEntry<FeatureGraphRoot>()  // scoped to graph
    }
    val sharedViewModel: FeatureViewModel = hiltViewModel(parentEntry)
    StepTwoScreen(viewModel = sharedViewModel)
}
```

---

## Anti-Patterns

| ❌ NEVER | ✅ ALWAYS | Why |
|----------|----------|-----|
| Define destinations in AppNavHost directly | Feature module defines its own NavGraphBuilder extension | Breaks modularity |
| `addXxxGraph()` in feature module calling `navigate()` across features | Cross-feature navigation via lambda callback | Circular dependency |
| Stateful NavGraph setup (if/else inside NavHost) | Use auth state to set `startDestination` | NavGraph structure must be stable |
| `hiltViewModel()` without parentEntry for shared VM | `hiltViewModel(navController.getBackStackEntry<GraphRoot>())` | Gets screen-scoped VM, not graph-scoped |
| Flat NavHost for 10+ destinations | Group into nested `navigation()` graphs | Hard to manage, no logical grouping |
