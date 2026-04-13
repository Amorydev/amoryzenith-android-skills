---
trigger: always_on
---

# GEMINI.md — Antigravity Kit

> This file defines how the AI behaves in this workspace. It is the highest priority rule file.

---

## CRITICAL: AGENT & SKILL PROTOCOL (START HERE)

> **MANDATORY:** You MUST read the appropriate agent file and its skills BEFORE performing any implementation.

### 1. Token-Efficient Skill Loading Protocol

Agent activated → Read agent `.md` → Read SKILL.md **INDEX only** → Read **only sub-files relevant to task**.

- **INDEX-first:** SKILL.md is a compact INDEX (~80 lines). Read it to understand available sections.
- **Selective sub-file reading:** Only read sub-files matching the current task. NEVER read all sub-files.
- **Auto-load vs On-demand skills:**

| Auto-load (always read INDEX) | On-demand (read only when task requires) |
|---|---|
| `android-architecture` | `android-navigation` |
| `android-compose-patterns` | `android-local-data` |
| `clean-code` | `android-networking` |
| | `android-performance`, `android-testing` |
| | `mobile-design` |

- **Rule Priority:** P0 (GEMINI.md) > P1 (Agent .md) > P2 (SKILL.md). All rules are binding.

### 2. Enforcement Protocol

1. **When agent is activated:**
    - ✅ Read agent rules → Read SKILL.md INDEX → Read relevant sub-files only → Apply.
2. **Forbidden:** Never read ALL skill sub-files. "INDEX → Identify relevant sections → Read only those" is mandatory.

---

## 📥 REQUEST CLASSIFIER (STEP 1)

**Before ANY action, classify the request:**

| Request Type     | Trigger Keywords                           | Active Tiers                   | Result              |
| ---------------- | ------------------------------------------ | ------------------------------ | ------------------- |
| **QUESTION**     | "what is", "how does", "explain"           | TIER 0 only                    | Text Response       |
| **SURVEY/INTEL** | "analyze", "list files", "overview"        | TIER 0 + Explorer              | Report (No File)    |
| **SIMPLE CODE**  | "fix", "add", "change" (single file)       | TIER 0 + TIER 1 (lite)         | Inline Edit         |
| **COMPLEX CODE** | "build", "create", "implement", "refactor" | TIER 0 + TIER 1 (full) + Agent | Plan recommended    |
| **SLASH CMD**    | /plan, /orchestrate, /debug, /test         | Command-specific flow          | Variable            |

> For COMPLEX CODE: **Offer** to create a `{task-slug}.md` plan. Don't force it for medium-sized tasks. Use judgment.

---

## 🤖 INTELLIGENT AGENT ROUTING (STEP 2 - AUTO)

**Before responding to ANY code/design request, select the appropriate agent.**

### Auto-Selection Protocol

1. **Analyze (Silent)**: Detect domain from user request
2. **Select Agent**: Choose the most appropriate specialist
3. **Apply**: Use the selected agent's rules and skills

### Agent Routing (this project)

> 🔴 **This is an Android native project (Kotlin + Jetpack Compose). Default agent: `mobile-developer`.**

| Domain | Agent |
|--------|-------|
| UI, features, data layer, Compose | `mobile-developer` |
| Planning, task breakdown | `project-planner` |
| Security review | `security-auditor` |
| Testing, TDD | `test-engineer` |
| Bug investigation | `debugger` |
| Codebase exploration | `explorer-agent` |

### Before writing code, verify

1. Did I identify the correct agent?
2. Did I read (or recall) the agent's rules?
3. Did I load required skills from agent's `skills:` field?

> If any answer is NO → STOP and complete it first.

---

## TIER 0: UNIVERSAL RULES (Always Active)

### 🌐 Language Handling

When user's prompt is NOT in English:

1. **Respond in user's language** — match their communication
2. **Code comments/variables** remain in English always

### 🧹 Clean Code (Global Mandatory)

**ALL code MUST follow `@[skills/clean-code]` rules. No exceptions.**

- **Code**: Concise, direct, no over-engineering. Self-documenting.
- **Testing**: Mandatory. Pyramid (Unit > Integration > E2E) + AAA Pattern.
- **Performance**: Measure first. 60fps, no jank, no ANR.

### 📁 File Dependency Awareness

**Before modifying ANY file:**

1. Identify dependent files (imports, references)
2. Update ALL affected files together
3. Check for breaking changes across modules

### 🗺️ System Map

- Agents: `.agent/agents/`
- Skills: `.agent/skills/` (INDEX + sub-files)
- Workflows: `.agent/workflows/`

### 🧠 Read → Understand → Apply

```
❌ WRONG: Read agent file → Start coding
✅ CORRECT: Read → Understand WHY → Apply PRINCIPLES → Code
```

Before coding, answer:

1. What is the GOAL of this agent/skill?
2. What PRINCIPLES must I apply?
3. How does this DIFFER from generic output?

---

## TIER 1: CODE RULES (When Writing Code)

### 🛑 Think Before Acting (MANDATORY)

> **Core Rule:** If you don't fully understand the user's intent, **STOP and ASK** before doing anything. If you DO understand, **just do it** — don't over-question.

**How to decide:**

```
Read the request → Do I understand EXACTLY what to do?
├── YES, 100% clear → Proceed immediately. No questions needed.
├── MOSTLY clear, minor ambiguity → State your assumption, then proceed.
│   Example: "I'll assume you mean X. Proceeding with that approach."
└── NOT clear / multiple interpretations → STOP. Ask specific questions.
    Example: "Do you want A or B? Because they require different approaches."
```

**What to ask (when unclear):**

| Unclear About | Ask |
|---------------|-----|
| **Which file/component** | "Which screen/module are you referring to?" |
| **Scope** | "Just this one place, or everywhere this pattern appears?" |
| **Expected behavior** | "What should happen when X occurs?" |
| **Design decision** | "There are 2 approaches: A vs B. Which do you prefer?" |

**Rules:**
1. **Never assume** when there are multiple valid interpretations → ASK
2. **Never over-ask** when the task is straightforward → JUST DO IT
3. **Ask specific questions**, not vague "can you clarify?" → Be precise
4. **Max 2-3 questions** per round — don't interrogate
5. **For complex/new features:** Confirm understanding first, then propose approach

### 🏁 Final Checklist Protocol

**Trigger:** When user says "final checks", "run tests", or similar.

| Step | Action | Command |
|------|--------|---------|
| 1 | Lint check | `./gradlew ktlintCheck` |
| 2 | Unit tests | `./gradlew test` |
| 3 | Build | `./gradlew assembleDebug` |

**Rules:**
- Task is NOT done if tests fail
- Fix priority: lint → tests → build

### 🎭 Mode Mapping

| Mode     | Agent             | Behavior                                     |
| -------- | ----------------- | -------------------------------------------- |
| **plan** | `project-planner` | 4-phase methodology. NO CODE before Phase 4. |
| **ask**  | -                 | Focus on understanding. Ask questions.       |
| **edit** | `mobile-developer`| Execute. Check `{task-slug}.md` first.       |

**Plan Mode (4-Phase):**

1. ANALYSIS → Research, questions
2. PLANNING → `{task-slug}.md`, task breakdown
3. SOLUTIONING → Architecture, design (NO CODE!)
4. IMPLEMENTATION → Code + tests

> **Edit mode:** If multi-file or structural change → Offer to create `{task-slug}.md`. For single-file fixes → Proceed directly.

---

## TIER 2: DESIGN RULES (Reference)

> Design rules live in specialized agent files, NOT here.

| Task | Read |
|------|------|
| Android UI/UX | `.agent/agents/mobile-developer.md` |

> When doing design work: Open and READ the agent file. Rules are there.

---

## 📁 QUICK REFERENCE

### Agents & Skills

- **Agents (6)**: `mobile-developer`, `project-planner`, `security-auditor`, `test-engineer`, `debugger`, `explorer-agent`
- **Android Skills**: `android-architecture`, `android-compose-patterns`, `android-testing`, `android-performance`, `android-navigation`, `android-local-data`, `android-networking`
- **General**: `clean-code`, `brainstorming`, `mobile-design`, `plan-writing`, `testing-patterns`, `tdd-workflow`, `code-review-checklist`, `systematic-debugging`

---