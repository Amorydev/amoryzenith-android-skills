# Animation Best Practices

> **When to read:** Any task involving `animation`, `animate`, `transition`, `visibility`, `shimmer`, `motion`.

---

## Choosing the Right Animation API

| API | Use when | Example |
|-----|----------|---------|
| `animateXAsState` | Animate a single value based on state | Opacity, size, color, offset |
| `AnimatedVisibility` | Show/hide a composable with enter/exit | Action bar, FAB, overlays |
| `AnimatedContent` | Swap between different content | Loading → Content → Error |
| `Animatable` | Complex, gesture-driven, or sequenced animations | Drag transitions, custom paths |
| `rememberInfiniteTransition` | Infinite loop animations | Shimmer, pulsing, rotating |
| `updateTransition` | Animate multiple values tied to one state | Card expand/collapse (size + alpha + color) |
| `Crossfade` | Simple content swap with crossfade | Tab switching |

### Animation specs — which to use

| Spec | Behavior | Best for |
|------|----------|----------|
| `tween(durationMs)` | Fixed duration, easing curve | Most UI animations (fade, slide) |
| `spring(dampingRatio, stiffness)` | Physics-based, natural feel | Gestures, bounces, snaps |
| `snap()` | Instant, no animation | Resetting state |
| `keyframes {}` | Multi-step with timing control | Complex choreographed motion |
| `repeatable()` / `infiniteRepeatable()` | Looping | Loading indicators, shimmer |

---

## Common Patterns

### Single value animation

```kotlin
val alpha by animateFloatAsState(
    targetValue = if (isVisible) 1f else 0f,
    animationSpec = tween(durationMillis = 300),
    label = "content_alpha",
)

// Apply with graphicsLayer (GPU-accelerated)
Box(modifier = Modifier.graphicsLayer { this.alpha = alpha })
```

### Show/hide composable

```kotlin
AnimatedVisibility(
    visible = isVisible,
    enter = fadeIn(tween(200)) + slideInVertically(),
    exit = fadeOut(tween(150)) + slideOutVertically(),
) {
    ActionBarContent()
}
```

### Physics-based (bounce)

```kotlin
AnimatedVisibility(
    visible = isPaused,
    enter = scaleIn(
        animationSpec = spring(dampingRatio = Spring.DampingRatioMediumBouncy),
        initialScale = 1.5f,
    ),
    exit = scaleOut(tween(150)),
) {
    PauseIcon()
}
```

### Content swap (Loading → Content → Error)

```kotlin
AnimatedContent(
    targetState = uiState,
    transitionSpec = {
        fadeIn(tween(300)) togetherWith fadeOut(tween(200))
    },
    label = "content_state",
) { state ->
    when (state) {
        is UiState.Loading -> LoadingScreen()
        is UiState.Success -> ContentScreen(state.data)
        is UiState.Error -> ErrorScreen(state.message)
    }
}
```

### Gesture-driven (Animatable)

```kotlin
val progress = remember { Animatable(0f) }

LaunchedEffect(isOpen) {
    progress.animateTo(
        targetValue = if (isOpen) 1f else 0f,
        animationSpec = spring(stiffness = Spring.StiffnessLow),
    )
}

// Use progress.value for layout calculations
Box(
    modifier = Modifier.graphicsLayer {
        translationY = progress.value * maxOffset
    }
)
```

### Multiple values tied to one state (updateTransition)

```kotlin
val transition = updateTransition(targetState = isExpanded, label = "card_expand")

val cardHeight by transition.animateDp(
    transitionSpec = { spring(stiffness = Spring.StiffnessMedium) },
    label = "card_height",
) { expanded -> if (expanded) 200.dp else 80.dp }

val cardAlpha by transition.animateFloat(
    transitionSpec = { tween(300) },
    label = "card_alpha",
) { expanded -> if (expanded) 1f else 0.7f }
```

### Shimmer effect (Infinite)

```kotlin
fun Modifier.shimmerEffect(isLoading: Boolean = true): Modifier = composed {
    if (!isLoading) return@composed this

    val transition = rememberInfiniteTransition(label = "shimmer")
    val translateAnim by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1000f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 1200, easing = LinearEasing),
        ),
        label = "shimmer_translate",
    )

    background(
        brush = Brush.linearGradient(
            colors = listOf(
                Color.LightGray.copy(alpha = 0.6f),
                Color.LightGray.copy(alpha = 0.2f),
                Color.LightGray.copy(alpha = 0.6f),
            ),
            start = Offset(translateAnim - 500f, 0f),
            end = Offset(translateAnim, 0f),
        ),
    )
}
```

### Shared Element Transitions (Compose 2025+)

```kotlin
SharedTransitionLayout {
    AnimatedContent(targetState = showDetails, label = "shared_transition") { isDetails ->
        if (isDetails) {
            DetailScreen(
                modifier = Modifier.sharedElement(
                    state = rememberSharedContentState(key = "image_$itemId"),
                    animatedVisibilityScope = this@AnimatedContent,
                )
            )
        } else {
            ListItem(
                modifier = Modifier.sharedElement(
                    state = rememberSharedContentState(key = "image_$itemId"),
                    animatedVisibilityScope = this@AnimatedContent,
                )
            )
        }
    }
}
```

---

## Performance Rules

| ❌ NEVER | ✅ ALWAYS | Why |
|----------|----------|-----|
| Animate `width`/`height`/`padding` directly | Use `graphicsLayer { }` (GPU-accelerated) | Layout animations trigger full recomposition + measure |
| Skip `label` parameter | Always add `label` to every animation | Required for Compose tooling inspection |
| Animation > 500ms | Keep 200-300ms for UI, max 500ms for page transitions | Longer = sluggish feel |
| Animate during composition | Use `LaunchedEffect` or state-driven | Side effects in composition = bug |
| Ignore `reduceMotion` accessibility | Check `LocalReduceMotion` or disable animations | User may have motion sensitivity |
| Use `composed { }` for simple modifiers | Use `Modifier.Node` API (Compose 1.6+) for performance | `composed` creates new lambda per recomposition |

### graphicsLayer — what can be animated on GPU

```kotlin
Modifier.graphicsLayer {
    alpha = animatedAlpha          // ✅ GPU
    scaleX = animatedScale         // ✅ GPU
    scaleY = animatedScale         // ✅ GPU
    translationX = animatedOffsetX // ✅ GPU
    translationY = animatedOffsetY // ✅ GPU
    rotationZ = animatedRotation   // ✅ GPU
    shadowElevation = animatedElev // ✅ GPU
}
// ❌ These trigger layout: size, padding, offset (layout-based), width, height
```

---

## Accessibility — Reduce Motion

```kotlin
@Composable
fun AnimatedComponent(isVisible: Boolean) {
    // Respect user's motion preferences
    val reduceMotion = LocalReduceMotion.current

    AnimatedVisibility(
        visible = isVisible,
        enter = if (reduceMotion) EnterTransition.None else fadeIn(tween(300)),
        exit = if (reduceMotion) ExitTransition.None else fadeOut(tween(200)),
    ) {
        Content()
    }
}
```

---

## Decision Tree

```
What are you animating?
├── Single value (alpha, size, color)?
│   └── animateXAsState()
├── Show/hide a composable?
│   └── AnimatedVisibility()
├── Swap content (A → B)?
│   ├── Simple crossfade → Crossfade()
│   └── Custom transitions → AnimatedContent()
├── Multiple values from ONE state change?
│   └── updateTransition()
├── Gesture-driven or sequenced?
│   └── Animatable + LaunchedEffect
├── Infinite loop (shimmer, pulse)?
│   └── rememberInfiniteTransition()
└── Hero animation between screens?
    └── SharedTransitionLayout + sharedElement()
```

---

## Anti-Patterns

| ❌ Common AI Mistake | ✅ Correct | Why |
|----------------------|-----------|-----|
| `Modifier.size(animatedDp)` | `Modifier.graphicsLayer { scaleX = ... }` | Layout animation = expensive |
| `animateFloatAsState` without label | Always pass `label = "descriptive_name"` | Tooling can't inspect without label |
| `delay()` in animation | Use `animationSpec` with `delayMillis` | `delay()` blocks coroutine, not animation-aware |
| Hardcoded spring values | Use `Spring.DampingRatio*` / `Spring.Stiffness*` constants | Readable + consistent physics |
| `LaunchedEffect(Unit)` for state-driven animation | Use `animateXAsState` (automatic) | `LaunchedEffect(Unit)` won't re-trigger on state change |
| No `key` in `AnimatedContent` | Use `contentKey` to help Compose identify content | Wrong transitions between items |
