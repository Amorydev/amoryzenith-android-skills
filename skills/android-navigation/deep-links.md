# Deep Links

> **When to read:** Any task involving `deepLink`, `navDeepLink`, `Uri`, `intent-filter`, `DeepLinkUtils`, `navigateTo` from external app/notification, `handleIntent`, `ACTION_VIEW`.

---

## Setup Flow

```
1. Define navDeepLink() in composable destination
2. Register intent-filter in AndroidManifest.xml
3. Handle in Activity — pass Intent to NavController
4. (Optional) Auth-gate: check token before navigating
```

---

## Step 1 — Register Deep Link in NavGraph

```kotlin
// Type-safe route with deep link
composable<VideoDetailRoute>(
    deepLinks = listOf(
        navDeepLink<VideoDetailRoute>(
            basePath = "https://app.example.com/video",
        )
    ),
) { backStackEntry ->
    val route = backStackEntry.toRoute<VideoDetailRoute>()
    VideoDetailScreen(videoId = route.videoId)
}

// String route with deep link
composable(
    route = DestinationRoute.DETAIL_SCREEN_ROUTE,
    deepLinks = listOf(
        navDeepLink {
            uriPattern = "https://app.example.com/detail/{contentId}"
            action = Intent.ACTION_VIEW
        }
    ),
    arguments = listOf(navArgument("contentId") { type = NavType.StringType }),
) { backStackEntry ->
    val contentId = backStackEntry.arguments?.getString("contentId") ?: return@composable
    DetailScreen(contentId = contentId)
}

// Profile with optional param
composable<ProfileRoute>(
    deepLinks = listOf(
        navDeepLink<ProfileRoute>(
            basePath = "https://app.example.com/profile",
        )
    ),
) { backStackEntry ->
    val route = backStackEntry.toRoute<ProfileRoute>()
    ProfileScreen(profileId = route.profileId)
}
```

---

## Step 2 — AndroidManifest.xml

```xml
<activity
    android:name=".MainActivity"
    android:launchMode="singleTop"
    android:exported="true">

    <!-- App launch -->
    <intent-filter>
        <action android:name="android.intent.action.MAIN" />
        <category android:name="android.intent.category.LAUNCHER" />
    </intent-filter>

    <!-- HTTPS deep links — requires autoVerify for App Links -->
    <intent-filter android:autoVerify="true">
        <action android:name="android.intent.action.VIEW" />
        <category android:name="android.intent.category.DEFAULT" />
        <category android:name="android.intent.category.BROWSABLE" />
        <data
            android:scheme="https"
            android:host="app.example.com" />
    </intent-filter>

    <!-- Custom scheme deep links (no verification needed) -->
    <intent-filter>
        <action android:name="android.intent.action.VIEW" />
        <category android:name="android.intent.category.DEFAULT" />
        <category android:name="android.intent.category.BROWSABLE" />
        <data
            android:scheme="myapp"
            android:host="open" />
    </intent-filter>

</activity>
```

---

## Step 3 — Handle Intent in Activity

```kotlin
// MainActivity.kt
class MainActivity : ComponentActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            val navController = rememberNavController()

            // NavController handles deep link from launch intent automatically
            // if navDeepLink() is registered in composable destination
            AppNavHost(navController = navController)
        }
    }

    // Handle deep link when app is already running (singleTop)
    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        // NavController will handle this via handleDeepLink if setup correctly
    }
}
```

---

## Step 4 — Auth-Gated Deep Links (Project Pattern)

> For deep links that require authentication, parse the URI first, check auth state, then navigate.

```kotlin
// AppNavHost or root composable
@Composable
fun DeepLinkHandler(
    navController: NavController,
    deepLinkUri: Uri?,
    getUserToken: suspend () -> String,
) {
    val applicationScope = rememberCoroutineScope()

    LaunchedEffect(deepLinkUri) {
        val uri = deepLinkUri ?: return@LaunchedEffect
        val deepLinkData = DeepLinkUtils.parse(uri)

        applicationScope.launch {
            val token = getUserToken()
            if (token.isNotEmpty()) {
                withContext(Dispatchers.Main) {
                    DeepLinkUtils.navigateTo(navController, deepLinkData)
                }
            } else {
                // Redirect to login, save deep link for after auth
                withContext(Dispatchers.Main) {
                    navController.navigate(LoginRoute) {
                        popUpTo(navController.graph.id) { inclusive = true }
                    }
                }
            }
        }
    }
}
```

### DeepLinkUtils pattern

```kotlin
object DeepLinkUtils {

    fun parse(uri: Uri): DeepLinkData {
        return when {
            uri.pathSegments.firstOrNull() == "video" -> {
                val videoId = uri.getQueryParameter("id") ?: uri.lastPathSegment ?: ""
                DeepLinkData.Video(videoId)
            }
            uri.pathSegments.firstOrNull() == "profile" -> {
                val userId = uri.lastPathSegment ?: ""
                DeepLinkData.Profile(userId)
            }
            else -> DeepLinkData.Home
        }
    }

    fun navigateTo(navController: NavController, data: DeepLinkData) {
        when (data) {
            is DeepLinkData.Video   -> navController.navigate(VideoDetailRoute(videoId = data.videoId))
            is DeepLinkData.Profile -> navController.navigateToProfile(targetId = data.userId, localUserId = "")
            DeepLinkData.Home       -> navController.navigate(HomeGraphRoot)
        }
    }
}

sealed interface DeepLinkData {
    data object Home : DeepLinkData
    data class Video(val videoId: String) : DeepLinkData
    data class Profile(val userId: String) : DeepLinkData
}
```

---

## Push Notification Deep Links

```kotlin
// FCM — build notification with deep link URI
val notificationUri = "https://app.example.com/video?id=$videoId".toUri()

val notification = NotificationCompat.Builder(context, CHANNEL_ID)
    .setContentTitle(title)
    .setContentText(message)
    .setContentIntent(
        PendingIntent.getActivity(
            context,
            requestCode,
            Intent(Intent.ACTION_VIEW, notificationUri).apply {
                setPackage(context.packageName)
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            },
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
    )
    .build()
```

---

## Anti-Patterns

| ❌ NEVER | ✅ ALWAYS | Why |
|----------|----------|-----|
| Navigate to deep link destination directly without auth check | Gate behind token check first | Crashes on unauth API calls |
| Hard-code deep link URIs in multiple places | Centralize in `DeepLinkUtils` or constants | Hard to update domain |
| Missing `android:launchMode="singleTop"` | Set in Manifest | Creates multiple Activity instances |
| Parse URI in Composable body | Parse in `LaunchedEffect` or ViewModel | Side effect in composition |
| Missing `android:autoVerify="true"` for HTTPS links | Set for App Links to avoid chooser dialog | User sees browser picker |
| Forget to handle `onNewIntent` for foreground app | Handle or let NavController handle automatically | Deep link ignored when app is open |
| Navigate on every recomposition | Key `LaunchedEffect` on the URI value | Navigates repeatedly |
