# Offline-First Strategy

> **When to read:** Any task involving `offline`, `cache`, `network`, `sync`, `NetworkBoundResource`, `single source of truth`, `Resource`, `Loading`, `Error`, `stale data`, `refresh`, `retry`.

---

## Core Principle — Single Source of Truth

```
Network API ──fetch──► Room DB ──observe──► Repository ──► ViewModel ──► UI
                           ▲
                    Single Source of Truth
                    UI always reads from DB, never directly from API
```

> The UI **never** reads directly from the network response. The Repository fetches from the API, writes to Room, and the UI observes Room via Flow. This ensures consistent state and automatic offline support.

---

## Resource Wrapper — Loading / Success / Error

```kotlin
sealed interface Resource<out T> {
    data object Loading : Resource<Nothing>
    data class Success<T>(val data: T) : Resource<T>
    data class Error(val message: String, val cause: Throwable? = null) : Resource<Nothing>
}

// Extension helpers
val <T> Resource<T>.isLoading get() = this is Resource.Loading
val <T> Resource<T>.isSuccess get() = this is Resource.Success
val <T> Resource<T>.dataOrNull get() = (this as? Resource.Success)?.data
```

---

## NetworkBoundResource — Standard Pattern

> Show cache immediately → fetch fresh data → update cache → UI auto-updates via Flow.

```kotlin
fun <Domain, Entity, Dto> networkBoundResource(
    query: () -> Flow<List<Entity>>,              // observe local DB
    fetch: suspend () -> List<Dto>,               // call remote API
    saveFetchResult: suspend (List<Dto>) -> Unit, // write API result to DB
    shouldFetch: (List<Entity>) -> Boolean = { true },
    mapToDomain: (Entity) -> Domain,
): Flow<Resource<List<Domain>>> = flow {

    emit(Resource.Loading)

    val cached = query().first()

    if (cached.isNotEmpty()) {
        // Emit cached data immediately for fast UX
        emit(Resource.Success(cached.map(mapToDomain)))
    }

    if (shouldFetch(cached)) {
        try {
            val remote = fetch()
            saveFetchResult(remote)
            // DB update triggers Flow re-emission — UI gets fresh data automatically
            emitAll(
                query().map { entities ->
                    Resource.Success(entities.map(mapToDomain))
                }
            )
        } catch (e: IOException) {
            // No network — emit cached data with no error if cache exists
            if (cached.isEmpty()) {
                emit(Resource.Error("No internet connection. Please try again.", e))
            }
            // If cache exists, user already sees data — silent fail
        } catch (e: HttpException) {
            emit(Resource.Error("Server error: ${e.code()}", e))
        }
    } else {
        emitAll(query().map { Resource.Success(it.map(mapToDomain)) })
    }
}
```

### Usage in Repository

```kotlin
class ContentRepository @Inject constructor(
    private val api: ContentApi,
    private val dao: ContentDao,
) {
    fun getContentList(): Flow<Resource<List<Content>>> = networkBoundResource(
        query = { dao.observeAll() },
        fetch = { api.getContentList() },
        saveFetchResult = { dtos -> dao.replaceAll(dtos.map { it.toEntity() }) },
        shouldFetch = { cachedItems -> cachedItems.isEmpty() },
        mapToDomain = { entity -> entity.toDomain() },
    )

    fun getContentById(id: String): Flow<Resource<Content?>> = flow {
        emit(Resource.Loading)
        // Observe DB — updates when cache is refreshed
        emitAll(
            dao.observeById(id).map { entity ->
                Resource.Success(entity?.toDomain())
            }
        )
        // Fetch fresh data in background
        try {
            val dto = api.getContentById(id)
            dao.insert(dto.toEntity())
        } catch (e: IOException) {
            // Silently fail — DB observation still works
        }
    }
}
```

---

## ViewModel — Consuming Resource

```kotlin
class ContentViewModel @Inject constructor(
    private val repository: ContentRepository,
) : ViewModel() {

    private val _uiState = MutableStateFlow(ContentUiState())
    val uiState: StateFlow<ContentUiState> = _uiState.asStateFlow()

    init {
        loadContent()
    }

    private fun loadContent() {
        repository.getContentList()
            .onEach { resource ->
                _uiState.update { state ->
                    when (resource) {
                        Resource.Loading -> state.copy(isLoading = true, error = null)
                        is Resource.Success -> state.copy(
                            isLoading = false,
                            items = resource.data.toPersistentList(),
                            error = null,
                        )
                        is Resource.Error -> state.copy(
                            isLoading = false,
                            error = resource.message,
                        )
                    }
                }
            }
            .launchIn(viewModelScope)
    }

    fun retry() {
        loadContent()
    }
}
```

---

## Cache Invalidation Strategies

### Strategy 1 — Always fetch (most common for feeds)

```kotlin
shouldFetch = { true }  // Always try network, show cache while loading
```

### Strategy 2 — Fetch only when cache is empty

```kotlin
shouldFetch = { cachedItems -> cachedItems.isEmpty() }
```

### Strategy 3 — Time-based staleness

```kotlin
shouldFetch = { cachedItems ->
    val lastUpdated = dao.getLastUpdatedTimestamp() ?: 0L
    val cacheAgeMs = System.currentTimeMillis() - lastUpdated
    cacheAgeMs > TimeUnit.MINUTES.toMillis(15)  // refresh after 15 min
}
```

### Strategy 4 — Force refresh (pull-to-refresh)

```kotlin
// In ViewModel
fun refresh() {
    _isForceRefresh.value = true
    loadContent()
}

// In Repository — pass forceRefresh flag
fun getContent(forceRefresh: Boolean = false): Flow<Resource<List<Content>>> =
    networkBoundResource(
        shouldFetch = { cached -> forceRefresh || cached.isEmpty() },
        ...
    )
```

---

## Pagination with Offline Cache

```kotlin
class PaginatedRepository @Inject constructor(
    private val api: ContentApi,
    private val dao: ContentDao,
) {
    private var currentPage = 0
    private var hasMorePages = true

    fun observeContent(): Flow<List<Content>> =
        dao.observeAll().map { entities -> entities.map { it.toDomain() } }

    suspend fun loadNextPage() {
        if (!hasMorePages) return
        try {
            val response = api.getContent(page = currentPage, pageSize = 20)
            if (response.isEmpty()) {
                hasMorePages = false
                return
            }
            dao.insertAll(response.map { it.toEntity() })
            currentPage++
        } catch (e: IOException) {
            // No network — cached data still visible via observeContent()
        }
    }

    suspend fun refresh() {
        currentPage = 0
        hasMorePages = true
        try {
            val response = api.getContent(page = 0, pageSize = 20)
            dao.replaceAll(response.map { it.toEntity() })
            currentPage = 1
        } catch (e: IOException) {
            throw e  // Let ViewModel handle pull-to-refresh error
        }
    }
}
```

---

## Error Handling — Network vs Server vs Local

```kotlin
suspend fun safeApiCall(call: suspend () -> Response): Resource<Response> {
    return try {
        val response = call()
        if (response.isSuccessful) {
            Resource.Success(response.body()!!)
        } else {
            Resource.Error("Server error: ${response.code()} ${response.message()}")
        }
    } catch (e: IOException) {
        Resource.Error("No internet connection", e)
    } catch (e: HttpException) {
        Resource.Error("HTTP error: ${e.code()}", e)
    } catch (e: Exception) {
        Resource.Error("Unexpected error: ${e.message}", e)
    }
}
```

---

## Anti-Patterns

| ❌ NEVER | ✅ ALWAYS | Why |
|----------|----------|-----|
| UI observes API response directly | UI observes Room DB (via Flow) | Break in network = blank UI |
| Replace cache only on success | Keep stale cache visible while loading | Better UX during errors |
| Delete cache before API call succeeds | Delete only after successful insert | Failed fetch = empty UI |
| Fetch on Main thread | Suspend on IO dispatcher or Room handles it | ANR |
| Ignore `IOException` entirely | Emit `Resource.Error` if no cache exists | User gets no feedback |
| Pagination with `OFFSET` in large tables | Use cursor-based (ID-based) pagination | OFFSET gets slow at large pages |
| No retry mechanism | Always provide `retry()` in ViewModel | Users stuck on error state |
| Mix Error and Loading states | Clear `isLoading` in both Success and Error | Spinner stuck forever |
