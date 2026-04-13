# Clean Code Rules (MANDATORY)

## Naming Conventions

### Golden Principles

| Principle | Meaning | Example |
|-----------|---------|---------|
| **S — Short** | Name should be quick to type and remember | `postCount` not `totalNumberOfPublishedPosts` |
| **I — Intuitive** | Name should read naturally, close to common speech | `shouldDisplay` not `isDisplayable` |
| **D — Descriptive** | Name must clearly convey meaning/purpose | `userList` not `data`, `a`, `temp` |

### Kotlin Naming Convention

| Type | Convention | Example |
|------|-----------|---------|
| **Package** | lowercase, by feature | `com.app.home.viewmodel` |
| **Class/Interface** | PascalCase, noun | `HomeViewModel`, `UserRepository` |
| **Object** | PascalCase | `NetworkModule`, `AppConstants` |
| **Function** | camelCase, verb-first | `loadData()`, `observeNetwork()` |
| **Variable** | camelCase, descriptive noun | `userList`, `currentPage` |
| **Constants** | SCREAMING_SNAKE_CASE | `MAX_RETRY_COUNT`, `HOME_ROUTE` |
| **Type parameter** | Single uppercase or descriptive PascalCase | `T`, `K`, `V`, or `ItemType` |
| **Enum values** | SCREAMING_SNAKE_CASE or UpperCamelCase | `LOADING`, `Success` |

### Function Naming — A/HC/LC Pattern

> **Pattern:** `prefix? + action (A) + high context (HC) + low context? (LC)`

| Name | Prefix | Action (A) | High Context (HC) | Low Context (LC) |
|------|--------|------------|-------------------|-----------------|
| `getUser` | — | `get` | `User` | — |
| `getUserMessages` | — | `get` | `User` | `Messages` |
| `handleItemClick` | — | `handle` | `Item` | `Click` |
| `shouldDisplayMessage` | `should` | `Display` | `Message` | — |

> **Context order matters:** `shouldUpdateComponent` = YOU update it. `shouldComponentUpdate` = IT updates itself.

### Action Verbs (Function Prefixes)

| Verb | Meaning | Kotlin Example |
|------|---------|---------------|
| `get` | Access data (sync or async) | `fun getUser(id: String): User` |
| `set` | Assign a value | `fun setTheme(mode: ThemeMode)` |
| `fetch` | Request data from remote source | `suspend fun fetchPosts(): List<Post>` |
| `load` | Load data (may combine cache + network) | `suspend fun loadProfile()` |
| `create` | Create new data/entity | `fun createOrder(request: OrderRequest): Order` |
| `delete` | Permanently erase from existence | `suspend fun deletePost(id: String)` |
| `remove` | Remove from a collection (not delete) | `fun removeFilter(name: String, list: List<String>)` |
| `add` | Add to a collection | `fun addItem(item: CartItem)` |
| `update` | Modify existing data | `fun updateProfile(profile: Profile)` |
| `reset` | Return to initial value/state | `fun resetFilters()` |
| `handle` | Handle a callback/event | `fun handleItemClick(item: Item)` |
| `compose` | Build new data from existing | `fun composeFullName(first: String, last: String): String` |
| `observe` | Reactively watch for changes | `fun observeNetworkState(): Flow<NetworkState>` |
| `map/to` | Transform to another type | `fun User.toUiModel(): UserUiModel` |
| `validate` | Check rules/constraints | `fun validateEmail(email: String): Boolean` |

> **`remove` vs `delete`:** `remove` = take out of collection (pairs with `add`). `delete` = erase existence (pairs with `create`).

### Boolean Prefixes

| Prefix | Usage | Example |
|--------|-------|---------|
| `is` | Characteristic or state | `isLoading`, `isBlue`, `isEnabled` |
| `has` | Possession or existence | `hasProducts`, `hasError`, `hasPermission` |
| `should` | Conditional for future action | `shouldUpdate`, `shouldDisplay`, `shouldRetry` |
| `can` | Ability/capability | `canEdit`, `canDelete`, `canSubmit` |

```kotlin
// ❌ BAD: Unclear boolean naming
val productsExist = productCount > 0     // Grammar unclear
val displayable = items.isNotEmpty()      // Not intuitive

// ✅ GOOD: Clear boolean prefixes
val hasProducts = productCount > 0        // "has" = existence
val shouldDisplay = items.isNotEmpty()    // "should" = conditional
```

### Boundary Prefixes

| Prefix | Usage | Example |
|--------|-------|---------|
| `min/max` | Limits/boundaries | `minLength`, `maxRetryCount` |
| `prev/next` | State transitions | `prevPage`, `nextPage` |
| `total/count` | Aggregations | `totalItems`, `messageCount` |
| `current` | Active/selected item | `currentUser`, `currentPage` |

### Anti-Patterns in Naming

| ❌ NEVER | ✅ ALWAYS | Why |
|----------|----------|-----|
| Abbreviations: `onItmClk`, `usrNm` | Full words: `onItemClick`, `userName` | Readability > keystroke savings |
| Single letter: `a`, `x`, `d` | Descriptive: `count`, `position`, `data` | Names must convey meaning |
| Context duplication in class | Remove redundant context | `User.updateProfile()` not `User.updateUserProfile()` |
| Negative booleans: `isNotLoading` | Positive: `isReady` or `isLoading` (negate at usage) | Double negatives confuse |
| Singular for collections | Plural for collections | `friends` not `friend` for `List<Friend>` |
| Generic: `data`, `info`, `item`, `temp` | Specific: `userProfile`, `messageInfo` | What data? What info? |
| Type in name: `userList`, `nameString` | Without type: `users`, `name` | Kotlin has strong typing |
| Hungarian notation: `strName`, `bIsValid` | Plain: `name`, `isValid` | Outdated in modern Kotlin |

### Android-Specific Naming

| Type | Convention | Example |
|------|-----------|---------|
| **Screen** | `{Feature}Screen` | `HomeScreen`, `LoginScreen` |
| **Component** | `{Name}Component` | `ChatBubbleComponent`, `UserAvatarComponent` |
| **ViewModel** | `{Feature}ViewModel` | `HomeViewModel`, `ChatViewModel` |
| **Event (sealed)** | Action/intent naming | `OnItemClick`, `LoadMore`, `Retry` |
| **Effect (sealed)** | Action-first | `ShowSnackbar`, `NavigateTo`, `OpenDialog` |
| **UiState** | `{Feature}UiState` | `HomeUiState`, `LoginUiState` |
| **Navigation route** | `{Feature}Route` | `HomeRoute`, `ProfileRoute` |
| **DI module** | `{Feature}Module` | `HomeModule`, `NetworkModule` |
| **Extension file** | `{Type}Extension.kt` | `StringExtension.kt`, `ModifierExtension.kt` |
| **Callback param** | `on{Action}` | `onItemClick: (Item) -> Unit` |

---

## Code Quality

| ❌ NEVER | ✅ ALWAYS |
|----------|----------|
| Magic numbers/strings | Constants, enum, or sealed class |
| `!!` force unwrap | `?.let {}`, `?: return`, `requireNotNull("reason")` |
| God class > 500 lines | Split into handlers, delegates, or use cases |
| `viewModelState.value = ...copy()` | `viewModelState.update { it.copy(...) }` (thread-safe) |
| Unused imports/variables | IDE warnings = 0 |
| `println()` / `Log.d()` in production | Use project logger or `Timber` |
| Copy-paste code | Extract function or extension |
| Expose mutable collections | Return `List<T>` (immutable interface) or `ImmutableList` |
| Nested callbacks > 2 levels | `suspend` + structured concurrency |
| Comments explaining "what" | Self-documenting code + comments explaining "why" |
| Functions > 30 lines | Extract sub-functions with clear names |
| Parameters > 3 | Use data class wrapper |
| Deep nesting > 3 levels | Early return, guard clauses, `when` expression |

---

## Function Rules

### Single Responsibility

```kotlin
// ❌ WRONG: Too many responsibilities
fun loadAndProcessAndDisplay() { /* 100+ lines */ }

// ✅ CORRECT: Each function does ONE thing
private suspend fun fetchItems(): List<Item> { ... }
private fun processItems(raw: List<Item>): List<ProcessedItem> { ... }
private fun updateState(items: List<ProcessedItem>) {
    viewModelState.update { it.copy(items = items, isLoading = false) }
}
```

### Parameter Count

```kotlin
// ❌ WRONG: Too many parameters
fun createUser(name: String, email: String, age: Int, address: String) { ... }

// ✅ CORRECT: Data class wrapper
data class CreateUserRequest(val name: String, val email: String, val age: Int)
fun createUser(request: CreateUserRequest) { ... }
```

### Guard Clauses (Early Return)

```kotlin
// ❌ WRONG: Deep nesting
fun processOrder(order: Order?) {
    if (order != null) {
        if (order.isValid) {
            if (order.items.isNotEmpty()) {
                // actual logic buried 3 levels deep
            }
        }
    }
}

// ✅ CORRECT: Early return, flat logic
fun processOrder(order: Order?) {
    order ?: return
    if (!order.isValid) return
    if (order.items.isEmpty()) return
    // actual logic at top level
}
```

### Avoid Context Duplication

```kotlin
// ❌ WRONG: Class name repeated in method
class User {
    fun getUserProfile() { ... }  // "User" duplicated
    fun updateUserSettings() { ... }
}

// ✅ CORRECT: Context already provided by class
class User {
    fun getProfile() { ... }
    fun updateSettings() { ... }
}
```

### Reflect Expected Result

```kotlin
// ❌ WRONG: Name doesn't match usage
val isEnabled = itemCount > 3
Button(enabled = isEnabled)  // OK but...

// ✅ BETTER: Name reflects actual usage
val isDisabled = itemCount <= 3
Button(enabled = !isDisabled)  // Clearer intent
// Or even better:
val hasEnoughItems = itemCount > 3
Button(enabled = hasEnoughItems)
```

---

## Extension Functions — Placement

| Extension Type | Location | Example |
|---------------|----------|---------|
| **Shared (Modifier, String, Int, etc.)** | `common/base/extension/` | `debounceClickable()`, `shimmerEffect()` |
| **Theme/Sizing** | `common/theme/extension/` | `Int.toDp()`, `Int.toSp()` |
| **Feature-specific** | `feature/{name}/extension/` | `formatStreamInfo()` |
| **Test-only** | `test/.../` | `createFakeUser()` |

---

## Class Member Ordering

> Follow Kotlin official conventions. AI MUST output members in this order.

```kotlin
class HomeViewModel @Inject constructor(
    private val repository: HomeRepository,
    private val ioDispatcher: CoroutineDispatcher,
) : BaseViewModelWithViewEffect<
    HomeViewModel.Event,
    HomeViewModel.UiState,
    HomeViewModel.State,
    HomeViewModel.Effect
>(initState = State()) {

    // 1. Companion object (constants, factory methods)
    companion object {
        private const val PAGE_SIZE = 20
    }

    // 2. Properties — public first, then private
    val uiState: StateFlow<HomeUiState> = viewModelState.map { it.toUiState() }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), HomeUiState())

    private var currentPage = 0

    // 3. Init block
    init {
        onTriggerEvent(Event.LoadInitial)
    }

    // 4. Override / public functions
    override fun onTriggerEvent(event: Event) {
        when (event) {
            is Event.LoadInitial -> loadData()
            is Event.LoadMore -> loadMore()
        }
    }

    // 5. Private functions — in call order (top-down readability)
    private fun loadData() { ... }
    private fun loadMore() { ... }
    private fun updateState(items: List<Item>) { ... }
}
```

**Ordering summary:**

| # | What | Rule |
|---|------|------|
| 1 | `companion object` | Constants and factory methods at TOP |
| 2 | Properties | Public → Protected → Private. `val` before `var` |
| 3 | `init {}` | After properties, before functions |
| 4 | Public/override functions | API surface visible first |
| 5 | Private functions | In call order (reader reads top-down) |
| 6 | Inner classes | At the bottom |

**For Composables:**

```kotlin
// 1. Public composable (the API)
@Composable
fun HomeScreen(
    viewModel: HomeViewModel = hiltViewModel(),
) {
    val uiState by viewModel.uiState.collectAsStateWithLifecycle()
    HomeContent(
        uiState = uiState,
        onAction = viewModel::onTriggerEvent,
    )
}

// 2. Content composable (stateless, previewable)
@Composable
private fun HomeContent(
    uiState: HomeUiState,
    onAction: (Event) -> Unit,
    modifier: Modifier = Modifier,
) { ... }

// 3. Sub-components (extracted sections)
@Composable
private fun HeaderSection(...) { ... }

@Composable
private fun ItemCard(...) { ... }

// 4. Preview at the bottom
@Preview(showBackground = true)
@Composable
private fun HomeContentPreview() {
    HomeContent(uiState = HomeUiState(), onAction = {})
}
```

---

## KDoc & Comments

### When to write KDoc

| ✅ Write KDoc for | ❌ DO NOT write KDoc for |
|-------------------|------------------------|
| Public API (functions, classes used by other modules) | Private functions with clear names |
| Complex business logic that isn't obvious | Simple getters/setters |
| Extension functions in shared modules | Self-explanatory code |
| Parameters with non-obvious constraints | Restating what the code does |
| Non-trivial return values | Every single function |

### KDoc Format

```kotlin
/**
 * Fetches user profile from remote, falls back to cache if offline.
 *
 * @param userId Unique user identifier. Must not be blank.
 * @return [UserProfile] or throws [UserNotFoundException] if not found.
 * @throws NetworkException when both remote and cache fail.
 */
suspend fun getUserProfile(userId: String): UserProfile
```

### Inline Comments — WHY, not WHAT

```kotlin
// ❌ WRONG: Restating what code does
val maxRetry = 3 // set max retry to 3

// ✅ CORRECT: Explaining WHY
val maxRetry = 3 // Server rate-limits after 3 attempts, 4th triggers 429

// ❌ WRONG: Obvious comment
// Check if user is null
if (user == null) return

// ✅ CORRECT: No comment needed — code is self-documenting
user ?: return
```

### TODO Format

```kotlin
// TODO(username): Brief description — JIRA-123
// TODO(kris): Handle pagination when API supports it — FANG-456
```

---

## Android String Resources

> **Rule:** UI-visible text MUST use string resources. NEVER hardcode in Composables.

```kotlin
// ❌ WRONG: Hardcoded string
Text(text = "Loading...")
Button(onClick = {}) { Text("Submit") }
Toast.makeText(context, "Network error", Toast.LENGTH_SHORT)

// ✅ CORRECT: String resource
Text(text = stringResource(R.string.loading))
Button(onClick = {}) { Text(stringResource(R.string.submit)) }
Toast.makeText(context, context.getString(R.string.network_error), Toast.LENGTH_SHORT)
```

### When to use string resources

| ✅ MUST use `stringResource()` | ❌ OK to hardcode |
|-------------------------------|-------------------|
| Any text shown to user | Log messages |
| Error messages, toasts, snackbars | Debug/test code |
| Button labels, titles, hints | Content descriptions (debatable — prefer resources) |
| Placeholder text | String constants for API keys, routes |

### String naming convention (`strings.xml`)

```xml
<!-- Pattern: {screen}_{element}_{description} -->
<string name="home_title">Home</string>
<string name="home_btn_load_more">Load More</string>
<string name="login_error_invalid_email">Please enter a valid email</string>
<string name="common_btn_retry">Retry</string>
<string name="common_error_network">Network error. Please try again.</string>

<!-- With parameters -->
<string name="profile_greeting">Hello, %1$s!</string>
<string name="chat_member_count">%1$d members online</string>

<!-- Plurals -->
<plurals name="item_count">
    <item quantity="one">%1$d item</item>
    <item quantity="other">%1$d items</item>
</plurals>
```

---

## Code Review Quick Check

```
Before committing, verify:

Naming:
- [ ] Names follow S-I-D (Short, Intuitive, Descriptive)
- [ ] Functions use A/HC/LC pattern
- [ ] Booleans use is/has/should/can prefix
- [ ] No abbreviations or single-letter variables
- [ ] No context duplication in class methods
- [ ] Collections use plural names

Structure:
- [ ] Class members ordered: companion → properties → init → public → private
- [ ] Composables ordered: Screen → Content → Sub-components → Preview
- [ ] Functions < 30 lines, Classes < 500 lines
- [ ] Parameters ≤ 3 (or use data class)
- [ ] Nesting ≤ 3 levels

Quality:
- [ ] No magic numbers or strings
- [ ] No !! operators
- [ ] No unused imports/variables
- [ ] Mutable state not exposed publicly
- [ ] UI text uses stringResource(), not hardcoded
- [ ] KDoc on public API, inline comments explain WHY
- [ ] TODO format: TODO(name): description — TICKET
```
