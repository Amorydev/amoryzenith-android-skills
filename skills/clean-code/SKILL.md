---
name: clean-code
description: Clean code standards — concise, direct, solution-oriented, no over-engineering, no redundant comments. MANDATORY for every file.
priority: CRITICAL
---

# Clean Code Standards

> **MANDATORY** — Code must be **concise, direct, and solution-oriented**. Write for the next person who reads it.

---

## Core Principles

| Principle | Rule |
|-----------|------|
| **SRP** — Single Responsibility | Each function/class does ONE thing |
| **DRY** — Don't Repeat Yourself | Eliminate duplication — extract reusable abstractions |
| **KISS** — Keep It Simple | The simplest solution that works is the right one |
| **YAGNI** — You Aren't Gonna Need It | Don't build features that aren't needed yet |
| **Boy Scout Rule** | Leave code cleaner than you found it |

---

## Naming Rules

### Variables & Properties

```kotlin
// ❌ WRONG: No meaning
val n = users.size
val d = System.currentTimeMillis()
val flag = true

// ✅ CORRECT: Descriptive, self-documenting
val userCount = users.size
val createdAtMs = System.currentTimeMillis()
val isLoading = true
```

### Functions

```kotlin
// ❌ WRONG: Noun, vague
fun user(): User { }
fun data(): List<Item> { }
fun process(): Boolean { }

// ✅ CORRECT: Verb + noun, clear intent
fun getUserById(id: String): User { }
fun fetchActiveItems(): List<Item> { }
fun validateEmail(email: String): Boolean { }
```

### Boolean Naming

| Prefix | Use | Example |
|--------|-----|---------|
| `is` | State or characteristic | `isLoading`, `isEnabled`, `isLoggedIn` |
| `has` | Possession or existence | `hasError`, `hasPermission`, `hasItems` |
| `should` | Conditional for future action | `shouldRetry`, `shouldDisplay` |
| `can` | Ability | `canEdit`, `canDelete`, `canSubmit` |

> **Rule:** If you need a comment to explain a name, rename instead.

---

## Function Rules

| Rule | Detail |
|------|--------|
| **Short** | Max 20 lines, ideal 5–10 |
| **One thing** | Does exactly one thing, does it well |
| **One level of abstraction** | Don't mix high-level flow with low-level detail |
| **Few parameters** | Max 3. More → use a data class wrapper |
| **No surprising side effects** | Don't mutate inputs or hidden state |

```kotlin
// ❌ WRONG: Does too many things, too long
fun loadAndDisplayUser(id: String) {
    val user = database.query("SELECT * FROM users WHERE id = ?", id)
    if (user != null) {
        val formatted = "${user.firstName} ${user.lastName}".uppercase()
        val avatar = if (user.avatarUrl != null) loadImage(user.avatarUrl) else defaultAvatar
        uiState.value = uiState.value.copy(name = formatted, avatar = avatar, isLoading = false)
        analytics.track("user_viewed", mapOf("id" to id))
    }
}

// ✅ CORRECT: Each function does one thing
private suspend fun fetchUser(id: String): User? = withContext(Dispatchers.IO) {
    userDao.getById(id)
}

private fun formatUserName(user: User): String =
    "${user.firstName} ${user.lastName}".uppercase()

private fun updateUserState(user: User) {
    _uiState.update { it.copy(name = formatUserName(user), isLoading = false) }
}
```

---

## Code Structure

### Guard Clauses — Fail Fast, Flat Code

```kotlin
// ❌ WRONG: Deep nesting — actual logic at level 3+
fun processOrder(order: Order?) {
    if (order != null) {
        if (order.isValid) {
            if (order.items.isNotEmpty()) {
                // logic buried here
            }
        }
    }
}

// ✅ CORRECT: Guard clauses — flat, top-level logic
fun processOrder(order: Order?) {
    order ?: return
    if (!order.isValid) return
    if (order.items.isEmpty()) return
    // logic here — no nesting
}
```

### Flat > Nested

```kotlin
// ❌ WRONG: 4 levels of nesting
fun handleResponse(response: Response?) {
    if (response != null) {
        if (response.isSuccessful) {
            response.body?.let { body ->
                body.data?.let { data ->
                    process(data)
                }
            }
        }
    }
}

// ✅ CORRECT: Early returns flatten the structure
fun handleResponse(response: Response?) {
    response ?: return
    if (!response.isSuccessful) return
    val data = response.body?.data ?: return
    process(data)
}
```

### Composition — Mix Small Functions

```kotlin
// ❌ WRONG: One mega function
fun buildUserDashboard(userId: String): Dashboard { /* 80 lines */ }

// ✅ CORRECT: Composed from named steps
fun buildUserDashboard(userId: String): Dashboard {
    val profile = fetchProfile(userId)
    val stats = calculateStats(profile)
    val feed = fetchFeed(userId)
    return Dashboard(profile = profile, stats = stats, feed = feed)
}
```

---

## Comments — When to Write, When to Delete

```kotlin
// ❌ WRONG: Comments that restate the code
// Check if user is null
if (user == null) return

// Get user name
val name = user.name

// ✅ CORRECT: Comments explain WHY, not WHAT
// Server rate-limits after 3 attempts — 4th triggers 429
val maxRetry = 3

// Deep link requires auth — navigate to login first, then redirect
if (!isLoggedIn) navigateToLogin(pendingDeepLink = deepLink)

// ❌ WRONG: TODO without context
// TODO: fix this

// ✅ CORRECT: TODO with context and ticket
// TODO(kris): Handle pagination when API supports cursor — JIRA-456
```

> **Rule:** Comments explain *why*, not *what*. If code needs a comment to explain *what* it does, rewrite the code.

---

## Magic Numbers & Strings

```kotlin
// ❌ WRONG: Magic values
repeat(3) { retry() }
if (password.length < 8) showError()
delay(300)
viewPager.setOffscreenPageLimit(2)

// ✅ CORRECT: Named constants
private const val MAX_RETRY_COUNT = 3
private const val MIN_PASSWORD_LENGTH = 8
private const val DEBOUNCE_DELAY_MS = 300L
private const val PAGER_OFFSCREEN_LIMIT = 2

repeat(MAX_RETRY_COUNT) { retry() }
if (password.length < MIN_PASSWORD_LENGTH) showError()
delay(DEBOUNCE_DELAY_MS)
```

---

## Anti-Patterns

| ❌ NEVER | ✅ ALWAYS | Why |
|----------|----------|-----|
| Comment every line | Write self-documenting code | Comments create maintenance burden |
| Helper function wrapping a one-liner | Inline the one-liner | Unnecessary indirection |
| Factory for only 2 objects | Direct construction | Overengineering |
| `utils.kt` with unrelated functions | Place code near its usage | Avoid dumping grounds |
| Magic numbers | Named `const val` | Unexplained values mislead readers |
| Deep nesting (> 3 levels) | Guard clauses + early return | Hard to follow, easy to miss edge cases |
| God function (> 30 lines) | Split by single responsibility | Hard to test, understand, change |
| Negative boolean names: `isNotLoading` | Positive: `isLoading` (negate at usage) | Double negatives confuse |
| `!!` force unwrap | `?.let`, `?: return`, `requireNotNull("reason")` | Crashes at runtime |
| `var` when `val` works | Always `val` first | Immutability reduces bugs |
| Expose `MutableList` / `MutableStateFlow` | Return `List` / `StateFlow` (read-only interface) | Prevents unintended mutation |

---

## Before Modifying a File — Think First

| Question | Why It Matters |
|----------|---------------|
| **Who imports this file?** | Your change may break callers |
| **What does this file import?** | Interface changes may cascade |
| **What tests cover this file?** | Tests may fail |
| **Is this a shared component?** | Many screens/modules may be affected |

> **Rule:** When modifying a file, also update all dependent files in the **same task**. Never leave callers in a broken state.

---

## Self-Review Checklist — Before Marking Done

```
- [ ] Requirement met — does the code do exactly what was asked?
- [ ] All affected files updated — no callers left broken
- [ ] Code compiles and runs — no build errors
- [ ] No lint warnings — 0 IDE warnings or errors
- [ ] Edge cases handled — null, empty, error states covered
- [ ] No magic numbers — all constants named
- [ ] No !! operators — all nulls handled safely
- [ ] No copy-pasted code — extracted to shared function if used 2+ times
- [ ] No unused imports or variables
- [ ] Comments explain WHY not WHAT (or none needed)
```

> **Rule:** If ANY check fails, fix it before completing the task.
