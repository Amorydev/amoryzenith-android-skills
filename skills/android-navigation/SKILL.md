---
name: android-navigation
description: Navigation patterns for Android — multi-module nav graphs, type-safe routes, transitions, deep links, back stack management. Read when designing or modifying navigation for any Android feature.
---

# Android Navigation Patterns

> **Philosophy:** Each feature module owns and defines its own NavGraph. `AppNavHost` in the app module composes them all. NavController is never passed deep into composables — use lambda callbacks instead.

---

## AI ANTI-PATTERNS — Read Before Writing Code

| ❌ AI Common Mistake | ✅ Correct |
|----------------------|------------|
| Pass `NavController` into sub-composables | Pass navigation as lambda: `onNavigateTo: () -> Unit` |
| String route literals inline `"home/detail"` | Define in `DestinationRoute` const or `@Serializable` class |
| `navController.navigate()` in ViewModel | Emit `NavigateTo` effect, handle in Screen composable |
| Missing `launchSingleTop = true` for bottom tabs | Always set on tab navigation |
| Missing `restoreState = true` for bottom tabs | Always set — preserves scroll position on tab switch |
| No transition config for a composable | Explicitly define enter/exit/pop transitions |
| Pass complex objects as nav args via string | Use `@Serializable` data class route (type-safe) |
| Forget to `popBackStack()` after result | Always clean up SavedStateHandle after consuming |

---

## Section Files — Read only the section relevant to your task

| File | Content | Keywords |
|------|---------|----------|
| [routes.md](routes.md) | String routes, typesafe `@Serializable` routes, route naming rules | `route`, `DestinationRoute`, `@Serializable`, `data object`, `data class`, `argument` |
| [nav-graph.md](nav-graph.md) | NavGraphBuilder extensions, nested graphs, AppNavHost assembly | `NavGraphBuilder`, `NavHost`, `navigation()`, `composable()`, `addGraph`, `nested` |
| [nav-patterns.md](nav-patterns.md) | Cross-feature navigation, back-stack result, ViewModel scope, bottom nav | `navigate`, `popBackStack`, `SavedStateHandle`, `result`, `bottom navigation`, `tab` |
| [transitions.md](transitions.md) | Enter/exit animations, tab transitions, push transitions, shared elements | `enterTransition`, `exitTransition`, `slideIn`, `fadeIn`, `EnterTransition.None` |
| [deep-links.md](deep-links.md) | Deep link setup, manifest, parsing, navigation after auth check | `deepLink`, `Uri`, `intent-filter`, `DeepLink`, `navigateTo` |

---

## NAVIGATION CHECKPOINT

```
Before submitting any navigation code, verify:

- [ ] Route defined in DestinationRoute const or @Serializable class/object
- [ ] NavGraphBuilder extension defined inside feature module (not app module)
- [ ] NavController NOT passed into sub-composables — use lambda callbacks
- [ ] Transitions configured: None for tabs, slide/fade for push navigation
- [ ] Bottom nav: launchSingleTop = true + restoreState = true + saveState = true
- [ ] Type-safe @Serializable route used when passing parameters
- [ ] Cross-feature navigation via lambda callback, not direct NavController call
- [ ] SavedStateHandle result consumed and removed after reading
- [ ] Deep link: manifest intent-filter + navDeepLink() registration in composable
- [ ] ViewModel navigation: emit Effect.NavigateTo, handle in LaunchedEffect
```
