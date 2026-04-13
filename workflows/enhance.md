---
description: Add or enhance features in the existing Android application. Performs conflict check, impact analysis, clarifies scope, then implements following project architecture patterns (MVVM, Compose, Clean Architecture, Hilt).
---

# /enhance — Add or Update Features

$ARGUMENTS

---

## Rules

1. **Conflict check first** — Reject or warn before touching any code if the request violates patterns
2. **Socratic Gate** — Clarify scope for non-trivial enhancements (use `brainstorming/dynamic-questioning`)
3. **Impact analysis before code** — Identify ALL affected files and risk level before implementing
4. **Follow project patterns** — MVVM, Compose stateless content, Clean Architecture, Hilt DI
5. **One concern at a time** — Do NOT mix enhancement + refactoring + bug fix unless explicitly asked
6. **Update all call sites** — Never leave callers in a broken state after modifying a shared component
7. **Self-review before delivery** — Apply `code-review-checklist` skill on all modified files

---

## Phase 0 — Conflict Check (Always First)

> **Run this BEFORE asking any questions. Stop immediately if any condition is met.**

| ⛔ Condition | Action |
|-------------|--------|
| Request implies using `LiveData` when project uses `StateFlow` | Warn + suggest correct pattern |
| Request implies modifying a shared component used in 5+ screens | Warn + ask for explicit approval |
| Request mixes enhancement + refactoring + bug fix in one task | Warn + suggest splitting into separate tasks |
| Request adds a dependency conflicting with existing ones | Warn + list the conflict |
| Request imports one feature module from another | Block — violates multi-module isolation rule |

---

## Phase 1 — Clarify (Socratic Gate)

> **Skip if the request is clearly scoped and specific** (e.g., "add a retry button to ErrorStateComponent on HomeScreen").
> Reference skill: `brainstorming/dynamic-questioning` — questions must reveal architectural consequences, not just gather data.

Ask before implementing when:

| Trigger | Question to ask |
|---------|-----------------|
| New feature with behaviour unclear | "What is the expected behaviour? Who triggers it? What is the error/empty state?" |
| Touches shared component | "Does this change affect other screens using this component? List which ones." |
| State management unclear | "Where should this state live — local `remember`, ViewModel `StateFlow`, or persisted DataStore?" |
| Multiple valid architectural approaches | Defer to `/brainstorm` before implementing |
| Scope unclear | "What is explicitly in scope for this task? What is explicitly out?" |
| Offline / persistence uncertain | "Should this work offline? Does data need to persist across app restarts?" |

> **Rule:** Max 3–5 questions per pass. Provide a safe default for every non-blocking question.

---

## Phase 2 — Impact Analysis

Before writing any code, map ALL affected layers:

```
IMPACT ANALYSIS: $ARGUMENTS

Type:      Feature | Refactor | UI-only | Performance | Bug Fix
Scope:     Small (<5 files) | Medium (5–15 files) | Large (15+ files)

Affected layers:
├── UI Layer
│   ├── Screens:    [files to modify]
│   └── Components: [files to modify or create]
├── ViewModel Layer
│   ├── ViewModels: [files to modify]
│   └── Contracts:  [UiState / ViewEvent / ViewEffect changes]
├── Domain Layer
│   ├── UseCases:   [files to add or modify]
│   └── Models:     [domain model changes]
├── Data Layer
│   ├── Repository: [interface + impl changes]
│   ├── DTO/Entity: [mapping changes]
│   └── API/DAO:    [endpoint or query changes]
└── DI / Navigation
    ├── Hilt modules: [new bindings]
    └── NavGraph:     [new routes or route changes]

Risk:    Low | Medium | High
Reason:  [Why this risk level — e.g., "touches shared LiveChatViewModel used in 3 screens"]
```

---

## Phase 3 — Pre-implementation Plan

> **Small scope (<5 files) → Proceed immediately, no approval needed.**
> **Medium / Large scope → Present this plan and wait for approval.**

```
To [enhance description]:

New files:     [N] — [brief purpose]
Modified:      [N] — [brief purpose]
Deleted:       [N] — [brief purpose]

Architecture decisions:
- [Key decision, e.g., "New UseCase for X — keeps ViewModel thin"]
- [Key decision, e.g., "Sealed Action instead of 4 lambdas — follows project convention"]

Follows project patterns:
- [Pattern, e.g., "Stateless content composable — state flows from ViewModel"]
- [Pattern, e.g., "Result.reduce() for API response handling"]

Risk:    Low | Medium | High
Reason:  [Why this risk level]

⚠️ Breaking changes: [None | list any]

Ready to start?
```

---

## Phase 4 — Implementation

### Layer Order (minimize broken states)

```
1. Domain layer first
   → Add / modify UseCase, domain models, interfaces

2. Data layer
   → Add / modify Repository impl, DTO, Entity, DAO, API interface

3. DI module
   → Register new bindings in Hilt modules (feature/di/)

4. ViewModel
   → Add ViewEvent cases, update ViewModelState, add ViewEffect, handle in onTriggerEvent()

5. UI — Content Composable (stateless)
   → Accept state + callbacks/Action, no ViewModel reference

6. UI — Screen (stateful)
   → Wire collectAsStateWithLifecycle() → content composable
   → Wire LaunchedEffect for effects

7. Navigation (if new screen)
   → Add @Serializable route, NavGraphBuilder extension, update AppNavHost

8. Verify call sites
   → Confirm all existing callers compile, no broken dependents
```

### Android Implementation Rules

| Area | Rule |
|------|------|
| **State update** | `_state.update { it.copy(...) }` — never `_state.value = _state.value.copy()` |
| **Composable** | Always accepts `modifier: Modifier = Modifier` |
| **Callbacks** | ≥ 3 callbacks → use `sealed interface Action` |
| **Colors** | `MaterialTheme.colorScheme.*` — never hardcoded `Color(0xFF...)` |
| **Sizes** | `sizeDp()` / `sizeSp()` — never raw `.dp` / `.sp` literals |
| **Strings** | `stringResource(R.string.*)` — never hardcoded in Composable |
| **One-shot events** | Navigate, snackbar → `emitEffect()` — never in `StateFlow` |
| **Collecting** | `collectAsStateWithLifecycle()` — never `collectAsState()` |
| **List state** | `ImmutableList<T>` + `@Immutable` on UiState data class |
| **LaunchedEffect key** | Use meaningful key (not `Unit`) if the effect must re-trigger |
| **IO work** | All network/disk on `Dispatchers.IO` — injected `ioDispatcher`, never hardcoded |
| **Result handling** | `Result.reduce()` pattern for API responses → `Success`, `Error`, `Loading` |
| **Bottom sheet** | Always include `navigationBarsPadding()` in content |
| **TextField screen** | Root container must have `imePadding()` |

### Mid-implementation Checkpoint (for Large scope)

After completing Domain + Data layers, pause and confirm:
- Interfaces compile correctly
- No circular dependencies introduced in DI
- Repository contract matches what ViewModel will need

Then continue with ViewModel → UI.

---

## Phase 5 — Verification

### Self-review using `code-review-checklist` skill

Apply the full checklist for all **new or modified** files. At minimum, verify:

```
Enhancement: [description]

✅ Correctness
  - [ ] Feature works as specified (happy path)
  - [ ] Edge cases handled: null, empty list, error state, 0 / negative values
  - [ ] Error state shown to user (not silently swallowed)
  - [ ] No force-unwrap !! anywhere in new code

✅ Architecture
  - [ ] ViewModel extends BaseViewModelWithViewEffect<Event, UiState, State, Effect>
  - [ ] State flows ViewModel → UI (never reverse)
  - [ ] No business logic inside @Composable body
  - [ ] All new classes injected via Hilt (constructor injection)
  - [ ] No feature module imports another feature module

✅ Compose
  - [ ] Composable is stateless content — state hoisted to ViewModel
  - [ ] LazyColumn items have key = { it.id } and contentType
  - [ ] No object allocation inside composable lambda (listOf, mapOf each frame)
  - [ ] LaunchedEffect has correct key — not always Unit

✅ No regressions
  - [ ] Existing screens still compile
  - [ ] Shared components unchanged OR all callers updated
  - [ ] Navigation still works end-to-end

✅ Code quality
  - [ ] No magic numbers — named const val used
  - [ ] No hardcoded colors, strings, or sizes
  - [ ] Functions < 30 lines, classes < 500 lines
  - [ ] IO-bound work on ioDispatcher (Dispatchers.IO)
```

> For security-sensitive features, also apply `security-auditor` agent checklist.

---

## Workflow Integration

| When | What to do |
|------|-----------|
| Multiple valid architectures exist | Run `/brainstorm` first → then `/enhance` with chosen option |
| Task is Large scope (15+ files) | Run `/plan` first → then `/enhance` per phase |
| Bug found during enhancement | Stop, log it, fix separately with `/debug` — don't mix |
| Test coverage needed | After enhance, run `/test` to generate unit tests |

---

## Usage Examples

```
/enhance add retry button to home feed error state
/enhance show viewer count badge on live stream card
/enhance add pull-to-refresh to discovery screen
/enhance add skeleton loading to profile screen
/enhance show unread badge on notification tab
/enhance add share button to video detail screen
/enhance add landscape layout support to sticker bottom sheet
/enhance add deep link handling for live stream screen
```
