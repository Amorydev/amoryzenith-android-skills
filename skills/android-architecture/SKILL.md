---
name: android-architecture
description: Architecture and coding standards for Android apps. MVVM/MVI with BaseViewModelWithViewEffect, Hilt DI, multi-module, Clean Code, SOLID. Read when writing or modifying Kotlin code.
---

# Android Architecture & Clean Code

> **Philosophy:** Clean code, clear architecture, SOLID principles. Each class has ONE reason to change.

---

## 🏗️ Core Architecture

```
UI Layer (Compose) → ViewModel (BaseViewModelWithViewEffect) → Domain (UseCase) → Data (Repository + DataSource)
```

**Layer rules:**

| Rule | Detail |
|------|--------|
| Each layer only knows the layer directly below | Screen → ViewModel ✅, Screen → Repository ❌ |
| Domain does NOT depend on Data | UseCase uses Repository interface, not implementation |
| UI does NOT call API/DB directly | Always go through ViewModel |
| ViewModel does NOT hold UI references | No Activity, Fragment, Context, or View |

### Core contracts (per feature)

```
ViewEvent (VE)       → Input: User actions dispatched from UI
ViewState (VS)       → Output: UI state for Compose to observe
ViewModelState (VMS) → Internal: ViewModel state + toUiState() mapping
ViewEffect (VEF)     → One-shot: Snackbar, navigation, dialog (SharedFlow)
```

```
User Action → ViewEvent → onTriggerEvent(event)
                              ↓
              viewModelState.update { it.copy(...) }    ← Continuous state
                              ↓
              toUiState() → uiState: StateFlow<VS>      ← Compose collect
              
              emitEffect(effect)                        ← One-shot events
                              ↓
              effect: SharedFlow<VEF>                    ← LaunchedEffect collect
```

---

## 🧩 Multi-Module Structure

```
project/
├── app/                          # DI graph root, AppNavHost
├── common/
│   ├── base/                     # BaseViewModel, interfaces, extensions, CompositionLocals
│   └── theme/                    # AppTheme, Color, Typography, sizeDp/sizeSp
├── feature/
│   ├── home/                     # 1 feature = 1 module
│   │   └── di/ viewmodel/ screen/ components/ extension/
│   ├── player/ discovery/ livechat/ ...
└── buildSrc/                     # Dependencies, AppConfig
```

| Rule | Detail |
|------|--------|
| **1 feature = 1 module** | Each feature module is independent |
| **Feature CANNOT import feature** | Communicate via `common:base` or navigation |
| **Shared code → `common:base`** | Extensions, interfaces, CompositionLocals |
| **Theme → `common:theme`** | Colors, Typography, `sizeDp()`/`sizeSp()` |

---

## 📑 Section Files — Read ONLY relevant files

> **How to use:** Scan the **Keywords** column — if the current task matches any keyword, read that file.

| File | Content | Keywords (match with task) |
|------|---------|---------------------------|
| [viewmodel-pattern.md](viewmodel-pattern.md) | BaseViewModelWithViewEffect, Events, Effects, Result.reduce() | `ViewModel`, `Event`, `Effect`, `UiState`, `ViewModelState`, `onTriggerEvent`, `emitEffect`, `toUiState` |
| [clean-code-rules.md](clean-code-rules.md) | Naming (S-I-D, A/HC/LC), function rules, code quality, class ordering, KDoc, string resources | `naming`, `convention`, `function`, `clean`, `refactor`, `extension`, `magic number`, `string resource` |
| [coroutines.md](coroutines.md) | Dispatchers, structured concurrency, exception handling, Flow operators, stateIn | `coroutine`, `launch`, `async`, `Flow`, `collect`, `debounce`, `combine`, `dispatcher`, `suspend`, `stateIn` |
| [hilt-di.md](hilt-di.md) | DI patterns, module setup, qualifiers | `Hilt`, `inject`, `Module`, `Provides`, `Singleton`, `dependency`, `qualifier` |
| [error-handling.md](error-handling.md) | Result.reduce() patterns, CompositionLocal error channels, Error UI states | `error`, `Result`, `reduce`, `snackbar`, `retry`, `CompositionLocal`, `catch`, `exception` |
| [kotlin-idioms.md](kotlin-idioms.md) | Idiomatic Kotlin, sealed interface, value class, scope functions | `kotlin`, `idiom`, `sealed`, `value class`, `sequence`, `scope function`, `let`, `apply`, `runCatching` |

> 🔴 **Loading protocol:** Read this INDEX → Identify relevant sub-files via Keywords → Read ONLY those sub-files. NEVER read all.

---

## 🔴 UI Logic vs ViewModel Logic

| Logic type | Where | Example |
|-----------|-------|---------|
| **Business logic** | ViewModel | API calls, validation, data transformation |
| **Navigation trigger** | ViewModel → `emitEffect()` | Navigate, deep link |
| **Pure UI state** | Compose (`remember`) | Toggle, text field value, animation state |
| **Pager/scroll state** | Compose (`rememberPagerState`) | Current page, scroll position |
| **One-shot side effects** | Compose (`LaunchedEffect`) | Collect effects, scroll to position |
| **Lifecycle-aware collection** | Compose | `collectAsStateWithLifecycle()` for StateFlow |

---

## ✅ SOLID Checklist

| Principle | Question to ask |
|-----------|----------------|
| **S** — Single Responsibility | Does this class have ONE reason to change? |
| **O** — Open/Closed | Can I extend behavior without modifying existing code? |
| **L** — Liskov Substitution | Does the override preserve the original contract? |
| **I** — Interface Segregation | Does this interface have methods no implementor needs? |
| **D** — Dependency Inversion | Am I depending on an interface or a concrete class? |

---

## 📝 Architecture Checkpoint

```
Before submitting code, verify:

Architecture:
- [ ] ViewModel extends BaseViewModelWithViewEffect<Event, UiState, State, Effect>
- [ ] Events: sealed class, Effects: sealed class
- [ ] State: data class + toUiState() mapping
- [ ] DI module in feature/di/
- [ ] Constructor injection (Hilt), no field injection
- [ ] Result.reduce() for API/data responses

Code Quality:
- [ ] Functions < 30 lines, Classes < 500 lines
- [ ] No magic numbers, no !!
- [ ] IO-bound work on ioDispatcher (injected, not hardcoded)
- [ ] UI text uses stringResource(), not hardcoded
- [ ] Naming follows S-I-D and A/HC/LC patterns
```
