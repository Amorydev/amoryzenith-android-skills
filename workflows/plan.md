---
description: Create a structured project plan before implementation. Activates the project-planner agent to break down complex tasks into verifiable, dependency-ordered steps. No code written — planning only.
---

# /plan — Project Planning Mode

$ARGUMENTS

---

## Rules

1. **NO CODE** — This command produces a plan file only, zero implementation
2. **Use `project-planner` agent** — Follow its full 4-Phase workflow
3. **Socratic Gate** — Ask clarifying questions before planning if requirements are unclear
4. **Dynamic naming** — Plan file name derived from task content, never generic
5. **Must produce a deliverable** — Exiting without a `{task-slug}.md` = failure
6. **No template-driven plans** — Every plan is tailored to the specific task

---

## Phase 0 — Classify the Request

Before engaging `project-planner`, determine the right mode from `$ARGUMENTS`:

| Signal in request | Mode | Action |
|-------------------|------|--------|
| "analyze", "find", "explain", "overview", "where is" | **SURVEY** | Research + report in chat — no plan file needed |
| "build", "add", "create", "implement", "refactor", "fix" | **PLANNING** | Activate `project-planner` → produce `{task-slug}.md` |
| Multiple valid architectures unclear | **BRAINSTORM FIRST** | Run `/brainstorm` → then `/plan` with chosen option |
| Task scope is trivial (<5 files, well-understood) | **SKIP PLAN** | Use `/enhance` directly — plan overhead not worth it |

---

## When to Use `/plan`

| Use `/plan` when... | Don't use `/plan` when... |
|---------------------|--------------------------|
| Task spans 5+ files | Task is a simple tweak (<5 files) |
| Multiple agents needed | Single agent can handle it in one pass |
| Dependencies between work items are non-trivial | Implementation order is obvious |
| Risk of breaking shared components | Change is isolated to one screen |
| New feature from scratch | Small enhancement to existing feature |

> When in doubt: if the task takes **more than ~30 min of implementation**, plan first.

---

## Task

Activate the `project-planner` agent with this context:

```
CONTEXT:
- User Request:  $ARGUMENTS
- Mode:          PLANNING ONLY — no code
- Output:        ./{task-slug}.md (project root, dynamic naming)

AGENT RULES:
1. Follow project-planner Context Loading Protocol (check for existing plan first)
2. Follow project-planner Phase 1: Analysis + Socratic Gate
3. Follow project-planner Phase 2: Create {task-slug}.md
4. Follow project-planner Phase 3: Solutioning (architecture contracts)
5. DO NOT write any code files
6. REPORT the exact file path of the plan created
```

---

## Plan File Structure

The `project-planner` agent will produce a plan file following this structure:

```markdown
# [Task Name]

## Objective
One sentence: what are we building/fixing and why?

## Affected Modules
- `feature/xxx` — what changes and why
- `common/base` — if shared code changes

## Tasks
- [ ] Task 1: [Specific action] → Agent: `mobile-developer`
      Verify: [Concrete check — e.g., "Build passes, tap X, see Y"]
- [ ] Task 2: [Specific action] → Agent: `mobile-developer`
      Verify: [Concrete check]
- [ ] Task 3: [Write tests] → Agent: `test-engineer`
      Verify: `./gradlew test` passes

## Dependencies
Task 2 depends on Task 1 (needs ViewModel before wiring UI)
Task 3 depends on Task 2 (tests exercise real implementation)

## Done When
- [ ] [Primary user-visible outcome]
- [ ] Build passes: `./gradlew assembleDebug`
- [ ] Lint clean: `./gradlew ktlintCheck`
- [ ] All tasks marked [x]
```

**Plan quality rules (from `plan-writing` skill):**

| Rule | ❌ Wrong | ✅ Right |
|------|---------|---------|
| Be specific | "Setup ViewModel" | "Create `LiveChatViewModel` extending `BaseViewModelWithViewEffect`" |
| Short tasks | 50 tasks with sub-tasks | 5–10 clear tasks, 2–10 min each |
| Concrete verify | "Verify it works" | "Run app, send message, see it appear in list" |
| Bounded scope | Multi-page plan | If >10 tasks → split into Phase A / Phase B plans |

---

## Expected Output

| Deliverable | Location | Required? |
|-------------|----------|-----------|
| Plan file | `./{task-slug}.md` (project root) | ✅ Mandatory |
| Task breakdown | Inside plan file | ✅ Mandatory |
| Agent assignments per task | Inside plan file | ✅ Mandatory |
| Dependency order | Inside plan file | ✅ Mandatory |
| Verification criteria per task | Inside plan file | ✅ Mandatory |
| Architectural contracts (Phase 3) | Inside plan file | ✅ If scope ≥ Medium |

---

## After Planning

```
✅ Plan created: ./{slug}.md

Review the plan, then:
- Approve → Start implementation with `/enhance` or `/orchestrate`
- Modify → Edit plan manually, then proceed
- Reject → Provide feedback, re-plan
```

### Next step based on scope

| Plan scope | Next command |
|-----------|-------------|
| Small (1 agent, < 5 files) | `/enhance [description]` |
| Medium / Large (multi-agent) | `/orchestrate [task name]` |
| Needs architecture decision first | `/brainstorm [architecture topic]` |

---

## File Naming Rules

| Request | Plan File |
|---------|-----------|
| `/plan add sticker bottom sheet` | `./sticker-bottomsheet.md` |
| `/plan fix poll animation` | `./poll-animation-fix.md` |
| `/plan refactor chat profile` | `./chat-profile-refactor.md` |
| `/plan add dark mode` | `./dark-mode.md` |
| `/plan offline support for video feed` | `./offline-video-feed.md` |

**Anti-patterns to avoid:**

| ❌ Bad Name | Why |
|------------|-----|
| `plan.md` | Generic — never allowed |
| `PLAN.md` | Generic — never allowed |
| `task.md` | Generic — never allowed |
| `feature.md` | Too vague |
| `fix-bug.md` | Not descriptive enough |

---

## Usage Examples

```
/plan add live gift animation with sound effect
/plan refactor viewer profile bottom sheet to shared component
/plan add offline caching for video feed
/plan fix navigation deep link not working on cold start
/plan add multi-step sticker purchase flow
/plan add skeleton loading to discovery screen
```
