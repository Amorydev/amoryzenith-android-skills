# Threading & ANR Prevention

> **When to read:** Any task involving `ANR`, `Main thread`, `Dispatchers`, `coroutine threading`, `blocking I/O`, `background work`, `WorkManager`, `thread safety`, `withContext`, `Mutex`.

---

## Threading Ground Rules

| Thread | For | Never do |
|--------|-----|----------|
| **Main (UI)** | UI updates, state observations | I/O, network, heavy computation |
| **Dispatchers.IO** | Network calls, disk reads/writes, DB | Long CPU-bound work |
| **Dispatchers.Default** | CPU-intensive: sort, parse, JSON | I/O operations |
| **Dispatchers.Unconfined** | Testing only | Production code |

> **ANR trigger:** Main thread blocked > 5 seconds (Activity) or > 10 seconds (Service).

---

## Correct Dispatcher Usage

```kotlin
// ❌ WRONG: I/O on Main thread = ANR risk
class MyViewModel : ViewModel() {
    fun loadUser() {
        viewModelScope.launch {
            val user = database.getUser()   // Room on Main? ANR!
            val response = api.fetchUser()  // Network on Main? Crash!
            _uiState.value = user.toUiState()
        }
    }
}

// ✅ CORRECT: Room and Retrofit handle dispatchers — but be explicit
class MyViewModel : ViewModel() {
    fun loadUser() {
        viewModelScope.launch {
            // Room: returns on Main if using Flow — OK
            // Retrofit: runs on its own thread pool — OK with suspend
            // For explicit control:
            val result = withContext(Dispatchers.IO) {
                repository.getUser()   // guaranteed on IO thread
            }
            _uiState.update { it.copy(user = result) }  // back on Main
        }
    }
}
```

### Repository Layer — Always Inject Dispatcher

```kotlin
// ❌ WRONG: Hardcoded dispatcher — hard to test
class UserRepository {
    suspend fun getUser(): User = withContext(Dispatchers.IO) {
        dao.getUser()
    }
}

// ✅ CORRECT: Injectable dispatcher — testable
class UserRepository @Inject constructor(
    private val dao: UserDao,
    @IoDispatcher private val ioDispatcher: CoroutineDispatcher,
) {
    suspend fun getUser(): User = withContext(ioDispatcher) {
        dao.getUser()
    }
}

// Hilt module
@Module @InstallIn(SingletonComponent::class)
object DispatcherModule {
    @Provides @IoDispatcher
    fun provideIoDispatcher(): CoroutineDispatcher = Dispatchers.IO

    @Provides @DefaultDispatcher
    fun provideDefaultDispatcher(): CoroutineDispatcher = Dispatchers.Default

    @Provides @MainDispatcher
    fun provideMainDispatcher(): CoroutineDispatcher = Dispatchers.Main
}

@Qualifier @Retention(AnnotationRetention.BINARY) annotation class IoDispatcher
@Qualifier @Retention(AnnotationRetention.BINARY) annotation class DefaultDispatcher
@Qualifier @Retention(AnnotationRetention.BINARY) annotation class MainDispatcher
```

---

## withContext vs async/await

```kotlin
// Sequential — use withContext
suspend fun loadProfile(): Profile {
    val user = withContext(Dispatchers.IO) { userDao.getUser() }
    val posts = withContext(Dispatchers.IO) { postDao.getPosts(user.id) }
    return Profile(user, posts)
}

// Parallel — use async
suspend fun loadDashboard(): Dashboard {
    return coroutineScope {
        val userDeferred = async(Dispatchers.IO) { userDao.getUser() }
        val statsDeferred = async(Dispatchers.IO) { statsApi.getStats() }
        val feedDeferred = async(Dispatchers.IO) { feedApi.getFeed() }
        Dashboard(
            user = userDeferred.await(),
            stats = statsDeferred.await(),
            feed = feedDeferred.await(),
        )
    }
}
```

---

## StateFlow — Thread-Safe State Updates

```kotlin
// ❌ WRONG: Not thread-safe — race condition
class MyViewModel : ViewModel() {
    val _state = MutableStateFlow(MyState())

    fun updateName(name: String) {
        _state.value = _state.value.copy(name = name)  // read-modify-write race!
    }
}

// ✅ CORRECT: update{} is atomic
class MyViewModel : ViewModel() {
    private val _state = MutableStateFlow(MyState())

    fun updateName(name: String) {
        _state.update { it.copy(name = name) }  // atomic — thread-safe
    }
}
```

---

## Mutex — Protect Shared Mutable State

```kotlin
class SafeRepository @Inject constructor() {
    private val mutex = Mutex()
    private var cachedData: List<Item> = emptyList()

    suspend fun getData(): List<Item> = mutex.withLock {
        if (cachedData.isEmpty()) {
            cachedData = fetchFromNetwork()
        }
        cachedData
    }

    suspend fun clearCache() = mutex.withLock {
        cachedData = emptyList()
    }
}
```

---

## WorkManager — Background Work

> For deferrable, guaranteed background work (syncing, upload, cleanup).

```kotlin
// Define worker
class SyncWorker(
    context: Context,
    params: WorkerParameters,
) : CoroutineWorker(context, params) {

    override suspend fun doWork(): Result {
        return try {
            syncRepository.sync()
            Result.success()
        } catch (e: Exception) {
            if (runAttemptCount < 3) Result.retry() else Result.failure()
        }
    }
}

// Enqueue
val syncRequest = PeriodicWorkRequestBuilder<SyncWorker>(
    repeatInterval = 1,
    repeatIntervalTimeUnit = TimeUnit.HOURS,
)
    .setConstraints(
        Constraints.Builder()
            .setRequiredNetworkType(NetworkType.CONNECTED)
            .build()
    )
    .build()

WorkManager.getInstance(context).enqueueUniquePeriodicWork(
    "sync_work",
    ExistingPeriodicWorkPolicy.KEEP,
    syncRequest,
)
```

---

## Detecting Main Thread Violations

```kotlin
// Enable StrictMode in debug builds to catch Main thread violations
class MyApp : Application() {
    override fun onCreate() {
        if (BuildConfig.DEBUG) {
            StrictMode.setThreadPolicy(
                StrictMode.ThreadPolicy.Builder()
                    .detectAll()
                    .penaltyLog()   // Log violations
                    // .penaltyDeath()  // Crash on violation (aggressive)
                    .build()
            )
        }
        super.onCreate()
    }
}
```

---

## Anti-Patterns

| ❌ NEVER | ✅ ALWAYS | Why |
|----------|----------|-----|
| Network call in `viewModelScope.launch {}` without explicit dispatcher | `withContext(Dispatchers.IO)` or library handles it | Retrofit is safe but Room needs IO for non-Flow queries |
| `Thread.sleep()` anywhere | `delay()` in coroutines | `Thread.sleep()` blocks the thread |
| `_state.value = _state.value.copy()` | `_state.update { it.copy() }` | Read-modify-write race condition |
| `GlobalScope.launch {}` for background work | `WorkManager` for deferrable, `viewModelScope` for UI-tied | GlobalScope never cancelled |
| Hardcoded `Dispatchers.IO` in repository | Inject `@IoDispatcher CoroutineDispatcher` | Untestable with hardcoded dispatcher |
| `runBlocking` on Main thread | `viewModelScope.launch {}` | Blocks Main thread = ANR |
| Multiple flows collected without `combine` | `combine(flow1, flow2) { a, b -> }` | Separate collections = duplicate emissions |
