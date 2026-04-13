# Memory Management & Leak Prevention

> **When to read:** Any task involving `memory leak`, `OOM`, `LeakCanary`, `Activity reference in ViewModel`, `static context`, `bitmap`, `coroutine cancel`, `Flow lifecycle`, `DisposableEffect`.

---

## LeakCanary — Setup

```kotlin
// build.gradle (app module)
dependencies {
    debugImplementation("com.squareup.leakcanary:leakcanary-android:2.14")
    // No code changes needed — auto-detects leaks in debug build
}

// LeakCanary reports appear as notifications on device
// Fix ALL reported leaks before shipping — never suppress
```

---

## Common Leak Sources

| Source | Problem | Fix |
|--------|---------|-----|
| Activity in ViewModel | ViewModel outlives Activity — holds reference → Activity never GC'd | Never inject Activity into ViewModel |
| Fragment in ViewModel | Same as above | Never inject Fragment into ViewModel |
| Anonymous listener | Inner class holds outer class reference | Use `WeakReference` or unregister in `onDispose` |
| Static Context | `companion object { val ctx: Context }` | Use `applicationContext` if context needed statically |
| Bitmap not recycled | Large bitmap held in memory | Use Coil — manages memory automatically |
| Coroutine not cancelled | Infinite coroutine loop with no scope | Use `viewModelScope` — auto-cancelled on clear |
| `lifecycleScope.launch { flow.collect {} }` | Fragment destroyed, collection continues | `collectAsStateWithLifecycle()` or `repeatOnLifecycle` |

---

## ViewModel — Never Hold UI References

```kotlin
// ❌ WRONG: ViewModel holds Activity/Fragment reference = LEAK
class MyViewModel : ViewModel() {
    var activity: Activity? = null          // LEAK — Activity never collected
    var fragment: Fragment? = null          // LEAK
    var binding: ViewBinding? = null        // LEAK
    lateinit var callback: MyCallback       // LEAK if callback = anonymous inner class
}

// ✅ CORRECT: ViewModel holds only domain/data dependencies
@HiltViewModel
class MyViewModel @Inject constructor(
    private val useCase: GetItemsUseCase,   // domain — no Android dependency
    private val repository: ItemRepository, // data — no Android dependency
    private val savedStateHandle: SavedStateHandle,
) : ViewModel()
```

---

## Flow Collection — Lifecycle-Aware

```kotlin
// ❌ WRONG: Collect in Fragment without lifecycle awareness
// Fragment is in backstack (stopped), collection continues = wasted work + potential crash
class MyFragment : Fragment() {
    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        lifecycleScope.launch {
            viewModel.uiState.collect { render(it) }  // continues when Fragment stopped
        }
    }
}

// ✅ CORRECT in Fragment — stops when Fragment is in background
class MyFragment : Fragment() {
    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        viewLifecycleOwner.lifecycleScope.launch {
            viewLifecycleOwner.repeatOnLifecycle(Lifecycle.State.STARTED) {
                viewModel.uiState.collect { render(it) }
            }
        }
    }
}

// ✅ CORRECT in Compose — use collectAsStateWithLifecycle()
@Composable
fun MyScreen(viewModel: MyViewModel) {
    val uiState by viewModel.uiState.collectAsStateWithLifecycle()
    // Automatically pauses collection when composable is not visible
}
```

---

## Listener Cleanup — DisposableEffect

```kotlin
// ❌ WRONG: Listener registered but never unregistered
@Composable
fun NetworkAwareComponent(onNetworkChange: (Boolean) -> Unit) {
    val context = LocalContext.current
    val networkCallback = object : ConnectivityManager.NetworkCallback() {
        override fun onAvailable(network: Network) { onNetworkChange(true) }
        override fun onLost(network: Network) { onNetworkChange(false) }
    }
    // Registered — but never unregistered!
    (context.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager)
        .registerDefaultNetworkCallback(networkCallback)
}

// ✅ CORRECT: DisposableEffect ensures cleanup
@Composable
fun NetworkAwareComponent(onNetworkChange: (Boolean) -> Unit) {
    val context = LocalContext.current

    DisposableEffect(context) {
        val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
        val callback = object : ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: Network) { onNetworkChange(true) }
            override fun onLost(network: Network) { onNetworkChange(false) }
        }
        cm.registerDefaultNetworkCallback(callback)
        onDispose {
            cm.unregisterNetworkCallback(callback)  // always cleaned up
        }
    }
}
```

---

## Coroutine Scope — Use Structured Scopes

```kotlin
// ❌ WRONG: GlobalScope — never cancelled, leaks forever
class MyViewModel : ViewModel() {
    fun loadData() {
        GlobalScope.launch { /* runs until process dies */ }
    }
}

// ❌ WRONG: Custom CoroutineScope without cancellation
class MyRepository {
    private val scope = CoroutineScope(Dispatchers.IO)  // never cancelled

    fun startPolling() {
        scope.launch { /* leaks if repository is abandoned */ }
    }
}

// ✅ CORRECT: viewModelScope — auto-cancelled on ViewModel.onCleared()
class MyViewModel : ViewModel() {
    fun loadData() {
        viewModelScope.launch {
            repository.getData()  // cancelled when ViewModel is cleared
        }
    }
}

// ✅ CORRECT: Custom scope with explicit cancel
class MyRepository @Inject constructor() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    fun startPolling() {
        scope.launch { /* ... */ }
    }

    fun cancel() {
        scope.cancel()  // caller is responsible for calling this
    }
}

// ✅ CORRECT in Hilt — use @ApplicationScope
class MyService @Inject constructor(
    @ApplicationScope private val appScope: CoroutineScope,
) {
    fun doWork() {
        appScope.launch { /* tied to app lifecycle via Hilt */ }
    }
}
```

---

## Bitmap & Image Memory

```kotlin
// ❌ WRONG: Manual Bitmap decoding — no memory management
val bitmap = BitmapFactory.decodeFile(path)  // stays in memory until GC
imageView.setImageBitmap(bitmap)

// ✅ CORRECT: Coil — LRU memory cache + disk cache + lifecycle awareness
AsyncImage(
    model = ImageRequest.Builder(LocalContext.current)
        .data(imageUrl)
        .size(200, 200)                      // downsample to display size
        .memoryCachePolicy(CachePolicy.ENABLED)
        .diskCachePolicy(CachePolicy.ENABLED)
        .crossfade(true)
        .build(),
    contentDescription = null,
    modifier = Modifier.size(100.sizeDp()),
    contentScale = ContentScale.Crop,
)
```

---

## Memory Profiler — Find Leaks

```
Android Studio → Profiler → Memory
→ Trigger GC (trash can icon)
→ Take heap dump
→ Filter by "Activity", "Fragment", "ViewModel"
→ Multiple instances of same class = likely leak

Alternatively: LeakCanary notification on device
→ Tap notification → Full leak trace with fix suggestion
```

---

## Anti-Patterns

| ❌ NEVER | ✅ ALWAYS | Why |
|----------|----------|-----|
| `Activity` / `Fragment` field in ViewModel | Inject only use cases / repositories | ViewModel outlives UI |
| `GlobalScope.launch {}` | `viewModelScope` / `lifecycleScope` / `@ApplicationScope` | Never cancelled |
| `lifecycleScope.launch { flow.collect {} }` in Fragment | `repeatOnLifecycle(STARTED)` or Compose `collectAsStateWithLifecycle()` | Collects in background → wasted work |
| `static Context` reference | `applicationContext` if truly needed | App context is safe; Activity context = leak |
| Register listener without unregistering | `DisposableEffect { onDispose { unregister() } }` | Listener holds reference to screen |
| Manual `Bitmap` handling | Coil with `.size()` downsampling | OOM on large images |
| `companion object { lateinit var ctx }` | Inject via Hilt | Static = never GC'd |
