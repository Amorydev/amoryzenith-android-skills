# TextField & Input Handling

> **When to read:** Any task involving `TextField`, `OutlinedTextField`, `BasicTextField`, `keyboard`, `KeyboardOptions`, `KeyboardActions`, `FocusRequester`, `ImeAction`, `imePadding`, `input`, `search`, `form`, `validation`, `focus`.

---

## Standard TextField Pattern

```kotlin
var text by remember { mutableStateOf("") }

OutlinedTextField(
    value = text,
    onValueChange = { text = it },
    label = { Text(stringResource(R.string.label_email)) },
    placeholder = { Text(stringResource(R.string.placeholder_email)) },
    leadingIcon = { Icon(Icons.Default.Email, contentDescription = null) },
    trailingIcon = {
        if (text.isNotEmpty()) {
            IconButton(onClick = { text = "" }) {
                Icon(Icons.Default.Clear, contentDescription = null)
            }
        }
    },
    isError = emailError != null,
    supportingText = emailError?.let { { Text(it) } },
    singleLine = true,
    keyboardOptions = KeyboardOptions(
        keyboardType = KeyboardType.Email,
        imeAction = ImeAction.Next,
    ),
    keyboardActions = KeyboardActions(
        onNext = { focusManager.moveFocus(FocusDirection.Down) }
    ),
    modifier = Modifier.fillMaxWidth(),
)
```

---

## KeyboardType — Which to Use?

| `KeyboardType` | Use for |
|---------------|---------|
| `Text` | General text (default) |
| `Email` | Email input — shows @ on keyboard |
| `Password` | Password — triggers secure entry |
| `Number` | Integer numbers |
| `Decimal` | Numbers with decimal point |
| `Phone` | Phone numbers |
| `Uri` | URLs |

## ImeAction — Bottom-right key behavior

| `ImeAction` | Shows | Use when |
|-------------|-------|----------|
| `Default` | System default | Single field |
| `Done` | ✓ Done | Last field in form |
| `Next` | → Next | Field before another field |
| `Search` | 🔍 Search | Search input |
| `Send` | Send | Chat message input |
| `Go` | Go | URL / action bar |

---

## Multi-field Form with Focus Management

```kotlin
@Composable
fun LoginForm(onSubmit: (email: String, password: String) -> Unit) {
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }

    val focusManager = LocalFocusManager.current
    val passwordFocus = remember { FocusRequester() }

    Column(verticalArrangement = Arrangement.spacedBy(12.sizeDp())) {
        // Email field
        OutlinedTextField(
            value = email,
            onValueChange = { email = it },
            label = { Text(stringResource(R.string.label_email)) },
            singleLine = true,
            keyboardOptions = KeyboardOptions(
                keyboardType = KeyboardType.Email,
                imeAction = ImeAction.Next,
            ),
            keyboardActions = KeyboardActions(
                onNext = { passwordFocus.requestFocus() }   // move to password
            ),
            modifier = Modifier.fillMaxWidth(),
        )

        // Password field
        OutlinedTextField(
            value = password,
            onValueChange = { password = it },
            label = { Text(stringResource(R.string.label_password)) },
            singleLine = true,
            visualTransformation = PasswordVisualTransformation(),
            keyboardOptions = KeyboardOptions(
                keyboardType = KeyboardType.Password,
                imeAction = ImeAction.Done,
            ),
            keyboardActions = KeyboardActions(
                onDone = {
                    focusManager.clearFocus()
                    onSubmit(email, password)
                }
            ),
            modifier = Modifier
                .fillMaxWidth()
                .focusRequester(passwordFocus),
        )

        Button(
            onClick = { focusManager.clearFocus(); onSubmit(email, password) },
            modifier = Modifier.fillMaxWidth(),
        ) {
            Text(stringResource(R.string.btn_login))
        }
    }
}
```

---

## Password Field with Show/Hide Toggle

```kotlin
var password by remember { mutableStateOf("") }
var passwordVisible by remember { mutableStateOf(false) }

OutlinedTextField(
    value = password,
    onValueChange = { password = it },
    label = { Text(stringResource(R.string.label_password)) },
    singleLine = true,
    visualTransformation = if (passwordVisible) {
        VisualTransformation.None
    } else {
        PasswordVisualTransformation()
    },
    trailingIcon = {
        IconButton(onClick = { passwordVisible = !passwordVisible }) {
            Icon(
                imageVector = if (passwordVisible) Icons.Default.Visibility
                              else Icons.Default.VisibilityOff,
                contentDescription = if (passwordVisible) "Hide password" else "Show password",
            )
        }
    },
    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
    modifier = Modifier.fillMaxWidth(),
)
```

---

## Search Field Pattern

```kotlin
@Composable
fun SearchBar(
    query: String,
    onQueryChange: (String) -> Unit,
    onSearch: (String) -> Unit,
    modifier: Modifier = Modifier,
) {
    val focusRequester = remember { FocusRequester() }
    val focusManager = LocalFocusManager.current

    OutlinedTextField(
        value = query,
        onValueChange = onQueryChange,
        placeholder = { Text(stringResource(R.string.search_placeholder)) },
        leadingIcon = { Icon(Icons.Default.Search, contentDescription = null) },
        trailingIcon = {
            AnimatedVisibility(visible = query.isNotEmpty()) {
                IconButton(onClick = { onQueryChange("") }) {
                    Icon(Icons.Default.Clear, contentDescription = null)
                }
            }
        },
        singleLine = true,
        keyboardOptions = KeyboardOptions(
            keyboardType = KeyboardType.Text,
            imeAction = ImeAction.Search,
        ),
        keyboardActions = KeyboardActions(
            onSearch = {
                focusManager.clearFocus()
                onSearch(query)
            }
        ),
        modifier = modifier
            .fillMaxWidth()
            .focusRequester(focusRequester),
    )

    // Auto-focus when composable enters
    LaunchedEffect(Unit) {
        focusRequester.requestFocus()
    }
}
```

### Debounced search (avoid API call on every keystroke)

```kotlin
var searchQuery by remember { mutableStateOf("") }

// Debounce in side effect
LaunchedEffect(searchQuery) {
    delay(300)
    if (searchQuery.isNotBlank()) {
        viewModel.onTriggerEvent(Event.Search(searchQuery))
    }
}

// Or via snapshotFlow in ViewModel / Screen
LaunchedEffect(Unit) {
    snapshotFlow { searchQuery }
        .debounce(300)
        .distinctUntilChanged()
        .filter { it.isNotBlank() }
        .collect { query -> viewModel.onTriggerEvent(Event.Search(query)) }
}
```

---

## IME Padding — Avoid Keyboard Overlap

```kotlin
// Screen-level: push content above keyboard
Scaffold(
    modifier = Modifier.imePadding(),
) { paddingValues ->
    Content(modifier = Modifier.padding(paddingValues))
}

// Or per-column
Column(
    modifier = Modifier
        .fillMaxSize()
        .imePadding()
        .verticalScroll(rememberScrollState()),
) {
    // TextFields here won't be hidden by keyboard
}

// BottomSheet with TextField — must use both
Column(
    modifier = Modifier
        .navigationBarsPadding()
        .imePadding(),
) { ... }
```

---

## FocusRequester — Programmatic Focus

```kotlin
val focusRequester = remember { FocusRequester() }
val focusManager = LocalFocusManager.current

// Request focus on appear
LaunchedEffect(Unit) {
    delay(100)   // slight delay ensures composable is laid out
    focusRequester.requestFocus()
}

// Move focus between fields
KeyboardActions(onNext = { focusManager.moveFocus(FocusDirection.Down) })

// Clear focus (dismiss keyboard)
Button(onClick = { focusManager.clearFocus() }) { Text("Submit") }

// Apply to TextField
TextField(
    modifier = Modifier.focusRequester(focusRequester),
    ...
)
```

---

## Input Validation Pattern

```kotlin
data class FormState(
    val email: String = "",
    val password: String = "",
    val emailError: String? = null,
    val passwordError: String? = null,
) {
    val isValid: Boolean get() = emailError == null && passwordError == null
        && email.isNotBlank() && password.isNotBlank()
}

fun validateEmail(email: String): String? = when {
    email.isBlank() -> "Email is required"
    !android.util.Patterns.EMAIL_ADDRESS.matcher(email).matches() -> "Invalid email format"
    else -> null
}

fun validatePassword(password: String): String? = when {
    password.isBlank() -> "Password is required"
    password.length < 8 -> "Password must be at least 8 characters"
    else -> null
}

// In composable — validate on change
OutlinedTextField(
    value = formState.email,
    onValueChange = { newEmail ->
        formState = formState.copy(
            email = newEmail,
            emailError = validateEmail(newEmail),
        )
    },
    isError = formState.emailError != null,
    supportingText = formState.emailError?.let { error ->
        { Text(error, color = MaterialTheme.colorScheme.error) }
    },
    ...
)
```

---

## BasicTextField — Custom Styled Input

```kotlin
// Use when OutlinedTextField styling doesn't match design
@Composable
fun CustomSearchField(
    value: String,
    onValueChange: (String) -> Unit,
    modifier: Modifier = Modifier,
) {
    BasicTextField(
        value = value,
        onValueChange = onValueChange,
        singleLine = true,
        keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
        textStyle = MaterialTheme.typography.bodyMedium.copy(
            color = MaterialTheme.colorScheme.onSurface,
        ),
        cursorBrush = SolidColor(MaterialTheme.colorScheme.primary),
        decorationBox = { innerTextField ->
            Row(
                modifier = modifier
                    .fillMaxWidth()
                    .background(MaterialTheme.colorScheme.surfaceVariant, CircleShape)
                    .padding(horizontal = 16.sizeDp(), vertical = 12.sizeDp()),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(Icons.Default.Search, contentDescription = null)
                Spacer(modifier = Modifier.width(8.sizeDp()))
                Box(Modifier.weight(1f)) {
                    if (value.isEmpty()) {
                        Text(
                            "Search...",
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                    innerTextField()
                }
            }
        },
    )
}
```

---

## Anti-Patterns

| ❌ NEVER | ✅ ALWAYS | Why |
|----------|----------|-----|
| `TextField` without explicit `singleLine` | Set `singleLine = true` for single-line inputs | Default allows multiline input |
| `onValueChange = { text = it }` without any cap | Consider `.take(maxLength)` for bounded inputs | Prevents unlimited input |
| Validate only on submit | Validate incrementally (on change or on focus lost) | Immediate feedback = better UX |
| `focusRequester.requestFocus()` directly in composition | Wrap in `LaunchedEffect(Unit) { delay(100); ... }` | Layout not ready at composition time |
| Missing `imePadding()` on screen with TextField | Always add `imePadding()` to root container | Keyboard overlaps input |
| Hardcoded error strings | `stringResource(R.string.error_xxx)` | i18n |
| `BasicTextField` without `decorationBox` | Always provide `decorationBox` for placeholder + styling | No placeholder, cursor visible at edge |
| Missing `visualTransformation = PasswordVisualTransformation()` on password | Always obscure password fields | Security |
| `KeyboardOptions` without `imeAction` | Always specify `imeAction` | Users don't know what Enter does |
