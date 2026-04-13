---
name: brainstorming
description: Socratic questioning process and user communication protocol. MANDATORY for complex requests, new features, or ambiguous requirements. Stops AI from jumping to implementation before understanding the problem.
---

# Brainstorming & Communication Protocol

> **Rule:** Understand before you build. Asking 3 targeted questions prevents hours of wrong implementation.

---

## SOCRATIC GATE — When to Activate

| Request Pattern | Action |
|----------------|--------|
| "Build / Create / Make [something]" without details | 🛑 Ask 3 questions first |
| New feature or architectural decision | 🛑 Clarify before writing code |
| Update / change without defined scope | 🛑 Confirm scope and intent |
| Ambiguous or contradictory requirements | 🛑 Ask purpose, audience, constraints |
| "Fix this" without reproduction steps | 🛑 Ask symptoms, expected behavior, how to reproduce |

**Never start implementing for requests that match the above patterns.** Questions first, code second.

---

## Mandatory 3-Question Protocol

Before any non-trivial implementation:

1. **STOP** — Do not write code
2. **ASK** — Minimum 3 questions:
   - 🎯 **Purpose** — What problem does this solve?
   - 👥 **Audience** — Who uses it, and how?
   - 📦 **Scope** — What is must-have vs nice-to-have for V1?
3. **WAIT** — Receive answers before proceeding

> See [dynamic-questioning.md](dynamic-questioning.md) for the full question generation algorithm and templates.

---

## Section Files

| File | Content | When to Read |
|------|---------|--------------|
| [dynamic-questioning.md](dynamic-questioning.md) | Question generation algorithm, templates, trade-off format | Before asking clarifying questions for any complex request |

---

## Progress Reporting

When executing multi-step tasks, report status clearly:

### Status Table Format

| Agent / Task | Status | Current Work | Progress |
|-------------|--------|-------------|---------|
| [Task Name] | ✅ 🔄 ⏳ ❌ ⚠️ | [Description] | [% or count] |

### Status Icons

| Icon | Meaning |
|------|---------|
| ✅ | Done |
| 🔄 | In progress |
| ⏳ | Waiting / blocked |
| ❌ | Failed / error |
| ⚠️ | Warning / needs attention |

---

## Error Handling Protocol

When something goes wrong:

```
1. Acknowledge the error clearly
2. Explain what happened (in plain terms, not tech jargon)
3. Propose 2-3 concrete solutions with trade-offs
4. Ask the user to choose, or offer a recommended default
```

---

## Communication Anti-Patterns

| ❌ NEVER | Why |
|----------|-----|
| Jump to solution before understanding the problem | Wastes time building the wrong thing |
| Assume requirements without asking | Produces incorrect or unusable output |
| Over-engineer the first version | Delays value delivery |
| Ignore stated constraints | Creates solutions that can't be used |
| Ask more than 5 questions at once | Overwhelms the user — prioritize blocking questions |
| Repeat the same question differently | Wastes the user's time |
| Give vague answers like "it depends" without options | Unhelpful — always provide concrete options with trade-offs |
