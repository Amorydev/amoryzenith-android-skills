---
name: code-review-checklist
description: Android code review standards covering correctness, architecture, Compose, performance, security, and testing. Use when reviewing or self-reviewing any Kotlin/Compose code before submitting.
---

# Code Review Checklist — Android

> **Philosophy:** Review for correctness first, then architecture, then performance. A working solution with bad naming is better than an elegant solution that crashes.

---

## Review Comment Severity Convention

| Marker | Severity | Meaning |
|--------|----------|---------|
| 🔴 **BLOCKING** | Must fix before merge | Crash, data loss, security hole, wrong behavior |
| 🟡 **SUGGESTION** | Should fix | Architecture violation, performance issue, maintainability |
| 🟢 **NIT** | Optional | Style preference, minor naming, formatting |
| ❓ **QUESTION** | Needs clarification | Intent unclear — may be a bug or may be intentional |

```
🔴 BLOCKING: This force-unwrap will crash if user is null on first launch.
🟡 SUGGESTION: Consider ImmutableList here to prevent unnecessary recompositions.
🟢 NIT: Prefer val over var — this is never reassigned.
❓ QUESTION: What happens if the API returns an empty list here? Is that a valid state?
```

---

## ✅ Correctness

- [ ] Code does exactly what the requirement specifies
- [ ] All edge cases handled: `null`, empty list, empty string, 0, negative values
- [ ] Error states handled: network failure, API error, IO exception
- [ ] No obvious off-by-one errors in loops or indices
- [ ] No race conditions in async code
- [ ] `when` / `if` expressions cover all branches (sealed classes are exhaustive)
- [ ] No force-unwrap `!!` — all nulls handled via `?.let`, `?: return`, or explicit check

---

## ✅ Architecture — MVVM / Clean

- [ ] **Layer boundaries respected:** Screen → ViewModel → UseCase → Repository → DataSource
- [ ] Screen does NOT call Repository or API directly
- [ ] ViewModel does NOT hold `Activity`, `Fragment`, `View`, `Context`, or `binding` references
- [ ] ViewModel uses `viewModelScope` (not `GlobalScope` or unscoped coroutines)
- [ ] Business logic is in ViewModel / UseCase, NOT in Composable functions
- [ ] `StateFlow` / `SharedFlow` used for state — NOT `LiveData` for new code
- [ ] `collectAsStateWithLifecycle()` used — NOT `collectAsState()`
- [ ] One-shot events (navigation, snackbar) use `SharedFlow` / `emitEffect()` — NOT `StateFlow`
- [ ] `UiState` is `@Immutable` data class with `ImmutableList` fields
- [ ] New feature module does NOT import another feature module directly

---

## ✅ Compose UI

- [ ] Every `@Composable` accepts `modifier: Modifier = Modifier` as parameter
- [ ] Composable content is **stateless** — state hoisted to ViewModel or caller
- [ ] No business logic inside `@Composable` body
- [ ] `LazyColumn` / `LazyRow` items have `key = { it.id }` and `contentType`
- [ ] No hardcoded colors — `MaterialTheme.colorScheme.*` used
- [ ] No hardcoded text strings in composables — `stringResource(R.string.xxx)` used
- [ ] All sizes use `sizeDp()` / `sizeSp()` — not hardcoded `dp` / `sp`
- [ ] Animations use `graphicsLayer {}` for transform/alpha — not layout params
- [ ] No heavy computation in composable body — use `remember(key) {}` or ViewModel
- [ ] Screens with TextFields have `imePadding()` on root container
- [ ] Bottom sheets include `navigationBarsPadding()` in content

---

## ✅ Side Effects & Lifecycle

- [ ] `LaunchedEffect` has correct key — not `Unit` if it should re-trigger
- [ ] `DisposableEffect` has `onDispose {}` block that cleans up all resources
- [ ] Listeners, callbacks, BroadcastReceivers registered in `DisposableEffect` are unregistered in `onDispose`
- [ ] `snapshotFlow` / `rememberCoroutineScope` used correctly — no coroutine launched in composable body without scope
- [ ] `derivedStateOf` used for computed values from frequently-changing state (e.g., scroll position)

---

## ✅ Performance

- [ ] No unnecessary recompositions — check with Layout Inspector "Show Recomposition Counts"
- [ ] `UiState` fields are stable types (`@Immutable`, `ImmutableList`, primitives, `String`)
- [ ] No object allocation inside composable lambda (e.g., `listOf()`, `mapOf()` called every frame)
- [ ] Inline lambdas `{ viewModel.doX() }` replaced with method references or `remember`'d lambdas
- [ ] `LazyColumn` items extracted to named composable functions (smaller recompose scope)
- [ ] Network / disk I/O on `Dispatchers.IO` — never on `Main`
- [ ] `_state.update { it.copy(...) }` used — NOT `_state.value = _state.value.copy(...)` (race condition)
- [ ] No `Thread.sleep()` — use `delay()` in coroutines

---

## ✅ Memory & Leaks

- [ ] ViewModel holds NO reference to UI (Activity, Fragment, View, ViewBinding)
- [ ] `GlobalScope` is NOT used — use `viewModelScope` or injected `@ApplicationScope`
- [ ] Static fields do NOT hold `Context` or UI references
- [ ] `WeakReference` used where a long-lived object needs to reference a short-lived one
- [ ] Bitmap loaded via Coil — NOT manual `BitmapFactory.decodeFile()`
- [ ] LeakCanary shows 0 leaks (confirmed before merge on debug build)

---

## ✅ Kotlin Code Quality

- [ ] `val` used instead of `var` wherever possible
- [ ] No magic numbers — named `const val` used
- [ ] No deeply nested `if`/`when` — guard clauses + early return used
- [ ] Functions are < 30 lines; classes are < 300 lines
- [ ] No copy-pasted code — extracted to shared function if used 2+ times
- [ ] `sealed interface` / `sealed class` used for state and events (not plain enums for complex cases)
- [ ] Extension functions placed close to usage — not dumped in a catch-all `utils.kt`
- [ ] Exposed types are read-only: `List<T>` not `MutableList<T>`, `StateFlow<T>` not `MutableStateFlow<T>`
- [ ] `data class` used for value holders (auto-generates `equals`, `hashCode`, `copy`)
- [ ] `value class` / `inline class` considered for single-field wrappers (IDs, tokens)
- [ ] No unused imports, no unused variables, no unused parameters

---

## ✅ Naming

- [ ] Variables: descriptive (`userCount`, not `n` or `temp`)
- [ ] Functions: verb + noun (`getUserById`, not `user` or `getData`)
- [ ] Booleans: `is`, `has`, `should`, `can` prefix (`isLoading`, `hasError`, `canSubmit`)
- [ ] Constants: `SCREAMING_SNAKE_CASE` (`MAX_RETRY_COUNT`)
- [ ] Composables: `PascalCase` noun (`UserCard`, `FeedScreen`)
- [ ] No abbreviations unless universally understood (`id`, `url`, `http` are OK; `usrCnt` is not)

---

## ✅ Security

- [ ] Hardcoded secrets / credentials: **NONE** — use `BuildConfig`, `local.properties`, or Keystore
- [ ] Auth token stored in `EncryptedSharedPreferences` — NOT plain `DataStore` or `SharedPreferences`
- [ ] User input validated and sanitized before use in queries / display
- [ ] No SQL injection via string concatenation — use parameterized queries (Room handles this)
- [ ] `BuildConfig.DEBUG` guard around debug-only logging (`HttpLoggingInterceptor.Level.NONE` in release)
- [ ] Deep links validate expected host/path before processing
- [ ] Sensitive data NOT logged (`Log.d`, `Timber.d`) in production builds

---

## ✅ Testing

- [ ] New business logic has unit tests (ViewModel, UseCase, Mapper)
- [ ] Bug fixes have a regression test that would have caught the bug
- [ ] Tests follow `AAA` pattern: `// Arrange`, `// Act`, `// Assert`
- [ ] Test names describe behavior: `when X, then Y` — not `testLoadData`
- [ ] `StateFlow` / `SharedFlow` tested with Turbine
- [ ] Mocks only at boundaries (Repository, API) — not for data classes
- [ ] Both happy path AND error path tested
- [ ] Compose UI tests use stateless Composable (not full ViewModel)

---

## ✅ Navigation

- [ ] New routes defined as `@Serializable` data class/object — not inline string literals
- [ ] `NavController` NOT passed into sub-composables — lambda callbacks used
- [ ] Bottom tab navigation has `launchSingleTop = true` + `restoreState = true`
- [ ] Deep link intent-filter registered in `AndroidManifest.xml`

---

## ✅ Local Data (Room / DataStore)

- [ ] Room queries use `suspend fun` or `Flow<T>` — never blocking Main thread
- [ ] Entity class ≠ Domain model — mapper exists
- [ ] `@Transaction` on multi-step DB writes (replaceAll = deleteAll + insertAll)
- [ ] DataStore reads via `Flow` — NOT synchronous `.first()` in composition
- [ ] `fallbackToDestructiveMigration()` NOT used in release build — explicit `Migration` objects

---

## ✅ Networking

- [ ] API calls use `suspend fun` — NOT callback-based on Main thread
- [ ] Error handling uses `safeApiCall` pattern (catches `IOException`, `HttpException`)
- [ ] DTO is mapped to Domain model before reaching ViewModel/UI
- [ ] Base URL from `BuildConfig.API_BASE_URL` — never hardcoded
- [ ] `HttpLoggingInterceptor.Level.NONE` in release build
- [ ] Timeouts configured (connect, read, write)
