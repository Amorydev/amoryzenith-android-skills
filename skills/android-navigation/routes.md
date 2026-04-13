# Routes — Definitions & Naming

> **When to read:** Any task involving `route`, `DestinationRoute`, `@Serializable`, route definition, route naming, navigation arguments, `data object`, `data class` route.

---

## Two Route Styles — String vs Type-safe

| Style | Use when | Example |
|-------|----------|---------|
| **String const** (`DestinationRoute`) | Simple routes without params, existing codebase | `ROOT_HOME_SCREEN_ROUTE` |
| **`@Serializable` data object** | Graph root or no-arg destination (new code) | `data object HomeRoute` |
| **`@Serializable` data class** | Destination with typed parameters (new code) | `data class ProfileRoute(val userId: String)` |

> **Rule for new features:** Always use `@Serializable`. Only use string constants when modifying existing string-route screens.

---

## String Routes — DestinationRoute (Legacy)

```kotlin
// Centralized in a single object per module or app
object DestinationRoute {
    // Graph roots
    const val ROOT_HOME_SCREEN_ROUTE    = "root_home_screen_route"
    const val ROOT_LOGIN_SCREEN_ROUTE   = "root_login_screen_route"
    const val ROOT_SETTING_SCREEN_ROUTE = "root_setting_screen_route"

    // Home graph
    const val HOME_SCREEN_ROUTE         = "$ROOT_HOME_SCREEN_ROUTE/home_screen"
    const val DISCOVERY_SCREEN_ROUTE    = "$ROOT_HOME_SCREEN_ROUTE/discovery_screen"
    const val NOTIFICATION_SCREEN_ROUTE = "$ROOT_HOME_SCREEN_ROUTE/notification_screen"

    // With arguments — embed in path
    const val DETAIL_SCREEN_ROUTE       = "detail_screen/{contentId}"
    fun detailScreenRoute(contentId: String) = "detail_screen/$contentId"
}
```

### String route argument extraction

```kotlin
composable(
    route = DestinationRoute.DETAIL_SCREEN_ROUTE,
    arguments = listOf(navArgument("contentId") { type = NavType.StringType }),
) { backStackEntry ->
    val contentId = backStackEntry.arguments?.getString("contentId") ?: return@composable
    DetailScreen(contentId = contentId)
}
```

---

## Type-safe Routes — @Serializable (Preferred for new code)

```kotlin
// No-arg graph root
@Serializable
data object HomeGraphRoot

@Serializable
data object CreationGraphRoot

@Serializable
data object LivestreamGraphRoot

// No-arg screen
@Serializable
data object HomeScreenRoute

@Serializable
data object DiscoveryScreenRoute

// With typed parameters
@Serializable
data class ProfileRoute(
    val profileId: String? = null,
    val profileType: ProfileType = ProfileType.MY_PROFILE,
    val profileOpenSourceType: ProfileOpenSourceType = ProfileOpenSourceType.NONE,
)

@Serializable
data class EditVideoRoute(
    val uri: String,
    val durationMs: Long,
)

@Serializable
data class VideoDetailRoute(
    val videoId: String,
    val autoPlay: Boolean = false,
)
```

### Navigate to type-safe route

```kotlin
// No args
navController.navigate(HomeScreenRoute)

// With args
navController.navigate(ProfileRoute(profileId = "user_123", profileType = ProfileType.OTHER_PROFILE))
navController.navigate(EditVideoRoute(uri = videoUri, durationMs = 30_000L))
```

### Extract typed args in composable

```kotlin
composable<ProfileRoute> { backStackEntry ->
    val route = backStackEntry.toRoute<ProfileRoute>()
    ProfileScreen(
        profileId = route.profileId,
        profileType = route.profileType,
    )
}
```

---

## NavController Extensions — Encapsulate Navigate Logic

> Prefer NavController extension functions over inline `navController.navigate()` calls — encapsulates route construction logic.

```kotlin
// feature/profile/ProfileNavigation.kt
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

// feature/video/VideoNavigation.kt
fun NavController.navigateToVideoDetail(videoId: String, autoPlay: Boolean = false) {
    navigate(VideoDetailRoute(videoId = videoId, autoPlay = autoPlay))
}

// Usage — clean and readable
navController.navigateToProfile(targetId = item.userId, localUserId = myId)
navController.navigateToVideoDetail(videoId = video.id)
```

---

## Route Naming Rules

| Category | Convention | Example |
|----------|------------|---------|
| Graph root | `{Feature}GraphRoot` | `HomeGraphRoot`, `CreationGraphRoot` |
| Screen route (object) | `{Feature}ScreenRoute` or `{Feature}Route` | `HomeScreenRoute`, `DiscoveryRoute` |
| Screen route (class with args) | `{Feature}Route(val arg: Type)` | `ProfileRoute`, `VideoDetailRoute` |
| String const — graph | `ROOT_{FEATURE}_SCREEN_ROUTE` | `ROOT_HOME_SCREEN_ROUTE` |
| String const — screen | `{FEATURE}_SCREEN_ROUTE` | `HOME_SCREEN_ROUTE` |

---

## Anti-Patterns

| ❌ NEVER | ✅ ALWAYS | Why |
|----------|----------|-----|
| String route literals inline `"home/{id}"` | Define in `DestinationRoute` or `@Serializable` class | Typos, no compile-time check |
| Pass complex objects as route args in strings | `@Serializable` data class with typed fields | Serialization errors, size limits |
| Nullable required args | Use non-null types, provide defaults for optional | Force-unwrap crashes |
| Duplicate route strings | Single definition in `DestinationRoute` or one Kotlin file | Hard to refactor |
| Mix string and type-safe routes in same graph | Pick one style per graph | Confusing, maintenance burden |
