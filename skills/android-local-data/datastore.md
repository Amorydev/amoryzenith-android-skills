# DataStore

> **When to read:** Any task involving `DataStore`, `Preferences`, `key-value`, `settings`, `user token`, `theme`, `language`, `first launch`, `SharedPreferences`, `Proto DataStore`, `EncryptedSharedPreferences`.

---

## Decision Table — Which DataStore?

| Type | Use when | Key benefit |
|------|----------|-------------|
| **DataStore Preferences** | Simple primitives: Boolean, Int, String, Float | No schema, easy setup |
| **Proto DataStore** | Typed, structured objects (complex preferences) | Type-safe, schema versioning |
| **EncryptedSharedPreferences** | Sensitive data: tokens, secrets | AES-GCM encryption |

> **Never use `SharedPreferences`** — not coroutine-safe, no Flow support, can block Main thread.

---

## DataStore Preferences — Setup

```kotlin
// Singleton extension on Context (top-level in file)
private val Context.dataStore: DataStore<Preferences> by preferencesDataStore(
    name = "app_settings",
)

// Keys — define all keys in one object
object PrefsKeys {
    val IS_DARK_MODE     = booleanPreferencesKey("is_dark_mode")
    val USER_TOKEN       = stringPreferencesKey("user_token")
    val LANGUAGE         = stringPreferencesKey("language")
    val FIRST_LAUNCH     = booleanPreferencesKey("first_launch")
    val FONT_SIZE        = intPreferencesKey("font_size")
    val NOTIFICATION_ON  = booleanPreferencesKey("notification_enabled")
}
```

---

## Repository Pattern

```kotlin
class SettingsRepository @Inject constructor(
    @ApplicationContext private val context: Context,
) {
    // ── Read as Flow ──────────────────────────────────────────────
    val isDarkMode: Flow<Boolean> = context.dataStore.data
        .catch { e ->
            if (e is IOException) emit(emptyPreferences())
            else throw e
        }
        .map { prefs -> prefs[PrefsKeys.IS_DARK_MODE] ?: false }

    val userToken: Flow<String?> = context.dataStore.data
        .catch { e -> if (e is IOException) emit(emptyPreferences()) else throw e }
        .map { prefs -> prefs[PrefsKeys.USER_TOKEN] }

    val language: Flow<String> = context.dataStore.data
        .catch { e -> if (e is IOException) emit(emptyPreferences()) else throw e }
        .map { prefs -> prefs[PrefsKeys.LANGUAGE] ?: "en" }

    val isFirstLaunch: Flow<Boolean> = context.dataStore.data
        .catch { e -> if (e is IOException) emit(emptyPreferences()) else throw e }
        .map { prefs -> prefs[PrefsKeys.FIRST_LAUNCH] ?: true }

    // ── Write ─────────────────────────────────────────────────────
    suspend fun setDarkMode(enabled: Boolean) {
        context.dataStore.edit { prefs ->
            prefs[PrefsKeys.IS_DARK_MODE] = enabled
        }
    }

    suspend fun setUserToken(token: String?) {
        context.dataStore.edit { prefs ->
            if (token != null) prefs[PrefsKeys.USER_TOKEN] = token
            else prefs.remove(PrefsKeys.USER_TOKEN)
        }
    }

    suspend fun setLanguage(code: String) {
        context.dataStore.edit { prefs ->
            prefs[PrefsKeys.LANGUAGE] = code
        }
    }

    suspend fun markFirstLaunchDone() {
        context.dataStore.edit { prefs ->
            prefs[PrefsKeys.FIRST_LAUNCH] = false
        }
    }

    // ── Clear all (logout) ────────────────────────────────────────
    suspend fun clearAll() {
        context.dataStore.edit { it.clear() }
    }

    // ── Clear specific keys on logout (preserve settings) ─────────
    suspend fun clearAuthData() {
        context.dataStore.edit { prefs ->
            prefs.remove(PrefsKeys.USER_TOKEN)
        }
    }
}
```

---

## Hilt Module

```kotlin
@Module
@InstallIn(SingletonComponent::class)
object DataStoreModule {

    @Singleton
    @Provides
    fun provideDataStore(@ApplicationContext context: Context): DataStore<Preferences> {
        return PreferenceDataStoreFactory.create(
            produceFile = { context.preferencesDataStoreFile("app_settings") }
        )
    }
}

// Inject via constructor
class SettingsRepository @Inject constructor(
    private val dataStore: DataStore<Preferences>,
) {
    val isDarkMode: Flow<Boolean> = dataStore.data
        .catch { e -> if (e is IOException) emit(emptyPreferences()) else throw e }
        .map { it[PrefsKeys.IS_DARK_MODE] ?: false }

    suspend fun setDarkMode(enabled: Boolean) {
        dataStore.edit { it[PrefsKeys.IS_DARK_MODE] = enabled }
    }
}
```

---

## Collect in ViewModel

```kotlin
class SettingsViewModel @Inject constructor(
    private val settingsRepository: SettingsRepository,
) : ViewModel() {

    val uiState: StateFlow<SettingsUiState> = combine(
        settingsRepository.isDarkMode,
        settingsRepository.language,
        settingsRepository.isFirstLaunch,
    ) { isDarkMode, language, isFirstLaunch ->
        SettingsUiState(
            isDarkMode = isDarkMode,
            language = language,
            isFirstLaunch = isFirstLaunch,
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5000),
        initialValue = SettingsUiState(),
    )

    fun toggleDarkMode(enabled: Boolean) {
        viewModelScope.launch {
            settingsRepository.setDarkMode(enabled)
        }
    }
}
```

---

## Proto DataStore — Typed Preferences

> Use when preferences have complex structure or need schema evolution.

```kotlin
// 1. Define proto schema (app/src/main/proto/user_prefs.proto)
// syntax = "proto3";
// message UserPreferences {
//     bool is_dark_mode = 1;
//     string language = 2;
//     int32 font_size = 3;
// }

// 2. Implement Serializer
object UserPreferencesSerializer : Serializer<UserPreferences> {
    override val defaultValue: UserPreferences = UserPreferences.getDefaultInstance()

    override suspend fun readFrom(input: InputStream): UserPreferences {
        return try {
            UserPreferences.parseFrom(input)
        } catch (e: InvalidProtocolBufferException) {
            throw CorruptionException("Cannot read proto.", e)
        }
    }

    override suspend fun writeTo(t: UserPreferences, output: OutputStream) {
        t.writeTo(output)
    }
}

// 3. Create DataStore
private val Context.userPrefsStore: DataStore<UserPreferences> by dataStore(
    fileName = "user_prefs.pb",
    serializer = UserPreferencesSerializer,
)

// 4. Read / Write
val userPrefs: Flow<UserPreferences> = context.userPrefsStore.data

suspend fun setDarkMode(enabled: Boolean) {
    context.userPrefsStore.updateData { prefs ->
        prefs.toBuilder().setIsDarkMode(enabled).build()
    }
}
```

---

## Sensitive Data — EncryptedSharedPreferences

```kotlin
// For tokens, secrets, auth data — NOT plain DataStore
class SecureStorage @Inject constructor(
    @ApplicationContext private val context: Context,
) {
    private val masterKey = MasterKey.Builder(context)
        .setKeyScheme(MasterKey.KeyScheme.AES256_GCM)
        .build()

    private val prefs: SharedPreferences = EncryptedSharedPreferences.create(
        context,
        "secure_prefs",
        masterKey,
        EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
        EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM,
    )

    fun saveToken(token: String) {
        prefs.edit().putString("auth_token", token).apply()
    }

    fun getToken(): String? = prefs.getString("auth_token", null)

    fun clearToken() {
        prefs.edit().remove("auth_token").apply()
    }
}
```

> **Note:** `EncryptedSharedPreferences` does not support `Flow`. Use for write-once / read-once sensitive values. For observable preferences, use plain DataStore (non-sensitive) + Keystore for encryption if needed.

---

## Anti-Patterns

| ❌ NEVER | ✅ ALWAYS | Why |
|----------|----------|-----|
| `SharedPreferences` | `DataStore<Preferences>` | SharedPrefs can block Main thread |
| Read DataStore with `.first()` in composition | Collect as `Flow` via ViewModel | Blocking coroutine on UI thread |
| Store auth token in plain DataStore | `EncryptedSharedPreferences` | Readable in ADB backup |
| Store complex objects as JSON string | Proto DataStore or Room | Fragile, not type-safe |
| One DataStore per feature | Single DataStore per app | Multiple instances = file conflicts |
| Missing `.catch { emit(emptyPreferences()) }` | Always add error handler | Crashes on corrupted file |
| Key defined as plain string | `booleanPreferencesKey("key")` typed API | Type mismatch crashes at runtime |
