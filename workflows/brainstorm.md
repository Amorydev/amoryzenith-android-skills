---
description: Structured brainstorming for features, architecture, and design decisions. Explores multiple options with trade-offs before implementation. Integrates dynamic Socratic questioning to clarify requirements first.
---

# /brainstorm — Structured Idea Exploration

$ARGUMENTS

---

## Rules

1. **NO CODE** — This command is about ideas, not implementation
2. **Socratic Gate first** — Clarify intent before generating options (use `dynamic-questioning` skill)
3. **Minimum 3 options** — Always explore at least 3 distinct approaches
4. **Honest trade-offs** — Surface real complexity and costs, never hide drawbacks
5. **Always offer a Hybrid** — After core options, consider combining the best aspects
6. **Defer to user** — Present options with recommendation, let them decide
7. **Android-aware** — Tailor options to project stack (Compose, MVVM, Hilt, Clean Architecture)

---

## Phase 0 — Parse the Request

Before anything, classify the request from `$ARGUMENTS`:

```
CLASSIFY:
- Type:       Feature | Refactor | Architecture | Performance | UI/UX | Tooling
- Clarity:    Clear (goal + scope + constraints stated) | Ambiguous (missing ≥ 1 of these)
- Complexity: Simple (1 layer) | Medium (2–3 layers) | Complex (cross-cutting)
```

→ If **Clarity = Clear** → Skip Phase 1, go to Phase 2
→ If **Clarity = Ambiguous** → Execute Phase 1 first

---

## Phase 1 — Socratic Gate

> Read skill: `brainstorming/dynamic-questioning` before generating questions.

Apply the **Question Generation Algorithm** from that skill:
1. Identify **Blocking** (P0) decisions — max 3, ask first
2. Identify **High-leverage** (P1) decisions — affects architecture significantly
3. Provide a **default** for every non-blocking question

**Minimum questions to ask (by context type):**

| Context | Must Ask |\
|---------|----------|\
| **New Feature** | Goal? V1 scope? Offline needed? Existing pattern to follow? |\
| **Refactor** | What is painful today? What must NOT change? Test coverage? |\
| **Architecture** | Scale expectation? Team ownership? Cross-module dependencies? |\
| **Performance** | Current measured metric? Target? Device/OS minimum? |\
| **UI/UX** | Target state (mockup or description)? Animation needed? |\

> **Rule:** Max 5 questions per pass. Never block on optional decisions — provide safe defaults.

---

## Phase 2 — Option Generation

Generate **3–5 distinct approaches**, strictly ordered: **Simplest → Balanced → Most Flexible → (Optional: Most Radical)**

Then always add **Option H: Hybrid** — combining the best of 2+ options above.

Each option must include:
- **What it is** — 1-2 sentence description
- **How it fits the project stack** — which layer, which class, which pattern
- **Pros** — concrete benefits
- **Cons** — real drawbacks (no hiding complexity)
- **Effort** — Low / Medium / High
- **Best for** — when this option is the right choice

---

## Phase 3 — Output

```markdown
## 🧠 Brainstorm: [Topic]

### Context
[Brief problem statement — what we're trying to solve and why]

**Type:** Feature | Refactor | Architecture | Performance | UI/UX
**Constraints:** [Any stated constraints]
**Scope:** [V1 boundaries — what is explicitly out of scope]

---

### Option A: [Name] *(Simplest)*
[1-2 sentence description of the approach]

**How it works in this project:**
[Specifics: which layer, which class, which pattern — e.g., "State lives in ViewModel, passed as lambda to Composable"]

✅ **Pros:**
- [Concrete benefit]

❌ **Cons:**
- [Concrete drawback]

📊 **Effort:** Low
🎯 **Best for:** [When to choose this]

---

### Option B: [Name] *(Recommended / Balanced)*
[Description]

**How it works in this project:**
[...]

✅ **Pros:**
- ...

❌ **Cons:**
- ...

📊 **Effort:** Medium
🎯 **Best for:** [When to choose this]

---

### Option C: [Name] *(Most Flexible / Complex)*
[Description]

**How it works in this project:**
[...]

✅ **Pros:**
- ...

❌ **Cons:**
- ...

📊 **Effort:** High
🎯 **Best for:** [When to choose this]

---

### Option H: Hybrid — [Name]
[What this combines from Option A + B / B + C / etc.]

**Combines:**
- [Element from Option X]: [Why this element]
- [Element from Option Y]: [Why this element]

✅ **Pros:**
- Best of both worlds on [specific dimension]

❌ **Cons:**
- More moving parts — requires discipline to keep consistent

📊 **Effort:** Medium–High
🎯 **Best for:** When neither pure approach fits, and the team can maintain the added complexity

---

## 📊 Comparison Table

> Criteria are chosen based on the topic — replace rows that are not relevant.

| Criterion               | Option A | Option B | Option C | Option H |
|-------------------------|----------|----------|----------|----------|
| Implementation effort   | Low      | Medium   | High     | Medium   |
| Testability             | ...      | ...      | ...      | ...      |
| Reusability             | ...      | ...      | ...      | ...      |
| Compose-compatible      | ✅       | ✅       | ✅       | ✅       |
| Follows project patterns| ✅       | ✅       | ⚠️       | ✅       |
| Scales to future needs  | ❌       | ✅       | ✅       | ✅       |
| [Topic-specific row]    | ...      | ...      | ...      | ...      |

---

## 🏗️ Architecture Sketch *(if helpful)*

> Use ASCII diagram when the option involves multiple layers or data flows.

```
Example — Option B data flow:
┌─────────────────────┐
│   Composable (UI)   │ ← collectAsStateWithLifecycle()
└─────────┬───────────┘
          │ Action / Event
          ↓
┌─────────────────────┐
│     ViewModel       │ ← UiState (StateFlow)
└─────────┬───────────┘
          │ calls UseCase
          ↓
┌─────────────────────┐
│     Repository      │ ← abstracts data source
└─────────┬───────────┘
      ┌───┴───┐
   Remote   Local
    (API)   (Room)
```

---

## 💡 Recommendation

**→ Option [X]: [Name]**

**Reasoning:**
- [Why this option fits the stated constraints]
- [Why it aligns with existing patterns in the codebase]
- [Why the trade-offs are acceptable for V1]

**What to defer to V2:**
- [Features / complexity intentionally left out of V1]

**Risk flags:**
- ⚠️ [Any risk the team should know before starting]

---

## ➡️ Next Steps

- [ ] **Decide:** Which option do you want to proceed with?
- [ ] **Plan:** Use `/plan` to break the chosen option into implementation tasks
- [ ] **Clarify:** Any open questions before starting?

*Which option resonates? Or do you want to explore a hybrid approach?*
```

---

## Android-Specific Brainstorm Areas

| Topic | Typical Options to Explore |
|-------|---------------------------|
| **State management** | Local `remember` vs ViewModel `StateFlow` vs shared ViewModel |
| **Navigation** | Lambda callback vs NavController extension vs sealed NavAction |
| **Bottom sheet / dialog** | Boolean flag vs sealed `SheetState` vs ViewModel-driven |
| **List + pagination** | Simple `LazyColumn` vs Pager3 vs custom infinite scroll |
| **Offline support** | No cache vs cache-first vs offline-first (NetworkBoundResource) |
| **Multi-step form** | Single ViewModel + steps vs graph-scoped ViewModel vs StateHolder |
| **Feature flag** | BuildConfig vs remote config vs DataStore preference |
| **Background sync** | `viewModelScope` vs `WorkManager` vs `AlarmManager` |
| **Image loading** | Coil `AsyncImage` vs `SubcomposeAsyncImage` vs custom ImageLoader |
| **Error handling** | `try/catch` in ViewModel vs `Result<T>` vs `Resource<T>` sealed |
| **Cross-module event** | `SharedFlow` in shared module vs `EventBus` vs `NavBackStack` entry |
| **Permission handling** | Inline `rememberPermissionState` vs ViewModel-coordinated request |

---

## Key Principles

- **No code** — Ideas only, no implementation details
- **Visual when helpful** — Use ASCII diagrams for architecture / data flow comparisons
- **Honest trade-offs** — Never hide complexity or drawbacks
- **Android-aware** — Options must be realistic for Compose + MVVM + Clean Arch + Hilt
- **Always offer Hybrid** — Real decisions often need a combination
- **Defer to user** — Present, recommend, then ask — never decide unilaterally
- **Connect to `/plan`** — Brainstorm ends with a clear next step

---

## Usage Examples

```
/brainstorm state management for live chat message list
/brainstorm how to show viewer profile bottom sheet from multiple entry points
/brainstorm strategy for handling API errors globally
/brainstorm offline caching for video feed
/brainstorm multi-step onboarding flow architecture
/brainstorm cross-module event bus for notification badge update
/brainstorm permission handling strategy for camera + microphone access
```
