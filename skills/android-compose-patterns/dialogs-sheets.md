# Dialogs & Bottom Sheets

> **When to read:** Any task involving `BottomSheet`, `ModalBottomSheet`, `Dialog`, `AlertDialog`, `sheet state`, `dismiss`, `show`, `hide`, `popup`, `overlay`, `sheetState`, `SheetValue`.

---

## Decision Table

| Component | Use when | Key note |
|-----------|----------|----------|
| `ModalBottomSheet` | Full-featured bottom sheet with drag-to-dismiss | Manages its own scrim + drag handle |
| `BottomSheetScaffold` | Persistent sheet that peeks (can't fully dismiss) | Embedded in Scaffold, always visible |
| `AlertDialog` | Simple confirm/cancel prompt | 2-button max, system-styled |
| `Dialog` | Custom content dialog | Full custom layout inside dialog window |
| `Popup` | Floating content anchored to a composable | No scrim, no drag — tooltips, dropdowns |

---

## ModalBottomSheet — Standard Pattern

```kotlin
// State lives in parent (hoisted)
var showSheet by remember { mutableStateOf(false) }

if (showSheet) {
    ModalBottomSheet(
        onDismissRequest = { showSheet = false },
        sheetState = rememberModalBottomSheetState(
            skipPartiallyExpanded = true,   // skip half-expanded state
        ),
        dragHandle = { BottomSheetDefaults.DragHandle() },
        containerColor = MaterialTheme.colorScheme.surface,
    ) {
        SheetContent(
            onDismiss = { showSheet = false },
        )
    }
}
```

### Programmatic show/hide with animation

```kotlin
val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
val coroutineScope = rememberCoroutineScope()
var showSheet by remember { mutableStateOf(false) }

// Show
Button(onClick = { showSheet = true })

// Hide with animation then update state
fun hideSheet() {
    coroutineScope.launch {
        sheetState.hide()
    }.invokeOnCompletion {
        if (!sheetState.isVisible) showSheet = false
    }
}

if (showSheet) {
    ModalBottomSheet(
        onDismissRequest = { showSheet = false },
        sheetState = sheetState,
    ) {
        Button(onClick = { hideSheet() }) { Text("Close") }
    }
}
```

---

## Sheet State Rules

| `SheetValue` | Meaning |
|--------------|---------|
| `Hidden` | Sheet not visible |
| `PartiallyExpanded` | Peeked (half-height) — default if not skipped |
| `Expanded` | Fully open |

```kotlin
// Skip partial — sheet goes directly Hidden ↔ Expanded
rememberModalBottomSheetState(skipPartiallyExpanded = true)

// Check state
val isVisible = sheetState.isVisible          // Hidden = false, others = true
val isExpanded = sheetState.currentValue == SheetValue.Expanded

// Programmatic control
coroutineScope.launch { sheetState.expand() }
coroutineScope.launch { sheetState.hide() }
coroutineScope.launch { sheetState.partialExpand() }
```

---

## Sheet Content — Standard Structure

```kotlin
@Composable
private fun MyBottomSheetContent(
    data: SheetData,
    onAction: (SheetAction) -> Unit,
    modifier: Modifier = Modifier,
) {
    Column(
        modifier = modifier
            .fillMaxWidth()
            .navigationBarsPadding()      // avoid overlap with nav bar
            .padding(horizontal = 16.sizeDp())
            .padding(bottom = 24.sizeDp()),
    ) {
        // Optional custom drag handle / title
        Text(
            text = data.title,
            style = MaterialTheme.typography.titleMedium,
            modifier = Modifier.padding(vertical = 16.sizeDp()),
        )

        // Content
        SheetItemList(items = data.items, onAction = onAction)
    }
}
```

### With scrollable content

```kotlin
ModalBottomSheet(
    onDismissRequest = { showSheet = false },
    sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true),
) {
    LazyColumn(
        contentPadding = PaddingValues(
            start = 16.sizeDp(),
            end = 16.sizeDp(),
            bottom = 24.sizeDp() + WindowInsets.navigationBars
                .asPaddingValues().calculateBottomPadding(),
        ),
        verticalArrangement = Arrangement.spacedBy(8.sizeDp()),
    ) {
        items(items = sheetItems, key = { it.id }) { item ->
            SheetItemRow(item = item)
        }
    }
}
```

---

## AlertDialog — Confirm / Cancel

```kotlin
var showDialog by remember { mutableStateOf(false) }

if (showDialog) {
    AlertDialog(
        onDismissRequest = { showDialog = false },
        title = { Text(stringResource(R.string.dialog_title)) },
        text = { Text(stringResource(R.string.dialog_message)) },
        confirmButton = {
            TextButton(
                onClick = {
                    viewModel.onTriggerEvent(Event.Confirm)
                    showDialog = false
                }
            ) { Text(stringResource(R.string.confirm)) }
        },
        dismissButton = {
            TextButton(onClick = { showDialog = false }) {
                Text(stringResource(R.string.cancel))
            }
        },
    )
}
```

---

## Custom Dialog

```kotlin
var showDialog by remember { mutableStateOf(false) }

if (showDialog) {
    Dialog(
        onDismissRequest = { showDialog = false },
        properties = DialogProperties(
            usePlatformDefaultWidth = false,  // use custom width
            dismissOnBackPress = true,
            dismissOnClickOutside = true,
        ),
    ) {
        Card(
            modifier = Modifier
                .fillMaxWidth(0.9f)
                .wrapContentHeight(),
            shape = RoundedCornerShape(16.sizeDp()),
            colors = CardDefaults.cardColors(
                containerColor = MaterialTheme.colorScheme.surface,
            ),
        ) {
            Column(modifier = Modifier.padding(24.sizeDp())) {
                // Custom content
                Text("Custom Dialog", style = MaterialTheme.typography.titleLarge)
                Spacer(modifier = Modifier.height(16.sizeDp()))
                // ... content ...
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.End,
                ) {
                    TextButton(onClick = { showDialog = false }) { Text("Cancel") }
                    Button(onClick = { /* confirm */ showDialog = false }) { Text("OK") }
                }
            }
        }
    }
}
```

---

## State Management Patterns

### Pattern 1 — Boolean flag (simple)

```kotlin
// Best for: single sheet/dialog, simple show/hide
var showProfileSheet by remember { mutableStateOf(false) }

Button(onClick = { showProfileSheet = true })

if (showProfileSheet) {
    ModalBottomSheet(onDismissRequest = { showProfileSheet = false }) {
        ProfileSheetContent()
    }
}
```

### Pattern 2 — Sealed class (multiple sheets on same screen)

```kotlin
// Best for: screen with 2+ different sheets
sealed interface SheetState {
    data object Hidden : SheetState
    data class Profile(val userId: String) : SheetState
    data class Options(val itemId: String) : SheetState
    data object Filter : SheetState
}

var sheetState: SheetState by remember { mutableStateOf(SheetState.Hidden) }

// Trigger from anywhere
Button(onClick = { sheetState = SheetState.Profile(userId = "123") })

// Render
when (val state = sheetState) {
    SheetState.Hidden -> Unit
    is SheetState.Profile -> ModalBottomSheet(
        onDismissRequest = { sheetState = SheetState.Hidden }
    ) { ProfileSheet(userId = state.userId) }
    is SheetState.Options -> ModalBottomSheet(
        onDismissRequest = { sheetState = SheetState.Hidden }
    ) { OptionsSheet(itemId = state.itemId) }
    SheetState.Filter -> ModalBottomSheet(
        onDismissRequest = { sheetState = SheetState.Hidden }
    ) { FilterSheet() }
}
```

### Pattern 3 — ViewModel-driven (for complex screens)

```kotlin
// UiState holds sheet visibility
data class HomeUiState(
    val profileSheet: ProfileSheetData? = null,  // null = hidden
    val showFilterSheet: Boolean = false,
)

// In composable — react to UiState
val uiState by viewModel.uiState.collectAsStateWithLifecycle()

uiState.profileSheet?.let { sheetData ->
    ModalBottomSheet(
        onDismissRequest = { viewModel.onTriggerEvent(Event.DismissProfile) }
    ) {
        ProfileSheet(data = sheetData)
    }
}

if (uiState.showFilterSheet) {
    ModalBottomSheet(
        onDismissRequest = { viewModel.onTriggerEvent(Event.DismissFilter) }
    ) {
        FilterSheet()
    }
}
```

---

## BottomSheetScaffold — Persistent (peek) Sheet

```kotlin
val scaffoldState = rememberBottomSheetScaffoldState(
    bottomSheetState = rememberStandardBottomSheetState(
        initialValue = SheetValue.PartiallyExpanded,
    )
)

BottomSheetScaffold(
    scaffoldState = scaffoldState,
    sheetPeekHeight = 80.sizeDp(),       // height when collapsed
    sheetContent = {
        PersistentSheetContent()
    },
) { paddingValues ->
    MainContent(modifier = Modifier.padding(paddingValues))
}
```

---

## WindowInsets — Avoid Overlap

```kotlin
// Sheet content must handle system bars
Column(
    modifier = Modifier
        .navigationBarsPadding()          // push above nav bar
        .imePadding()                     // push above keyboard (if sheet has TextField)
        .padding(16.sizeDp()),
) { ... }

// Or pass insets to ModalBottomSheet directly
ModalBottomSheet(
    onDismissRequest = { ... },
    windowInsets = WindowInsets(0),       // handle insets manually inside content
) {
    SheetContent(modifier = Modifier.navigationBarsPadding())
}
```

---

## Anti-Patterns

| ❌ NEVER | ✅ ALWAYS | Why |
|----------|----------|-----|
| Show sheet without `if (show)` guard | Wrap in `if (showSheet) { ModalBottomSheet(...) }` | Prevents composing sheet when not needed |
| `onDismissRequest = {}` (empty) | Always update state to hide: `{ showSheet = false }` | Empty = sheet can't be dismissed |
| Missing `navigationBarsPadding()` in sheet content | Always add `navigationBarsPadding()` | Content hidden behind nav bar |
| Multiple sheets visible at same time | Use sealed class state — only one active | Overlapping sheets = bad UX |
| Sheet state in composable for ViewModel-owned data | Drive from `UiState` | Single source of truth |
| `skipPartiallyExpanded = false` for action sheets | Use `skipPartiallyExpanded = true` | Partial state confuses users for action sheets |
| Hardcoded strings in dialog buttons | `stringResource(R.string.xxx)` | i18n |
