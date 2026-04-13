# Dynamic Question Generation

> **When to read:** Before asking clarifying questions for any complex, ambiguous, or new-feature request.

> **Principle:** Questions are not about gathering data — they reveal **architectural consequences**.
> Every question must connect to a concrete implementation decision that affects cost, complexity, or timeline.

---

## Core Principles

### 1. Questions Reveal Consequences, Not Just Data

```
❌ BAD:  "What authentication method?"

✅ GOOD: "Should users sign in with email/password or social login?

   Impact:
   - Email/Password → Need password reset flow, hashing, 2FA infrastructure
   - Social (OAuth) → Provider dependency, user profile mapping, less friction

   Trade-off: Control + security vs. development speed vs. user friction
   Default if not answered: Email/password (more control, no provider lock-in)"
```

### 2. Context Before Content

| Context | Question Focus |
|---------|----------------|
| **Greenfield** | Stack, hosting, scale expectations, core domain model |
| **Feature Addition** | Integration points, existing patterns, breaking changes, rollback plan |
| **Refactor** | Why refactor? Performance? Maintainability? What's currently broken? |
| **Bug Fix** | Symptoms, expected behavior, reproduction steps, scope of regression |
| **Architecture** | Scale, team size, deployment model, cross-module dependencies |

### 3. Minimum Viable Questions

Each question must eliminate at least one fork in the implementation path.

> If a question's answer does not change the implementation → **delete that question**.

### 4. Always Provide Defaults

Every question needs a default: *"If you don't answer this, I will proceed with X because Y."*

This allows the user to skip non-critical decisions while ensuring nothing blocks progress.

---

## Question Generation Algorithm

```
INPUT: User request + Context type (greenfield / feature / refactor / debug)
│
├── STEP 1: Parse the Request
│   └── Extract: domain, features, scale signals, stated constraints
│
├── STEP 2: Identify Decision Points
│   ├── Blocking  → Cannot proceed without an answer
│   ├── Deferrable → Can decide later, has a safe default
│   └── High-leverage → Affects > 30% of the implementation
│
├── STEP 3: Generate Questions (by priority)
│   ├── P0 — Blocking decisions (max 3, ask first)
│   ├── P1 — High-leverage decisions (affects architecture significantly)
│   ├── P2 — Medium-leverage (affects specific components)
│   └── P3 — Nice-to-have (edge cases, optimization, polish)
│
└── STEP 4: Format Each Question
    ├── What:    Clear, specific question
    ├── Why:     Impact on implementation (cost / complexity / timeline)
    ├── Options: Concrete trade-offs (not just A vs B — explain consequences)
    └── Default: What we proceed with if unanswered
```

---

## Question Template

```markdown
## 🔴 CRITICAL — Blocking Decisions

### 1. [Decision Point Title]

**Question:** [Clear, specific question in one sentence]

**Why This Matters:**
- [Architectural consequence #1]
- [Affects: cost / complexity / timeline / maintainability]

**Options:**

| Option | Pros | Cons | Best For |
|--------|------|------|----------|
| A      | ...  | ...  | ...      |
| B      | ...  | ...  | ...      |

**Default if not specified:** [Option X] — because [brief rationale]

---

## 🟡 HIGH — Architecture-Level Decisions

### 2. [Decision Point Title]
[same format as above]

---

## 🟢 NICE-TO-HAVE — Can Proceed Without

### 3. [Decision Point Title]
[same format — but note these are optional]
```

---

## Iterative Questioning Passes

| Pass | Focus | When |
|------|-------|------|
| **First** (3–5 questions max) | Blocking + high-leverage decisions | Before writing any code |
| **Second** (1–3 questions) | Patterns, edge cases, integration points | After initial implementation skeleton |
| **Third** (0–2 questions) | Optimization, polish, non-functional requirements | When core functionality works |

> **Rule:** Never ask more than 5 questions in one pass. Users disengage from long question lists. Batch the most critical first.

---

## Domain-Specific Question Patterns

### Mobile App Feature

```
1. Where does state live? (local UI / ViewModel / remote API / DB)
2. Does this work offline?
3. Does this feature require authentication?
4. Is there an existing pattern in the codebase to follow?
5. What is the V1 scope — what is explicitly out of scope?
```

### API / Backend Integration

```
1. Is this a new API or extending an existing one?
2. What is the expected request volume (requests/sec)?
3. Authentication: token / API key / OAuth?
4. Error contract: What errors can the API return, and how should the app handle them?
5. Are there rate limits or pagination?
```

### Performance / Optimization

```
1. What is the current measured metric? (baseline number)
2. What is the target metric? (success criteria)
3. What device / OS version must this perform on?
4. Is this a one-time fix or an ongoing regression guard?
```

### Refactoring

```
1. What is currently broken or painful? (specific symptom)
2. What must NOT change? (behavior boundaries)
3. Is there test coverage? If not, add before refactoring?
4. Is this refactor blocked on or blocking other work?
```

---

## Good vs Bad Question Examples

| ❌ Bad Question | ✅ Good Question (with consequence) |
|----------------|-------------------------------------|
| "What database?" | "SQL or NoSQL? → SQL: complex queries, strong consistency. NoSQL: flexible schema, horizontal scale. Default: SQL for relational data." |
| "How many users?" | "Expected concurrent users at launch? → Under 1K: single server OK. 1K–100K: need caching layer. 100K+: distributed architecture required." |
| "Any special requirements?" | "Does this feature work offline? → Yes: need local cache + sync logic. No: simpler but depends on network." |
| "What auth?" | "Email/password, social (Google/Apple), or both? → Social: faster UX, provider dependency. Email: more control, more work." |

---

## Principles Recap

1. **Question = Architectural decision** — not data gathering
2. **Always show trade-offs** — user must understand consequences to decide
3. **Prioritize blocking decisions** — cannot proceed without P0 answers
4. **Provide a default for everything** — never block on optional decisions
5. **Domain-aware** — different domains require different question sets
6. **Iterative** — ask more as patterns emerge, not all at once
7. **Max 5 per pass** — quality over quantity
