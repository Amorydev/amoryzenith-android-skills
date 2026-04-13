# Antigravity Kit — Android Streaming

> AI Agent system for Android app development — FangTV (Kotlin + Jetpack Compose)

---

## 🤖 Agents (6)

| Agent | Role | Trigger Keywords | Skills |
|-------|------|-----------------|--------|
| `mobile-developer` | Expert Android: Compose, MVVM, Clean Arch | `android`, `compose`, `kotlin`, `screen`, `ui`, `viewmodel`, `state`, `navigation`, `hilt`, `flow`, `coroutine` | android-architecture, android-compose-patterns, android-testing, android-performance, android-navigation, android-local-data, android-networking, mobile-design |
| `project-planner` | Task breakdown, plan files, 4-phase workflow | `plan`, `build`, `create`, `implement`, `refactor` | brainstorming, plan-writing |
| `debugger` | Root cause analysis, crash investigation | `bug`, `crash`, `error`, `fix`, `not working`, `intermittent` | systematic-debugging |
| `security-auditor` | OWASP, auth, token, encryption review | `security`, `auth`, `token`, `encrypt`, `vulnerability` | clean-code |
| `test-engineer` | Unit tests, TDD, coverage | `test`, `coverage`, `unit test`, `mock`, `TDD`, `assert` | testing-patterns, tdd-workflow, code-review-checklist, android-testing |
| `explorer-agent` | Codebase discovery, architecture mapping | `explore`, `map`, `audit`, `analyze`, `where is`, `find` | architecture, systematic-debugging |

---

## 🔄 Workflows (7)

| Command | Purpose | When to Use |
|---------|---------|-------------|
| `/brainstorm` | Explore multiple solution options with trade-offs before implementing | Architectural decisions, unclear approach, multiple valid paths |
| `/plan` | Break task into verifiable, dependency-ordered steps — no code | Complex features (5+ files), multi-agent coordination needed |
| `/enhance` | Add or update features following MVVM + Clean Arch patterns | Clear feature request, known approach, ready to implement |
| `/orchestrate` | Coordinate 3+ specialist agents for complex end-to-end work | Full feature delivery, multi-domain review, large refactors |
| `/debug` | Systematic root cause investigation — 4-phase process | Bug reports, crashes, unexpected behavior, performance issues |
| `/test` | Generate and run tests via `test-engineer` agent | After implementation, TDD, coverage gaps, regression guard |
| `/status` | Snapshot of active plans, agent board, project health | Check progress, find blockers, decide next action |

---

## 🔀 Workflow Pipeline

> Use workflows in this order for best results:

```
Unclear approach?
    └─► /brainstorm → pick an option → continue below

Complex task (5+ files)?
    └─► /plan → approve plan → continue below

Implementation:
    └─► /enhance          (single agent, clear scope)
     or /orchestrate      (multi-agent, large scope)

After implementation:
    └─► /test             (generate + run tests)
     └─► /status          (verify health, confirm done)

Bug found at any point:
    └─► /debug            (root cause first, then fix)
```

---

## 📦 Skills Directory

| Skill | Owned By | Content |
|-------|----------|---------|
| `android-architecture` | `mobile-developer` | MVVM/MVI, BaseViewModelWithViewEffect, Hilt, SOLID, multi-module |
| `android-compose-patterns` | `mobile-developer` | Recomposition, side-effects, state hoisting, components |
| `android-navigation` | `mobile-developer` | Type-safe routes, NavGraph, deep links, back stack |
| `android-local-data` | `mobile-developer` | Room, DataStore, offline-first patterns |
| `android-networking` | `mobile-developer` | Retrofit, OkHttp, WebSocket, safeApiCall |
| `android-performance` | `mobile-developer` | UI jank, startup, memory, APK size, threading |
| `android-testing` | `test-engineer` | JUnit 5, MockK, Turbine, Compose UI tests |
| `mobile-design` | `mobile-developer` | Material 3, typography, layout, accessibility |
| `brainstorming` | `project-planner` | Socratic questioning, dynamic question generation |
| `plan-writing` | `project-planner` | Task structure, verification criteria, naming rules |
| `systematic-debugging` | `debugger` | 5 Whys, binary search debugging, hypothesis testing |
| `code-review-checklist` | `test-engineer` | Correctness, architecture, Compose, performance, security |
| `clean-code` | `security-auditor` | Naming, KDoc, Kotlin idioms, SOLID enforcement |
| `tdd-workflow` | `test-engineer` | Red-Green-Refactor cycle, test-first design |
| `testing-patterns` | `test-engineer` | AAA, coverage strategy, mocking boundaries |

---

## 🔗 Quick Reference

| I need to... | Use | Agent |
|-------------|-----|-------|
| Build a new UI screen | `/enhance` | `mobile-developer` |
| Debug a crash or bug | `/debug` | `debugger` |
| Write tests for a ViewModel | `/test` | `test-engineer` |
| Optimize slow rendering | `/enhance` + `android-performance` skill | `mobile-developer` |
| Plan a large feature | `/plan` | `project-planner` |
| Choose between architectures | `/brainstorm` | `project-planner` |
| Security review before release | `/orchestrate` | `security-auditor` |
| Explore unfamiliar codebase | via `explorer-agent` in `/orchestrate` | `explorer-agent` |
| Check current progress | `/status` | *(direct)* |

---

_Updated: 2026-04-13_
