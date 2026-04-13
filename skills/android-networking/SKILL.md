---
name: android-networking
description: Networking patterns cho Android. Retrofit, OkHttp, NetworkBoundResource, error handling, interceptors. Dùng khi gọi API, xử lý network, hoặc tối ưu request.
---

# Android Networking

> **Triết lý:** Network là không đáng tin cậy. Luôn plan cho worst case: timeout, lỗi, mất mạng.

---

## 🏗️ Architecture

```
UI → ViewModel → UseCase → Repository → DataSource (Remote/Local)
                                             ↓
                                     Retrofit + OkHttp
                                             ↓
                                        REST API
```

---

## 🔧 Retrofit Setup

### API Interface

```kotlin
interface StreamingApi {
    @GET("api/v1/content")
    suspend fun getContentList(
        @Query("page") page: Int = 0,
        @Query("limit") limit: Int = 20,
    ): ApiResponse<List<ContentDto>>

    @GET("api/v1/content/{id}")
    suspend fun getContentDetail(
        @Path("id") id: String,
    ): ApiResponse<ContentDetailDto>

    @POST("api/v1/content/like")
    suspend fun likeContent(
        @Body request: LikeRequest,
    ): ApiResponse<Unit>

    @Multipart
    @POST("api/v1/upload")
    suspend fun uploadFile(
        @Part file: MultipartBody.Part,
    ): ApiResponse<UploadResult>
}
```

### API Response Wrapper

```kotlin
// ── Generic API Response ─────────────
data class ApiResponse<T>(
    val success: Boolean,
    val data: T?,
    val message: String?,
    val error: ApiError?,
)

data class ApiError(
    val code: Int,
    val message: String,
)

// ── Domain Result ────────────────────
sealed class Resource<out T> {
    data object Loading : Resource<Nothing>()
    data class Success<T>(val data: T) : Resource<T>()
    data class Error(val message: String, val code: Int? = null) : Resource<Nothing>()
}
```

---

## 🔗 OkHttp Interceptors

### Hilt Module

```kotlin
@Module
@InstallIn(SingletonComponent::class)
object NetworkModule {

    @Singleton
    @Provides
    fun provideOkHttpClient(
        authInterceptor: AuthInterceptor,
        loggingInterceptor: HttpLoggingInterceptor,
    ): OkHttpClient {
        return OkHttpClient.Builder()
            .addInterceptor(authInterceptor)          // Auth token
            .addInterceptor(loggingInterceptor)       // Debug logging
            .connectTimeout(30, TimeUnit.SECONDS)
            .readTimeout(30, TimeUnit.SECONDS)
            .writeTimeout(30, TimeUnit.SECONDS)
            .build()
    }

    @Singleton
    @Provides
    fun provideRetrofit(okHttpClient: OkHttpClient): Retrofit {
        return Retrofit.Builder()
            .baseUrl(BuildConfig.API_BASE_URL)
            .client(okHttpClient)
            .addConverterFactory(GsonConverterFactory.create())
            .build()
    }

    @Provides
    fun provideStreamingApi(retrofit: Retrofit): StreamingApi {
        return retrofit.create(StreamingApi::class.java)
    }

    @Provides
    fun provideLoggingInterceptor(): HttpLoggingInterceptor {
        return HttpLoggingInterceptor().apply {
            level = if (BuildConfig.DEBUG) {
                HttpLoggingInterceptor.Level.BODY
            } else {
                HttpLoggingInterceptor.Level.NONE
            }
        }
    }
}
```

### Auth Interceptor

```kotlin
class AuthInterceptor @Inject constructor(
    private val tokenProvider: TokenProvider,
) : Interceptor {
    override fun intercept(chain: Interceptor.Chain): Response {
        val token = tokenProvider.getToken()
        val request = chain.request().newBuilder().apply {
            if (token != null) {
                addHeader("Authorization", "Bearer $token")
            }
            addHeader("Content-Type", "application/json")
            addHeader("Accept", "application/json")
        }.build()
        return chain.proceed(request)
    }
}
```

---

## 🛡️ Error Handling

### SafeApiCall Pattern

```kotlin
// ── Gọi API an toàn ─────────────────
suspend fun <T> safeApiCall(
    apiCall: suspend () -> ApiResponse<T>,
): Resource<T> {
    return try {
        val response = apiCall()
        if (response.success && response.data != null) {
            Resource.Success(response.data)
        } else {
            Resource.Error(
                message = response.message ?: "Lỗi không xác định",
                code = response.error?.code,
            )
        }
    } catch (e: IOException) {
        Resource.Error("Không có kết nối mạng. Vui lòng thử lại.")
    } catch (e: HttpException) {
        val code = e.code()
        val message = when (code) {
            401 -> "Phiên đăng nhập hết hạn"
            403 -> "Không có quyền truy cập"
            404 -> "Không tìm thấy dữ liệu"
            429 -> "Quá nhiều yêu cầu. Vui lòng đợi."
            in 500..599 -> "Lỗi máy chủ. Vui lòng thử lại sau."
            else -> "Lỗi: $code"
        }
        Resource.Error(message, code)
    } catch (e: Exception) {
        Resource.Error("Đã xảy ra lỗi: ${e.localizedMessage}")
    }
}

// ── Sử dụng trong Repository ─────────
class ContentRepository @Inject constructor(
    private val api: StreamingApi,
) {
    suspend fun getContentList(page: Int): Resource<List<Content>> {
        return safeApiCall { api.getContentList(page) }.map { dtos ->
            dtos.map { it.toDomain() }
        }
    }
}
```

---

## 📡 Network Connectivity

### Kiểm tra trạng thái mạng

```kotlin
class NetworkMonitor @Inject constructor(
    @ApplicationContext private val context: Context,
) {
    val isOnline: Flow<Boolean> = callbackFlow {
        val connectivityManager = context.getSystemService<ConnectivityManager>()
        val callback = object : ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: Network) { trySend(true) }
            override fun onLost(network: Network) { trySend(false) }
        }

        val request = NetworkRequest.Builder()
            .addCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
            .build()

        connectivityManager?.registerNetworkCallback(request, callback)

        // Emit trạng thái ban đầu
        val currentNetwork = connectivityManager?.activeNetwork
        trySend(currentNetwork != null)

        awaitClose {
            connectivityManager?.unregisterNetworkCallback(callback)
        }
    }.distinctUntilChanged()
}
```

---

## 📋 Quy tắc Networking

| ❌ KHÔNG | ✅ NÊN |
|----------|--------|
| Gọi API trên Main thread | `suspend fun` + `ioDispatcher` |
| Catch `Exception` chung | Catch cụ thể: `IOException`, `HttpException` |
| Hardcode base URL | `BuildConfig.API_BASE_URL` |
| Log body ở production | `Level.NONE` ở release build |
| Truyền DTO lên UI | Map DTO → Domain Model |
| Bỏ qua lỗi network | Hiển thị thông báo lỗi + retry |
| Không set timeout | 30s connect + 30s read |

---

## 📝 Checklist

```
📡 NETWORKING CHECKPOINT:

- [ ] Retrofit interface dùng suspend fun
- [ ] OkHttp interceptors: Auth + Logging
- [ ] Error handling: safeApiCall pattern
- [ ] DTO → Domain Model mapping
- [ ] Base URL từ BuildConfig
- [ ] Timeout cấu hình hợp lý
- [ ] Network state monitoring
- [ ] Logging tắt ở production
```
