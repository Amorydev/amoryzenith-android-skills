---
description: Multi-agent orchestration for complex tasks requiring multiple specialist perspectives. Use when a task spans more than one domain (implementation + testing + security) or requires a coordinated review.
---

# /orchestrate — Multi-Agent Coordination

$ARGUMENTS

---

## Rules

1. **Minimum 3 agents** — Orchestration is only warranted when ≥ 3 specialist agents are needed
2. **Sequential where dependent, parallel where independent** — Respect agent execution order
3. **Full context handoff** — Every subagent receives: original request + prior decisions + previous agent summaries
4. **User checkpoint at Phase boundary** — Never proceed from Planning → Execution without approval
5. **One agent, one concern** — No agent does the job of another
6. **Abort on unresolvable conflict** — Surface conflicts to user; do not silently pick a side

---

## Phase 0 — Classify the Task

Before selecting agents, determine if orchestration is actually needed:

```
CLASSIFY:
- Domains involved:  [list all: UI / Architecture / Testing / Security / Debug / Performance / Planning]
- Agent count needed: [count]
- Task type:         New Feature | Refactor | Bug Fix | Full Review | Architecture Decision
```

| Condition | Decision |
|-----------|----------|
| Only 1 domain involved | ❌ Use the single relevant workflow instead (`/enhance`, `/debug`, `/test`) |
| 2 domains, same agent can cover both | ❌ No orchestration needed |
| 3+ domains, each needs specialist | ✅ Proceed with orchestration |

---

## Agent Roster

| Agent | Domain | Activate When |
|-------|--------|---------------|
| `mobile-developer` | Android implementation | Any Kotlin/Compose/MVVM code change |
| `project-planner` | Task planning | Task is complex or ambiguous — break down first |
| `security-auditor` | Security review | Auth, token, permissions, API exposure, user data |
| `test-engineer` | Testing & coverage | Writing tests, TDD, coverage gap, regression check |
| `debugger` | Root cause analysis | Error, crash, unexpected behavior, performance regression |
| `explorer-agent` | Codebase discovery | Large/unfamiliar codebase — map before touching |

---

## Agent Selection Matrix

| Task Type | Required Agents | Execution Order |
|-----------|----------------|-----------------|
| **New Android Feature** | `project-planner` → `mobile-developer` → `test-engineer` → `security-auditor` | Sequential |
| **Complex Feature (Large scope)** | `project-planner` → `explorer-agent` → `mobile-developer` → `test-engineer` → `security-auditor` | Sequential |
| **Bug Investigation** | `debugger` → `explorer-agent` → `mobile-developer` | Sequential |
| **Performance Issue** | `explorer-agent` → `debugger` → `mobile-developer` | Sequential |
| **Security Review** | `explorer-agent` → `security-auditor` → [`mobile-developer`, `test-engineer`] | Sequential → Parallel |
| **Full Feature Delivery** | `project-planner` → `explorer-agent` → `mobile-developer` → [`test-engineer`, `security-auditor`] | Sequential → Parallel at end |
| **Architecture Decision** | `project-planner` → `mobile-developer` → `security-auditor` | Sequential |

> `[A, B]` = can run in parallel after prerequisite agents complete.

---

## Execution Protocol

### Phase 1 — Planning (Sequential, always first)

| Step | Agent | Output |
|------|-------|--------|
| 1 | `project-planner` | `PLAN.md` — task breakdown, agent assignments, success criteria |
| 2 *(if needed)* | `explorer-agent` | Codebase map — affected files, existing patterns, entry points |

> 🔴 No implementation agents in Phase 1. Planning only.

---

### ⏸️ Checkpoint — User Approval Required

```
✅ Planning complete.

Plan: PLAN.md
Agents assigned: [list]
Execution order: [A → B → C or A → [B, C]]

Proceed? (Y / N / Modify)
```

> Do NOT move to Phase 2 without explicit user approval.

---

### Phase 2 — Execution

Respect the dependency order from the Selection Matrix. Pass full context at each handoff.

#### Context Handoff Template (mandatory between agents)

```
HANDOFF TO: [agent-name]

Original Request:
  [Full verbatim user request]

Decisions Made So Far:
  - [Decision 1 + who made it]
  - [Decision 2 + who made it]

Previous Agent Outputs:
  ┌─ [agent-name]: [1-2 sentence summary of what they did and found]
  ├─ [agent-name]: [summary]
  └─ [agent-name]: [summary]

Your Mission:
  [Specific, scoped task for this agent — not "do everything"]

Constraints:
  - [Must NOT change X]
  - [Must follow pattern Y]
  - [Time budget / scope limit]

Blocking Issues (if any):
  - [Any unresolved conflicts or ambiguities this agent must resolve first]
```

#### Agent Execution Checklist

For each agent, confirm before marking complete:
- [ ] Agent received full context handoff
- [ ] Agent completed its scoped task
- [ ] Agent produced a concrete output (code, report, test, plan)
- [ ] Any blocking issues surfaced to the orchestrator

---

### Phase 3 — Conflict Resolution

If two agents produce contradictory outputs:

```
CONFLICT DETECTED
  Agent A ([name]): [their recommendation]
  Agent B ([name]): [their recommendation]
  Conflict: [describe the exact disagreement]

Options:
  1. [Resolution approach + trade-off]
  2. [Alternative approach + trade-off]

Recommendation: [Option X] — because [reason]
Decision required from user? [Yes / No — if no, state which default applies]
```

> 🔴 Never silently pick a side. Always surface conflicts.

---

## Output Format

```markdown
## 🎼 Orchestration Report: [Task Name]

### Task Summary
[2-3 sentence description of what was accomplished]

**Type:** New Feature | Refactor | Bug Fix | Full Review
**Scope:** Small | Medium | Large
**Risk:** Low | Medium | High

---

### Agent Execution Log

| # | Agent | Mission | Status | Key Output |
|---|-------|---------|--------|------------|
| 1 | `project-planner` | Task breakdown & PLAN.md | ✅ | PLAN.md created |
| 2 | `explorer-agent` | Map affected files | ✅ | 12 files identified |
| 3 | `mobile-developer` | Implementation | ✅ | 4 files modified |
| 4 | `test-engineer` | Unit + integration tests | ✅ | 8 tests added, all pass |
| 5 | `security-auditor` | Auth & data review | ⚠️ | 1 suggestion logged |

---

### Key Findings

| Agent | Finding | Severity | Resolved? |
|-------|---------|----------|-----------|
| `security-auditor` | Token stored in plain DataStore | 🟡 SUGGESTION | ✅ Fixed |
| `test-engineer` | No test for empty state | 🟡 SUGGESTION | ✅ Added |
| `debugger` | Race condition in StateFlow update | 🔴 BLOCKING | ✅ Fixed |

---

### Conflicts Encountered
[None | Description of any agent conflicts and how they were resolved]

---

### Deliverables
- [ ] PLAN.md
- [ ] Modified files: [list]
- [ ] New files: [list]
- [ ] Tests: [count] added
- [ ] Docs updated: [Yes / No]

---

### Next Steps
- [ ] [Action item for user or follow-up task]
- [ ] [Suggested V2 improvement deferred from this task]
```

---

## Abort Conditions

Stop orchestration and report to user if:

| Condition | Action |
|-----------|--------|
| No plan produced after `project-planner` runs | Re-run with more context, or switch to `/plan` |
| Agents produce irreconcilable architectural conflict | Surface to user — do not proceed |
| Scope expands beyond original estimate by >50% | Re-plan, re-approve before continuing |
| A blocking 🔴 issue is found that invalidates prior agent work | Pause, report, re-scope from that point |

---

## Workflow Integration

| Situation | What to do |
|-----------|-----------|
| Task is single-domain (1 agent sufficient) | Use `/enhance`, `/debug`, `/test`, or `/brainstorm` directly |
| Multiple valid architectures to choose | Run `/brainstorm` first → then orchestrate implementation |
| Task is too large to scope clearly | Run `/plan` first → then `/orchestrate` the plan phases |

---

## Usage Examples

```
/orchestrate add live gift animation with sound effect from scratch
/orchestrate full review of live chat module before release
/orchestrate refactor viewer profile bottom sheet to shared component
/orchestrate add offline support to video feed
/orchestrate security review of auth + token refresh flow
```
