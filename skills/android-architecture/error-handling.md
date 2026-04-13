# Error Handling Patterns

> **When to read:** Any task involving `error`, `Result`, `reduce`, `snackbar`, `retry`, `CompositionLocal`, `catch`, `exception`.

---

## Architecture Overview

```
Data Layer → Result<T> → ViewModel → Result.reduce() → State/Effect → UI
```

| Layer | Responsibility | How |
|-------|---------------|-----|
| **Data** (Repository) | Wrap responses in `Result<T>` | Return `Result.Success`, `Result.Error` |
| **ViewModel** | Handle each Result case | `result.reduce { onSuccess, onError, onDone }` |
| **UI** | Render error state + collect effects | `uiState.error` for persistent, `Effect` for one-shot |

---

## Result.reduce() — Standard Pattern

### Pattern 1: Base class callback style (from BaseViewModelWithViewEffect)

```kotlin
// Defined in BaseViewModelWithViewEffect — available in ALL ViewModels
protected fun <T> Result<T>.reduce(
    onInit: ((Any?) -> Unit)? = null,
    onSuccess: (Boolean, T) -> Unit,
    onError: (String, Result.Error) -> Unit,
    onDone: () -> Unit
)

// Usage:
private fun handleLoadData() {
    viewModelScope.launch(ioDispatcher) {
        viewModelState.update { it.copy(isLoading = true, error = null) }

        useCase().reduce(
            onSuccess = { isCached, data ->
                viewModelState.update {
                    it.copy(items = data, isLoading = false, error = null)
                }
            },
            onError = { message, error ->
                viewModelState.update {
                    it.copy(error = message, isLoading = false)
                }
                emitEffect(Effect.ShowSnackbar(message))
            },
            onDone = {
                viewModelState.update { it.copy(isLoading = false) }
            }
        )
    }
}
```

### Pattern 2: ViewModel override — return ViewState directly

> Each ViewModel can override `reduce()` to return a `ViewState` directly, reducing boilerplate.

```kotlin
// Override in ViewModel — takes intent + successFun, returns ViewState
override fun <T> Result<T>.reduce(
    intent: HomeViewEvent?,
    successFun: (Boolean, T) -> HomeViewState
): HomeViewState {
    return when (this) {
        is Result.Init -> _viewState.value.copy(isLoading = true)
        is Result.Success -> successFun(this.isCached, this.successData)
        is Result.Error -> _viewState.value.copy(
            isLoading = false,
            isError = true,
        )
        is Result.Done -> _viewState.value.copy(
            isLoading = false,
        )
    }
}

// Usage — cleaner, returns state directly:
private fun handleLoadData(intent: Event.LoadData) {
    viewModelScope.launch(ioDispatcher) {
        val newState = useCase().reduce(intent) { isCached, data ->
            _viewState.value.copy(
                items = data,
                isLoading = false,
                isError = false,
            )
        }
        _viewState.value = newState
    }
}
```

### When to use which

| Pattern | Use when |
|---------|----------|
| **Callback style** (Pattern 1) | Need side effects per case (snackbar on error, log on init) |
| **Return style** (Pattern 2) | Simple state mapping, less boilerplate, no side effects needed |
```

---

## Error Types — UI Strategy

| Error Type | State or Effect? | UI Treatment |
|-----------|-----------------|--------------|
| **Page-level** (empty data, 404) | `uiState.error` (persistent state) | Full-screen error with retry button |
| **Inline** (form validation) | `uiState.fieldError` (persistent state) | Inline error text under field |
| **Transient** (network timeout) | `Effect.ShowSnackbar` (one-shot) | Snackbar with optional retry action |
| **Critical** (auth expired) | `Effect.ShowLoginDialog` (one-shot) | Dialog forcing re-authentication |
| **Silent** (analytics fail) | Log only, no UI | `Timber.e(...)` |

---

## UI Layer — Rendering Error States

### Screen-level state handling

```kotlin
@Composable
fun FeatureScreen(viewModel: FeatureViewModel = hiltViewModel()) {
    val uiState by viewModel.uiState.collectAsStateWithLifecycle()

    // One-shot effects (snackbar, navigation, dialog)
    EffectHandler(viewModel = viewModel)

    // Persistent state rendering
    when {
        uiState.isLoading -> LoadingScreen()
        uiState.error != null -> ErrorScreen(
            message = uiState.error,
            onRetry = { viewModel.onTriggerEvent(Event.OnRetry) },
        )
        else -> FeatureContent(
            uiState = uiState,
            onAction = viewModel::onTriggerEvent,
        )
    }
}
```

### Effect handler (extracted for reuse)

```kotlin
@Composable
private fun EffectHandler(viewModel: FeatureViewModel) {
    val onShowSnackBar = LocalAppSnackBar.current

    LaunchedEffect(Unit) {
        viewModel.effect.collect { effect ->
            when (effect) {
                is Effect.ShowSnackbar -> onShowSnackBar(
                    ShowAppSnackBarData(isShow = true, message = effect.message)
                )
                is Effect.NavigateTo -> { /* nav handling */ }
            }
        }
    }
}
```

### Error screen component (reusable)

```kotlin
@Composable
fun ErrorScreen(
    message: String?,
    onRetry: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Column(
        modifier = modifier.fillMaxSize(),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Icon(
            imageVector = Icons.Default.Warning,
            contentDescription = null,
            modifier = Modifier.size(64.dp),
            tint = MaterialTheme.colorScheme.error,
        )
        Spacer(modifier = Modifier.height(16.dp))
        Text(
            text = message ?: stringResource(R.string.common_error_unknown),
            style = MaterialTheme.typography.bodyLarge,
            textAlign = TextAlign.Center,
        )
        Spacer(modifier = Modifier.height(24.dp))
        Button(onClick = onRetry) {
            Text(stringResource(R.string.common_btn_retry))
        }
    }
}
```

---

## CompositionLocal — App-wide Error Channels

> Project provides pre-defined `CompositionLocal` for global error UI.

### Available channels (defined in `common/base`)

| CompositionLocal | Purpose | Data Type |
|-----------------|---------|-----------|
| `LocalAppSnackBar` | General app snackbar | `ShowAppSnackBarData` |
| `LocalLoginDialog` | Auth-required dialog | `ShowLoginDialogData` |
| `LocalPlayerErrorSnackBar` | Player-specific errors | `ShowPlayerErrorSnackBarData` |
| `LocalAppMessageDialog` | General message dialog | `ShowGeneralMessageDialogData` |

### Usage in Screen

```kotlin
@Composable
fun SomeScreen(viewModel: SomeViewModel = hiltViewModel()) {
    val onShowSnackBar = LocalAppSnackBar.current
    val onShowLoginDialog = LocalLoginDialog.current

    LaunchedEffect(Unit) {
        viewModel.effect.collect { effect ->
            when (effect) {
                is Effect.ShowError -> onShowSnackBar(
                    ShowAppSnackBarData(isShow = true, message = effect.message)
                )
                is Effect.RequireLogin -> onShowLoginDialog(
                    ShowLoginDialogData(isShow = true)
                )
            }
        }
    }
}
```

---

## Anti-Patterns

| ❌ NEVER | ✅ ALWAYS | Why |
|----------|----------|-----|
| Show raw exception message to user | Map to user-friendly string resource | UX + security (don't leak internals) |
| Ignore `onError` in `reduce()` | Handle every error case | Silent failures = invisible bugs |
| Show error with no retry option | Provide retry when recoverable | User should be able to recover |
| Catch `CancellationException` | Re-throw `CancellationException` | Breaks structured concurrency |
| Hardcode error strings | Use `stringResource(R.string.xxx)` | i18n + consistency |
| Log errors with `println()` | Use `Timber.e(...)` or project logger | Proper logging, filterable |
| Show snackbar for critical errors | Use dialog/full-screen for critical | Snackbar is dismissable, user may miss it |
| Show generic "Error occurred" | Include actionable context | "Network error. Check connection and retry." |
