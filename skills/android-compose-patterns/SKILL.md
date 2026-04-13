---
name: android-compose-patterns
description: Best practices for Jetpack Compose — recomposition, performance, side effects, theme system, component patterns. Read when writing or modifying any Compose UI.
---

# Jetpack Compose Best Practices

> **Philosophy:** Compose is declarative. Think in STATE, not in steps. UI = f(state).

---

## AI ANTI-PATTERNS — Read Before Writing Code

| ❌ AI Common Mistake | ✅ Correct |
|----------------------|------------|
| `remember { mutableStateOf() }` for lists | `mutableStateListOf()` or `StateFlow` |
| `collectAsState()` | `collectAsStateWithLifecycle()` |
| `LazyColumn { items(list) { } }` without key | `items(list, key = { it.id }) { }` |
| `Box { Column { } }` unnecessary nesting | Remove wrapper or use modifier |
| Missing `modifier: Modifier = Modifier` | Always accept modifier parameter |
| Hardcoded colors | `MaterialTheme.colorScheme.*` |
| Over-hoisting state | Hoist to the lowest common ancestor that needs it |
| API call inside Composable body | Move to ViewModel |

---

## Section Files — Read only the section relevant to your task

> **How to use:** Scan **Keywords** column — if the request matches a keyword → read that file.

| File | Content | Keywords |
|------|---------|----------|
| [recomposition.md](recomposition.md) | Stability, narrow scope, lambda optimization | `recompose`, `performance`, `skip`, `stable`, `unstable`, `lambda`, `remember` |
| [side-effects.md](side-effects.md) | LaunchedEffect, snapshotFlow, derivedStateOf, DisposableEffect | `LaunchedEffect`, `effect`, `collect`, `Flow`, `snapshotFlow`, `derivedState`, `dispose`, `cleanup` |
| [lists-pager.md](lists-pager.md) | LazyColumn, VerticalPager, pagination, key rules | `list`, `LazyColumn`, `LazyRow`, `pager`, `VerticalPager`, `scroll`, `feed`, `pagination`, `load more`, `key` |
| [animation.md](animation.md) | animateXAsState, AnimatedVisibility, Animatable, shimmer | `animation`, `animate`, `transition`, `visibility`, `shimmer`, `fade`, `scale`, `spring` |
| [components.md](components.md) | Screen pattern, sealed class callbacks, state management | `screen`, `scaffold`, `callback`, `sealed class`, `action`, `state`, `hoist`, `preview` |
| [modifiers-images.md](modifiers-images.md) | Modifier order, custom modifiers, Coil image, theme sizing | `modifier`, `clickable`, `padding`, `image`, `AsyncImage`, `Coil`, `theme`, `sizeDp`, `color` |
| [navigation.md](navigation.md) | NavHost, typesafe routes, back stack, bottom nav, deeplink | `NavController`, `navigate`, `route`, `popBackStack`, `argument`, `deeplink`, `NavHost`, `bottom navigation` |
| [dialogs-sheets.md](dialogs-sheets.md) | ModalBottomSheet, AlertDialog, sheet state, dismiss | `BottomSheet`, `Dialog`, `AlertDialog`, `sheet`, `dismiss`, `show`, `hide`, `popup`, `overlay` |
| [textfield-input.md](textfield-input.md) | TextField, keyboard, focus, validation, IME | `TextField`, `keyboard`, `KeyboardOptions`, `ImeAction`, `FocusRequester`, `imePadding`, `input`, `search`, `form` |

---

## COMPOSE CHECKPOINT

```
Before submitting any Compose UI code, verify:

- [ ] collectAsStateWithLifecycle() — NOT collectAsState()
- [ ] LazyColumn / Pager items have key = { it.id }
- [ ] Every composable accepts modifier: Modifier = Modifier
- [ ] Colors: MaterialTheme.colorScheme.* — sizes: sizeDp() / sizeSp()
- [ ] Side effects use the correct API (LaunchedEffect / DisposableEffect / SideEffect)
- [ ] Content composable is stateless (previewable without ViewModel)
- [ ] Animations have label, duration ≤ 300ms (≤ 500ms for page transitions)
- [ ] Pager page tracking uses snapshotFlow { pagerState.settledPage }
- [ ] ≥ 3 callbacks → sealed interface Action
- [ ] UiState uses @Immutable + ImmutableList
- [ ] Navigation: typesafe @Serializable routes, never pass NavController into composables
- [ ] Bottom sheet: navigationBarsPadding() in content + skipPartiallyExpanded = true for action sheets
- [ ] TextField: always set imeAction, imePadding on parent, singleLine where appropriate
```
