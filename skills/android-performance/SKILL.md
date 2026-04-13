---
name: android-performance
description: Android performance optimization — ANR, jank, startup time, memory leaks, APK size, Baseline Profiles, coroutine threading. Read when the app is slow, laggy, crashing, or needs optimization.
---

# Android Performance

> **Philosophy:** Measure first, optimize after. Never guess — use Profiler. Fix the biggest bottleneck, not what looks suspicious.

---

## AI ANTI-PATTERNS — Read Before Writing Code

| ❌ AI Common Mistake | ✅ Correct |
|----------------------|------------|
| Blocking I/O on Main thread | `Dispatchers.IO` for all network / disk ops |
| Init all SDKs in `Application.onCreate()` | Lazy init — init only when first needed |
| Activity/Fragment reference in ViewModel | ViewModel holds only domain/data dependencies |
| `lifecycleScope.launch { flow.collect {} }` | `collectAsStateWithLifecycle()` |
| Heavy computation inside composable body | `remember(key) {}` or move to ViewModel |
| `List<T>` in UiState | `ImmutableList<T>` + `@Immutable` |
| `LazyColumn` items without `key` | `key = { it.id }` — always |
| Animate `width`/`height` directly | `Modifier.graphicsLayer {}` — GPU accelerated |

---

## Key Metrics — Targets

| Metric | Target | Tool |
|--------|--------|------|
| **Cold Start** | < 500ms | Macrobenchmark, Profiler |
| **Warm Start** | < 300ms | Macrobenchmark |
| **Frame Render** | < 16ms (60fps) / < 11ms (90fps) | GPU Profiler, Systrace |
| **ANR** | 0% | Play Console Vitals |
| **Memory (no leak)** | Stable over time | LeakCanary, Memory Profiler |
| **APK Size** | As small as possible | APK Analyzer, AAB |

---

## Section Files — Read only the section relevant to your task

| File | Content | Keywords |
|------|---------|----------|
| [startup.md](startup.md) | Cold start, Application.onCreate, lazy init, Baseline Profiles, Startup Tracing | `startup`, `cold start`, `slow launch`, `Application`, `Baseline Profile`, `tracing` |
| [ui-jank.md](ui-jank.md) | Frame drop, recomposition, graphicsLayer, LazyColumn jank, Layout Inspector | `jank`, `lag`, `frame drop`, `recompose`, `smooth`, `slow scroll`, `animation` |
| [memory.md](memory.md) | Memory leaks, LeakCanary, ViewModel leaks, Flow lifecycle, bitmap | `memory`, `leak`, `OOM`, `LeakCanary`, `Activity reference`, `ViewModel`, `bitmap` |
| [threading.md](threading.md) | Coroutine dispatchers, ANR, Main thread safety, background work | `ANR`, `Main thread`, `Dispatchers`, `coroutine`, `background`, `blocking`, `IO` |
| [apk-size.md](apk-size.md) | R8, ProGuard, shrink resources, AAB, WebP, APK Analyzer | `APK size`, `R8`, `ProGuard`, `minify`, `shrink`, `AAB`, `bundle` |

---

## PERFORMANCE CHECKPOINT

```
Before shipping — verify:

Measure first:
- [ ] Profiled with Android Studio Profiler (CPU / Memory / Frame)
- [ ] Tested on a low-end device (not just flagship emulator)
- [ ] Identified the single biggest bottleneck before optimizing

Startup:
- [ ] No blocking I/O in Application.onCreate()
- [ ] Heavy SDKs use lazy init
- [ ] Baseline Profile generated for release build

UI / Compose:
- [ ] LazyColumn / LazyRow items have key = { it.id }
- [ ] UiState is @Immutable with ImmutableList fields
- [ ] No heavy computation in composable body — use remember(key) {}
- [ ] Animations use graphicsLayer {} not layout params

Memory:
- [ ] LeakCanary shows 0 leaks in debug build
- [ ] ViewModel holds no Activity / Fragment / View references
- [ ] All listeners cleaned up in DisposableEffect { onDispose {} }
- [ ] collectAsStateWithLifecycle() used (not collectAsState())

Threading:
- [ ] All network/disk calls on Dispatchers.IO
- [ ] Main thread has 0 blocking calls
- [ ] WorkManager for deferrable background tasks

APK:
- [ ] isMinifyEnabled = true for release
- [ ] isShrinkResources = true for release
- [ ] Publishing AAB (not APK) to Play Store
```
