---
description: Display current project and agent status. Surface active plan files, in-flight tasks, blocked work, and project health signals. Call any time to get a snapshot of where things stand.
---

# /status — Project & Agent Status Snapshot

$ARGUMENTS

---

## Purpose

Produce an instant, actionable snapshot of:
1. **What plan is active** — active `{task-slug}.md` files and their progress
2. **What agents are doing** — running, completed, waiting, blocked
3. **Project health** — build, lint, test signals
4. **What's next** — clear next action for the user

---

## How to Gather Status

Before rendering output, check the following sources in order:

| Source | What to extract |
|--------|----------------|
| Conversation history | Current task context, most recent agent output |
| `{task-slug}.md` files in project root | Active plans — read all, note `[ ]` vs `[x]` task ratios |
| Recent file changes (if accessible) | Which files were last touched |
| Build / lint / test output in conversation | Pass / fail signals |

> If no plan file exists and no task is in progress → report **Idle** state.

---

## Output Format

````markdown
## 📊 Project Status — [Project Name]

**Snapshot time:** [current time]
**Mode:** Active Task | Idle | Blocked

---

### 🗂️ Active Plan

| Plan File | Progress | Status |
|-----------|----------|--------|
| `./[task-slug].md` | [X/N tasks done] | 🔄 In Progress |
| `./[task-slug-2].md` | [N/N tasks done] | ✅ Complete |

> No active plan → **Idle** — suggest `/plan` or `/enhance` to start work.

---

### 🤖 Agent Board

| Agent | Status | Current Work | Last Output |
|-------|--------|-------------|-------------|
| `mobile-developer` | ✅ Done | — | [brief summary] |
| `test-engineer` | 🔄 In Progress | Writing ViewModel tests | — |
| `debugger` | ⏳ Waiting | Blocked on: [reason] | — |
| `security-auditor` | ❌ Failed | — | [error summary] |
| `project-planner` | 💤 Idle | — | — |
| `explorer-agent` | 💤 Idle | — | — |

**Status legend:**
| Icon | Meaning |
|------|---------|
| ✅ | Done — output delivered |
| 🔄 | In progress |
| ⏳ | Waiting / blocked |
| ❌ | Failed / error |
| ⚠️ | Warning — needs attention |
| 💤 | Idle — not activated this session |

---

### 📋 Task Progress

> Pulled from active `{task-slug}.md`:

```
[Task name from plan]

  [x] Task 1: [description]  ← Done
  [x] Task 2: [description]  ← Done
  [ ] Task 3: [description]  ← In Progress  ← CURRENT
  [ ] Task 4: [description]  ← Pending
  [ ] Task 5: [description]  ← Pending

Progress: 2 / 5 (40%)
```

---

### 🏥 Project Health

| Check | Status | Detail |
|-------|--------|--------|
| Build (`assembleDebug`) | ✅ Pass / ❌ Fail / ❓ Unknown | [last result or "not run yet"] |
| Lint (`ktlintCheck`) | ✅ Pass / ❌ Fail / ❓ Unknown | [last result] |
| Unit tests (`test`) | ✅ Pass / ❌ Fail / ❓ Unknown | [last result] |
| Open blockers | None / [count] | [brief description if any] |

> If status is ❓ Unknown → prompt user to run the check.

---

### ⚠️ Blockers & Warnings

> List any issues that are preventing progress:

- 🔴 **BLOCKING:** [description — e.g., "Task 3 needs API contract from backend"]
- 🟡 **WARNING:** [description — e.g., "security-auditor flagged token storage pattern"]

> None → show: `✅ No blockers — clear to continue.`

---

### ➡️ Next Action

Based on current state, the recommended next step is:

| Condition | Recommended Action |
|-----------|-------------------|
| Plan exists, tasks remaining | Continue: pick up at Task [N] with `/enhance [description]` |
| Plan complete, no tests yet | Run: `/test [module]` |
| Plan complete, no security review | Run: `/orchestrate security review` |
| No active plan | Start: `/plan [feature]` or `/enhance [small task]` |
| Blocker present | Resolve blocker first — see Blockers section above |
| Architecture unclear | Clarify: `/brainstorm [topic]` |
````

---

## Status for Specific Scopes

If `$ARGUMENTS` specifies a target, narrow the report:

| Argument | Scope |
|----------|-------|
| *(empty)* | Full project status — all plans, all agents |
| `agents` | Agent board only |
| `plan` | Active plan task progress only |
| `health` | Build / lint / test signals only |
| `[agent-name]` | Status of that specific agent only |

**Examples:**
```
/status
/status agents
/status plan
/status health
/status mobile-developer
```

---

## Key Principles

- **Always actionable** — every status report ends with a clear next step
- **Honest about unknowns** — use ❓ when data isn't available, never fabricate
- **Surface blockers prominently** — don't bury them in the report
- **One glance = full picture** — user should not need to scroll to understand where things stand
