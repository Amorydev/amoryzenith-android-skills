---
name: plan-writing
description: Structured task planning with clear breakdown, dependency identification, and verification criteria. Use when implementing features, refactoring, or multi-step tasks.
---

# Task Plan Writing

> Break it down. Be specific. Make it verifiable.

---

## Planning Principles

### 1. Small, focused tasks
- Each task takes 2-5 minutes
- One clear outcome per task
- Independently verifiable

### 2. Clear verification
- How do you know it's done?
- What can you check?
- What's the expected result?

### 3. Logical ordering
- Dependencies identified
- Parallel tasks when possible
- Critical path marked

### 4. Plan file naming
- File saved as `{task-slug}.md` in **project root**
- Name derived from task ("add auth" → `auth-feature.md`)

---

## Principles, NOT Templates!

> 🔴 **Do NOT use fixed templates. Each plan MUST fit the specific task.**

### Principle 1: Keep it SHORT

| ❌ Wrong | ✅ Right |
|---------|---------|
| 50 tasks with sub-sub-tasks | 5-10 clear tasks |
| List every tiny step | Only actionable items |
| Long descriptions | One line per task |

> **Rule:** If the plan is longer than 1 page, it's too long. Simplify.

### Principle 2: Be SPECIFIC, not generic

| ❌ Wrong | ✅ Right |
|---------|---------|
| "Setup project" | "Create module `feature/chat`" |
| "Add authentication" | "Create `LoginViewModel` with `LoginUseCase`" |
| "Style UI" | "Add Material3 theme to `LoginScreen`" |

### Principle 3: Content by task type

**NEW FEATURE:**
- Which files are affected?
- Which dependencies are needed?
- How to verify?

**BUG FIX:**
- What's the root cause?
- Which file/line needs fixing?
- How to test the fix?

### Principle 4: Simple verification

| ❌ Wrong | ✅ Right |
|---------|---------|
| "Verify component works correctly" | "Run app, tap button, see snackbar" |
| "Test API" | "Build project, run unit test, pass" |

---

## Plan Structure (Flexible!)

```markdown
# [Task Name]

## Objective
One sentence: What are we building/fixing?

## Tasks
- [ ] Task 1: [Specific action] → Verify: [How to check]
- [ ] Task 2: [Specific action] → Verify: [How to check]

## Done When
- [ ] [Primary success criteria]
```

> **That's it.** No fluff, no sub-sections unless truly needed.

---

## Best Practices

1. **Start with the objective** — What are we building/fixing?
2. **Maximum 10 tasks** — More than that, split the plan
3. **Every task is verifiable** — Clear "done" criteria
4. **Update as you work** — Mark `[x]` when completed
