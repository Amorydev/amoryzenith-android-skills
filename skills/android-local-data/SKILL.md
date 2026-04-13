---
name: android-local-data
description: Patterns for local data storage on Android — Room Database, DataStore Preferences, offline-first strategy. Read when working with local persistence, caching, or offline support.
---

# Android Local Data

> **Philosophy:** Offline-first — the app must work smoothly even without network. Local data is a smart cache, not just a database dump. **Room DB is the single source of truth; UI always reads from DB, never directly from the API.**

---

## AI ANTI-PATTERNS — Read Before Writing Code

| ❌ AI Common Mistake | ✅ Correct |
|----------------------|------------|
| Room query on Main thread | Use `suspend fun` or `Flow<T>` |
| `SharedPreferences` | `DataStore<Preferences>` (thread-safe, Flow-based) |
| Entity class used directly as UI model | Map Entity → Domain model → UiModel |
| Store JSON string in a Room column | Use `@TypeConverter` or a separate relation table |
| `fallbackToDestructiveMigration()` in production | Write explicit `Migration` objects |
| Read DataStore synchronously `.first()` blocking | Collect as `Flow` or `collectAsStateWithLifecycle()` |
| Emit API data directly to UI | Write to DB first, UI observes DB (single source of truth) |
| Store sensitive data (token) in plain DataStore | Use `EncryptedSharedPreferences` or Android Keystore |

---

## Decision Table — Which Tool to Use?

| Need | Tool | Example |
|------|------|---------|
| Simple key-value (primitives) | **DataStore Preferences** | Theme, language, first-launch flag |
| Structured typed object | **Proto DataStore** | Complex user preferences |
| Relational / queryable data | **Room Database** | Content list cache, chat history, favorites |
| Large files (image, video) | **File Storage** | Downloaded media |
| Short-lived in-memory cache | **Memory cache (Map / LRU)** | API response within session |

---

## Section Files — Read only the section relevant to your task

| File | Content | Keywords |
|------|---------|----------|
| [room.md](room.md) | Entity, DAO, Database, Migration, TypeConverter, relations | `Room`, `Entity`, `DAO`, `@Query`, `@Insert`, `@Transaction`, `Migration`, `database` |
| [datastore.md](datastore.md) | DataStore Preferences, Proto DataStore, keys, Flow | `DataStore`, `Preferences`, `key-value`, `settings`, `token`, `theme`, `first launch` |
| [offline-first.md](offline-first.md) | NetworkBoundResource, single source of truth, cache strategy | `offline`, `cache`, `network`, `sync`, `Resource`, `Loading`, `Error`, `NetworkBoundResource` |

---

## LOCAL DATA CHECKPOINT

```
Before submitting any local data code, verify:

- [ ] Correct tool: DataStore (key-value) vs Room (relational/queryable)
- [ ] Room queries use suspend fun or Flow — never blocking Main thread
- [ ] Entity ≠ Domain model — mapper exists (Entity.toDomain(), Domain.toEntity())
- [ ] DataStore reads via Flow, not .first() in composition
- [ ] Offline-first: show cache first, fetch API after, write to DB, UI reads DB
- [ ] Sensitive data (token, secret) in EncryptedSharedPreferences / Keystore
- [ ] Room production: explicit Migration objects, not fallbackToDestructiveMigration()
- [ ] @Transaction for multi-step DB operations (replaceAll = deleteAll + insertAll)
- [ ] DAO functions returning Flow for observable queries
- [ ] exportSchema = true in @Database for migration tracking
```
