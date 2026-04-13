# Component Patterns

> **When to read:** Any task involving `Screen`, `Component`, `Composable`, `callback`, `state`, `Preview`, `modifier`, `slot`.

---

## Screen Pattern — Standard Template

```kotlin
// ── Stateful Screen (connects to ViewModel) ──
@Composable
fun FeatureScreen(
    navController: NavController,
    viewModel: FeatureViewModel = hiltViewModel(),
) {
    val uiState by viewModel.uiState.collectAsStateWithLifecycle()

    // One-shot effects
    EffectHandler(viewModel = viewModel)

    // State rendering
    FeatureContent(
        uiState = uiState,
        onAction = viewModel::onTriggerEvent,
    )
}

// ── Effect handler (extracted) ──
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

// ── Stateless Content (previewable, testable) ──
@Composable
private fun FeatureContent(
    uiState: UiState,
    onAction: (Event) -> Unit,
    modifier: Modifier = Modifier,
) {
    when {
        uiState.isLoading -> LoadingScreen()
        uiState.error != null -> ErrorScreen(
            message = uiState.error,
            onRetry = { onAction(Event.OnRetry) },
        )
        else -> {
            // Actual content here
        }
    }
}

// ── Preview at bottom ──
@Preview(showBackground = true)
@Composable
private fun FeatureContentPreview() {
    AppTheme {
        FeatureContent(
            uiState = UiState(items = previewItems),
            onAction = {},
        )
    }
}
```

### Screen structure rules

| Rule | Detail |
|------|--------|
| Stateful Screen | Connects ViewModel, collects state, handles effects |
| Stateless Content | Receives `uiState` + `onAction`, no ViewModel reference |
| Effect handler | Extracted `@Composable` — reusable across screens |
| Preview | Always at bottom, uses stateless Content composable |
| `modifier` param | Always `Modifier = Modifier` as parameter |

---

## Component Design Rules

### Mandatory parameter order

```kotlin
@Composable
fun UserCard(
    // 1. Required data (non-optional)
    user: User,
    // 2. Actions/callbacks
    onAction: (UserCardAction) -> Unit,
    // 3. Modifier (always with default)
    modifier: Modifier = Modifier,
    // 4. Optional customization (with defaults)
    showAvatar: Boolean = true,
    avatarSize: Dp = 48.dp,
) { ... }
```

### Stateless by default

```kotlin
// ❌ WRONG: Component owns state
@Composable
fun SearchBar() {
    var query by remember { mutableStateOf("") }  // state owned inside
    TextField(value = query, onValueChange = { query = it })
}

// ✅ CORRECT: State hoisted to caller
@Composable
fun SearchBar(
    query: String,
    onQueryChange: (String) -> Unit,
    modifier: Modifier = Modifier,
) {
    TextField(
        value = query,
        onValueChange = onQueryChange,
        modifier = modifier,
    )
}
```

### Slot-based composition

```kotlin
// ❌ WRONG: Rigid, not reusable
@Composable
fun AppBar(title: String, icon: ImageVector) { ... }

// ✅ CORRECT: Slot-based, flexible
@Composable
fun AppBar(
    modifier: Modifier = Modifier,
    title: @Composable () -> Unit,
    navigationIcon: @Composable () -> Unit = {},
    actions: @Composable RowScope.() -> Unit = {},
) {
    TopAppBar(
        title = title,
        navigationIcon = navigationIcon,
        actions = actions,
        modifier = modifier,
    )
}
```

---

## 🎯 Sealed Class Callbacks (MANDATORY when ≥ 3 callbacks)

> **Rule:** When a composable has ≥ 3 callback lambdas of the same purpose, group them into a sealed class/interface.

### When to use

| Callback count | Pattern | Example |
|---------------|---------|---------|
| 1 | Single lambda | `onClick: () -> Unit` |
| 2 | Separate lambdas | `onClick: () -> Unit, onLongClick: () -> Unit` |
| **≥ 3** | **Sealed class** | `onAction: (ProfileAction) -> Unit` |

### Implementation

```kotlin
// ── Define sealed interface ──
sealed interface ProfileDetailAction {
    data object EditAvatar : ProfileDetailAction
    data class Follow(val status: FollowStatus) : ProfileDetailAction
    data class Navigate(val route: String) : ProfileDetailAction
    data object Share : ProfileDetailAction
}

// ── Component receives single callback ──
@Composable
fun ProfileDetail(
    profile: Profile,
    onAction: (ProfileDetailAction) -> Unit,
    modifier: Modifier = Modifier,
) {
    Column(modifier = modifier) {
        Avatar(onClick = { onAction(ProfileDetailAction.EditAvatar) })
        FollowButton(onClick = { onAction(ProfileDetailAction.Follow(profile.followStatus)) })
        ShareButton(onClick = { onAction(ProfileDetailAction.Share) })
    }
}

// ── Parent handles with when ──
ProfileDetail(
    profile = uiState.profile,
    onAction = { action ->
        when (action) {
            ProfileDetailAction.EditAvatar -> viewModel.onTriggerEvent(Event.EditAvatar)
            is ProfileDetailAction.Follow -> viewModel.onTriggerEvent(Event.Follow(action.status))
            is ProfileDetailAction.Navigate -> navController.navigate(action.route)
            ProfileDetailAction.Share -> viewModel.onTriggerEvent(Event.Share)
        }
    }
)
```

### Rules

| Rule | Detail |
|------|--------|
| **Sealed interface** over sealed class | No constructor overhead, allows multiple inheritance |
| **`data object`** | For actions without data |
| **`data class`** | For actions with data |
| **Naming** | `{Component}Action` — e.g., `ProfileDetailAction`, `ChatItemAction` |
| **Exhaustive `when`** | No `else` branch — compiler checks completeness |

---

## State Management Quick Reference

| Type | Use when | API | Survives config change? |
|------|----------|-----|------------------------|
| `remember {}` | Pure UI state (toggle, text field) | `mutableStateOf()`, `mutableStateListOf()` | ❌ |
| `rememberSaveable {}` | UI state that must survive rotation | `mutableStateOf()` + `Saver` if custom | ✅ |
| `ViewModel StateFlow` | Business state | `collectAsStateWithLifecycle()` | ✅ |
| `derivedStateOf {}` | Computed from other states | `remember { derivedStateOf { } }` | Depends on source |
| `CompositionLocal` | App-wide shared values | `LocalAppSnackBar.current` | N/A |
| `mutableStateMapOf()` | Local key-value tracking | `remember { mutableStateMapOf<K, V>() }` | ❌ |

### State hoisting — how high?

```
State should live at the LOWEST common ancestor that needs it.

Screen (FeatureScreen)
├── HeaderSection ← needs userName
├── ContentList ← needs items
│   └── ItemCard ← needs item + onClick
└── BottomBar ← needs selectedTab

userName → hoist to Screen level (used by Header only, but comes from ViewModel)
items → hoist to Screen level (from ViewModel)
selectedTab → hoist to Screen level (BottomBar + ContentList may both need it)
expandedItemId → hoist to ContentList if only used there
```

---

## Preview Best Practices

```kotlin
// ✅ Always preview stateless content composable
@Preview(showBackground = true, name = "Default")
@Preview(showBackground = true, uiMode = UI_MODE_NIGHT_YES, name = "Dark")
@Composable
private fun UserCardPreview() {
    AppTheme {
        UserCard(
            user = previewUser,
            onAction = {},
        )
    }
}

// ✅ Use PreviewParameterProvider for multiple states
class UserPreviewProvider : PreviewParameterProvider<User> {
    override val values = sequenceOf(
        User(name = "John", isOnline = true),
        User(name = "Jane", isOnline = false),
        User(name = "A very long name that might overflow the UI", isOnline = true),
    )
}

@Preview(showBackground = true)
@Composable
private fun UserCardVariants(
    @PreviewParameter(UserPreviewProvider::class) user: User,
) {
    AppTheme {
        UserCard(user = user, onAction = {})
    }
}
```

---

## Anti-Patterns

| ❌ Common AI Mistake | ✅ Correct | Why |
|----------------------|-----------|-----|
| ViewModel reference in Content composable | Pass `uiState` + `onAction` lambdas | Not previewable, not testable |
| `uiState.error!!` in when branch | Safe check: `uiState.error != null` then pass | `!!` crashes on null |
| Scaffold inside Content composable | Scaffold in Screen, Content gets `modifier` with padding | Nested scaffolds conflict |
| Missing `modifier` parameter | Always accept `modifier: Modifier = Modifier` | Breaks composability |
| Multiple separate onClick lambdas (5+) | Sealed interface Action | Unscalable, hard to maintain |
| Preview with ViewModel | Preview stateless Content with fake data | ViewModel can't run in Preview |
| State hoisted too high | Hoist to lowest common ancestor | Over-hoisting = unnecessary recomposition |
| Hardcoded strings in composable | `stringResource(R.string.xxx)` | i18n + consistency |
