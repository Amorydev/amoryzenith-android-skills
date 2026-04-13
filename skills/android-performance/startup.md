# Startup Optimization

> **When to read:** Any task involving `cold start`, `warm start`, `slow launch`, `Application.onCreate`, `Baseline Profile`, `startup tracing`, `splash screen`, `lazy init`, `Hilt startup`.

---

## Cold Start Flow — Where Time Is Spent

```
Process created
    └─► Application.onCreate()         ← #1 most common bottleneck
            SDK inits, Hilt, Firebase
    └─► Activity.onCreate()
            Theme, layout inflation
    └─► First frame rendered           ← visible to user
            Initial data load, image load
    └─► Content loaded                 ← fully interactive
```

> **Goal:** Get to "First frame rendered" in < 500ms. Everything else loads progressively.

---

## Application.onCreate() — Rules

```kotlin
// ❌ WRONG: Everything initialized synchronously at startup
class MyApp : Application() {
    override fun onCreate() {
        super.onCreate()
        Firebase.initialize(this)          // heavy
        SomeAnalyticsSDK.init(this)        // heavy
        heavyDatabase.init(this)           // blocks main thread
        loadUserPreferences()              // I/O on Main thread
    }
}

// ✅ CORRECT: Only critical init on Main, rest lazy or async
class MyApp : Application() {
    override fun onCreate() {
        super.onCreate()
        // Only what MUST be ready before first frame
        initCrashReporting()              // lightweight, critical
        // Defer everything else
        applicationScope.launch(Dispatchers.IO) {
            initAnalytics()
            preloadUserPreferences()
        }
    }
}
```

### Lazy Dependency Init with Hilt

```kotlin
// ❌ WRONG: Heavy dependency created at injection time
@Singleton
class HeavyRepository @Inject constructor(
    private val heavyProcessor: HeavyProcessor,  // created immediately
)

// ✅ CORRECT: Use Provider<T> — created only when first called
@Singleton
class LazyRepository @Inject constructor(
    private val heavyProcessorProvider: Provider<HeavyProcessor>,
) {
    fun processWhenNeeded() {
        val processor = heavyProcessorProvider.get()  // lazy — created on first call
        processor.run()
    }
}

// ✅ Or Dagger's @Lazy
@Singleton
class LazyRepository @Inject constructor(
    private val heavyProcessor: Lazy<HeavyProcessor>,
) {
    fun process() = heavyProcessor.get().run()
}
```

---

## Startup Library — Ordered Init

```kotlin
// Use AndroidX Startup to control init order and defer non-critical SDKs
class AnalyticsInitializer : Initializer<Analytics> {
    override fun create(context: Context): Analytics {
        return Analytics.initialize(context)
    }

    override fun dependencies(): List<Class<out Initializer<*>>> = emptyList()
}

// Manifest — auto-discovered
// <provider android:name="androidx.startup.InitializationProvider">
//     <meta-data android:name="com.example.AnalyticsInitializer"
//                android:value="androidx.startup" />
// </provider>

// Or manual init (to control timing)
AppInitializer.getInstance(context)
    .initializeComponent(AnalyticsInitializer::class.java)
```

---

## Baseline Profiles — 30-40% Faster Cold Start

> Pre-compiles critical code paths (AOT) so the JIT compiler doesn't have to on first launch.

```kotlin
// 1. Add dependency
// baseline-profile module build.gradle
dependencies {
    implementation("androidx.profileinstaller:profileinstaller:1.3.1")
}

// app/build.gradle
plugins { id("androidx.baselineprofile") }

// 2. Create generator
@RunWith(AndroidJUnit4::class)
class BaselineProfileGenerator {
    @get:Rule
    val rule = BaselineProfileRule()

    @Test
    fun generate() = rule.collect(packageName = "com.example.app") {
        // Cover critical user paths
        pressHome()
        startActivityAndWait()

        // Navigate to most-used screens
        device.findObject(By.text("Home")).click()
        device.waitForIdle()
        device.findObject(By.text("Feed")).click()
        device.waitForIdle()
    }
}

// 3. Generate
// ./gradlew :baseline-profile:generateBaselineProfile

// 4. Verify generated profile at:
// app/src/main/baseline-prof.txt
```

---

## Startup Tracing — Find the Bottleneck

```kotlin
// Add custom trace sections to find slow init code
class MyApp : Application() {
    override fun onCreate() {
        TraceCompat.beginSection("MyApp#onCreate")
        super.onCreate()
        TraceCompat.beginSection("SDKInit")
        initSDKs()
        TraceCompat.endSection()
        TraceCompat.endSection()
    }
}

// View in: Android Studio Profiler → CPU → System Trace
// or: adb shell am start -W com.example/.MainActivity
```

### Measure with Macrobenchmark

```kotlin
@RunWith(AndroidJUnit4::class)
class StartupBenchmark {
    @get:Rule
    val benchmarkRule = MacrobenchmarkRule()

    @Test
    fun coldStartup() = benchmarkRule.measureRepeated(
        packageName = "com.example.app",
        metrics = listOf(StartupTimingMetric()),
        iterations = 5,
        startupMode = StartupMode.COLD,
    ) {
        pressHome()
        startActivityAndWait()
    }
}
```

---

## Splash Screen — Show Content Fast

```kotlin
// Use SplashScreen API — shown immediately by system, no layout inflation needed
class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        val splashScreen = installSplashScreen()

        // Keep splash visible while data loads
        splashScreen.setKeepOnScreenCondition {
            !viewModel.isReady.value
        }

        super.onCreate(savedInstanceState)
        setContent { AppContent() }
    }
}
```

```xml
<!-- themes.xml -->
<style name="Theme.App.Starting" parent="Theme.SplashScreen">
    <item name="windowSplashScreenBackground">@color/brand_primary</item>
    <item name="windowSplashScreenAnimatedIcon">@drawable/ic_logo</item>
    <item name="postSplashScreenTheme">@style/Theme.App</item>
</style>
```

---

## Anti-Patterns

| ❌ NEVER | ✅ ALWAYS | Why |
|----------|----------|-----|
| Blocking I/O in `Application.onCreate()` | Dispatch to `Dispatchers.IO` | Delays first frame = bad TTI |
| Init all SDKs eagerly | Lazy init with `Provider<T>` or `Lazy<T>` | Unused SDKs still cost startup time |
| Manual `Thread.sleep()` for splash timing | `SplashScreen.setKeepOnScreenCondition` | Adds fixed artificial delay |
| No Baseline Profile in release | Generate and ship Baseline Profile | Up to 40% slower cold start |
| Shipping release without measuring startup | `MacrobenchmarkRule` + CI measurement | Regressions go undetected |
