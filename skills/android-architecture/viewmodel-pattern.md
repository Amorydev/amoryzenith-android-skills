# BaseViewModelWithViewEffect Pattern

## Bốn thành phần

```
ViewEvent (VE)       → Input: User actions, system events
ViewState (VS)       → Output: UI state cho Compose observe
ViewModelState (VMS) → Internal: State nội bộ ViewModel
ViewEffect (VEF)     → One-shot: Snackbar, navigation, dialog
```

## Luồng dữ liệu

```
User Action → ViewEvent → onTriggerEvent(event)
                              ↓
              viewModelState.update { it.copy(...) }    ← State liên tục
                              ↓
              toUiState() → uiState: StateFlow<VS>      ← Compose collect
              
              emitEffect(effect)                        ← One-shot events
                              ↓
              effect: SharedFlow<VEF>                    ← LaunchedEffect collect
```

## ✅ Template ViewModel CHUẨN

```kotlin
@HiltViewModel
class FeatureViewModel @Inject constructor(
    private val featureUseCase: FeatureUseCase,
    @IoDispatcher private val ioDispatcher: CoroutineDispatcher,
) : BaseViewModelWithViewEffect<
    FeatureViewModel.Event,
    FeatureViewModel.UiState,
    FeatureViewModel.State,
    FeatureViewModel.Effect
>(initState = State()) {

    // ── Events (Input) ──────────────────────────
    sealed class Event : ViewEvent {
        data object LoadData : Event()
        data class OnItemClick(val id: String) : Event()
        data object OnRetry : Event()
    }

    // ── UI State (Output cho Compose) ───────────
    data class UiState(
        val items: List<Item> = emptyList(),
        val isLoading: Boolean = true,
        val error: String? = null,
    ) : ViewState()

    // ── Internal State ──────────────────────────
    data class State(
        val items: List<Item> = emptyList(),
        val isLoading: Boolean = true,
        val error: String? = null,
        val currentPage: Int = 0,
    ) : ViewModelState() {
        override fun toUiState(): ViewState = UiState(
            items = items,
            isLoading = isLoading,
            error = error,
        )
    }

    // ── Effects (One-shot) ──────────────────────
    sealed class Effect : ViewEffect {
        data class ShowSnackbar(val message: String) : Effect()
        data class NavigateTo(val route: String) : Effect()
    }

    // ── Event Router ────────────────────────────
    override fun onTriggerEvent(event: Event) {
        when (event) {
            is Event.LoadData -> handleLoadData()
            is Event.OnItemClick -> handleItemClick(event.id)
            is Event.OnRetry -> handleLoadData()
        }
    }

    // ── Private Handlers ───────────────────────
    private fun handleLoadData() {
        viewModelScope.launch(ioDispatcher) {
            viewModelState.update { it.copy(isLoading = true, error = null) }
            featureUseCase().reduce(
                onSuccess = { _, data ->
                    viewModelState.update { it.copy(items = data, isLoading = false) }
                },
                onError = { message, _ ->
                    viewModelState.update { it.copy(error = message, isLoading = false) }
                    emitEffect(Effect.ShowSnackbar(message))
                },
                onDone = { }
            )
        }
    }

    private fun handleItemClick(id: String) {
        emitEffect(Effect.NavigateTo("detail/$id"))
    }
}
```

## Result.reduce() — Error handling chuẩn

```kotlin
result.reduce(
    onInit = { initData -> /* optional */ },
    onSuccess = { isCached, data ->
        viewModelState.update { it.copy(items = data, isLoading = false) }
    },
    onError = { message, error ->
        viewModelState.update { it.copy(error = message, isLoading = false) }
        emitEffect(Effect.ShowSnackbar(message))
    },
    onDone = {
        viewModelState.update { it.copy(isLoading = false) }
    }
)
```
