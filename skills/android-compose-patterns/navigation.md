# Navigation — Jetpack Compose

> **When to read:** Any task involving `NavController`, `NavHost`, `navigate`, `route`, `popBackStack`, `argument`, `deeplink`, `back stack`, `bottom navigation`, `NavGraph`, `typesafe route`.

---

## Setup — NavHost

```kotlin
@Composable
fun AppNavHost(
    navController: NavHostController = rememberNavController(),
    modifier: Modifier = Modifier,
) {
    NavHost(
        navController = navController,
        startDestination = HomeRoute,
        modifier = modifier,
    ) {
        homeScreen(navController)
        profileScreen(navController)
        settingsScreen(navController)
    }
}
```

---

## Typesafe Routes (Compose Navigation 2.8+)

> Use `@Serializable` data classes/objects for routes — no string typos, compile-time safe.

```kotlin
// Define routes as serializable objects / data classes
@Serializable
data object HomeRoute

@Serializable
data object SettingsRoute

@Serializable
data class ProfileRoute(val userId: String)

@Serializable
data class VideoRoute(val videoId: String, val autoPlay: Boolean = false)
```

```kotlin
// NavGraph extension functions (one per feature)
fun NavGraphBuilder.homeScreen(navController: NavController) {
    composable<HomeRoute> {
        HomeScreen(
            onNavigateToProfile = { userId ->
                navController.navigate(ProfileRoute(userId = userId))
            },
        )
    }
}

fun NavGraphBuilder.profileScreen(navController: NavController) {
    composable<ProfileRoute> { backStackEntry ->
        val route = backStackEntry.toRoute<ProfileRoute>()
        ProfileScreen(
            userId = route.userId,
            onBack = { navController.popBackStack() },
        )
    }
}
```

### Navigate to typed route

```kotlin
// Simple — no args
navController.navigate(HomeRoute)

// With args
navController.navigate(ProfileRoute(userId = "user_123"))
navController.navigate(VideoRoute(videoId = "vid_456", autoPlay = true))
```

---

## String Routes (Legacy — avoid for new code)

```kotlin
// Only use if targeting Navigation < 2.8 or existing codebase
object Routes {
    const val HOME = "home"
    const val PROFILE = "profile/{userId}"
    const val VIDEO = "video/{videoId}?autoPlay={autoPlay}"

    fun profile(userId: String) = "profile/$userId"
    fun video(videoId: String, autoPlay: Boolean = false) =
        "video/$videoId?autoPlay=$autoPlay"
}

// Navigate
navController.navigate(Routes.profile("user_123"))
```

---

## Back Stack Management

```kotlin
// Simple pop (go back one)
navController.popBackStack()

// Pop to a specific route (inclusive = also pop that route)
navController.popBackStack(route = HomeRoute, inclusive = false)

// Navigate and clear entire back stack (e.g., after login)
navController.navigate(HomeRoute) {
    popUpTo(navController.graph.id) { inclusive = true }
}

// Navigate and avoid multiple copies of same destination
navController.navigate(HomeRoute) {
    popUpTo(HomeRoute) { inclusive = true }
    launchSingleTop = true
}

// Navigate without adding to back stack (replace current)
navController.navigate(SearchRoute) {
    launchSingleTop = true
}
```

---

## Passing Data Back — Result

```kotlin
// Screen A — set result before popping
navController.previousBackStackEntry
    ?.savedStateHandle
    ?.set("result_key", selectedItem)
navController.popBackStack()

// Screen B (caller) — observe result
val result = navController.currentBackStackEntry
    ?.savedStateHandle
    ?.getStateFlow<SelectedItem?>("result_key", null)
    ?.collectAsStateWithLifecycle()

LaunchedEffect(result?.value) {
    result?.value?.let { item ->
        viewModel.onTriggerEvent(Event.ItemSelected(item))
        // Clear after consuming
        navController.currentBackStackEntry
            ?.savedStateHandle
            ?.remove<SelectedItem>("result_key")
    }
}
```

---

## ViewModel scoped to NavGraph

```kotlin
// Share ViewModel between screens in same nav graph
fun NavGraphBuilder.featureGraph(navController: NavController) {
    navigation<FeatureGraphRoute>(startDestination = FeatureStepOneRoute) {
        composable<FeatureStepOneRoute> { backStackEntry ->
            val parentEntry = remember(backStackEntry) {
                navController.getBackStackEntry<FeatureGraphRoute>()
            }
            val sharedViewModel: FeatureViewModel = hiltViewModel(parentEntry)
            StepOneScreen(viewModel = sharedViewModel)
        }

        composable<FeatureStepTwoRoute> { backStackEntry ->
            val parentEntry = remember(backStackEntry) {
                navController.getBackStackEntry<FeatureGraphRoute>()
            }
            val sharedViewModel: FeatureViewModel = hiltViewModel(parentEntry)
            StepTwoScreen(viewModel = sharedViewModel)
        }
    }
}
```

---

## Bottom Navigation + NavHost

```kotlin
@Composable
fun MainScreen() {
    val navController = rememberNavController()
    val currentEntry by navController.currentBackStackEntryAsState()
    val currentRoute = currentEntry?.destination?.route

    Scaffold(
        bottomBar = {
            NavigationBar {
                BottomNavItem.entries.forEach { item ->
                    NavigationBarItem(
                        selected = currentRoute == item.route::class.qualifiedName,
                        onClick = {
                            navController.navigate(item.route) {
                                popUpTo(navController.graph.startDestinationId) {
                                    saveState = true
                                }
                                launchSingleTop = true
                                restoreState = true   // restore state when reselecting tab
                            }
                        },
                        icon = { Icon(item.icon, contentDescription = null) },
                        label = { Text(stringResource(item.labelRes)) },
                    )
                }
            }
        }
    ) { paddingValues ->
        AppNavHost(
            navController = navController,
            modifier = Modifier.padding(paddingValues),
        )
    }
}

enum class BottomNavItem(
    val route: Any,
    val icon: ImageVector,
    @StringRes val labelRes: Int,
) {
    HOME(HomeRoute, Icons.Default.Home, R.string.nav_home),
    EXPLORE(ExploreRoute, Icons.Default.Explore, R.string.nav_explore),
    PROFILE(ProfileRoute("me"), Icons.Default.Person, R.string.nav_profile),
}
```

---

## Deep Links

```kotlin
@Serializable
data class VideoRoute(val videoId: String)

// Register deep link in NavGraph
composable<VideoRoute>(
    deepLinks = listOf(
        navDeepLink<VideoRoute>(
            basePath = "https://app.example.com/video"
        )
    )
) { backStackEntry ->
    val route = backStackEntry.toRoute<VideoRoute>()
    VideoScreen(videoId = route.videoId)
}
```

```xml
<!-- AndroidManifest.xml -->
<activity android:name=".MainActivity">
    <intent-filter android:autoVerify="true">
        <action android:name="android.intent.action.VIEW" />
        <category android:name="android.intent.category.DEFAULT" />
        <category android:name="android.intent.category.BROWSABLE" />
        <data android:scheme="https" android:host="app.example.com" />
    </intent-filter>
</activity>
```

---

## Navigate from ViewModel (Effect pattern)

```kotlin
// ViewModel emits navigation effects
sealed interface Effect {
    data class NavigateTo(val route: Any) : Effect
    data object NavigateBack : Effect
    data class NavigateAndClear(val route: Any) : Effect
}

// Screen collects and executes
LaunchedEffect(Unit) {
    viewModel.effect.collect { effect ->
        when (effect) {
            is Effect.NavigateTo -> navController.navigate(effect.route)
            Effect.NavigateBack -> navController.popBackStack()
            is Effect.NavigateAndClear -> navController.navigate(effect.route) {
                popUpTo(navController.graph.id) { inclusive = true }
            }
        }
    }
}
```

---

## Anti-Patterns

| ❌ NEVER | ✅ ALWAYS | Why |
|----------|----------|-----|
| String route literals inline `"home/{id}"` | `@Serializable` data classes | Typos, no compile-time check |
| `navController` passed deep into composable tree | Pass as lambda: `onNavigate: (Route) -> Unit` | Breaks testability, tight coupling |
| `navController.navigate()` in ViewModel | Emit `NavigateTo` effect, handle in Screen | ViewModel should not depend on NavController |
| No `launchSingleTop` for bottom tab navigation | Always use `launchSingleTop = true` | Creates duplicate destinations |
| No `restoreState` for bottom tabs | Always use `restoreState = true` | Loses scroll position on tab switch |
| Pass complex objects as nav args | Pass only IDs, load data in destination ViewModel | Objects not serializable, nav arg size limits |
| `popBackStack()` when no back stack | Check `navController.previousBackStackEntry != null` first | Silent crash |
| `remember(Unit)` for `hiltViewModel(parentEntry)` | `remember(backStackEntry) { ... }` | `Unit` key = never recomputes |
