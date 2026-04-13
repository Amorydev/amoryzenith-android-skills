# Modifier & Image Loading

> **When to read:** Any task involving `modifier`, `clickable`, `padding`, `clip`, `background`, `image`, `AsyncImage`, `Coil`, `avatar`, `thumbnail`, `theme`, `sizeDp`, `sizeSp`, `color`, `shimmer`.

---

## Modifier — Order MATTERS

```kotlin
// ❌ clickable then padding → small touch area (padding is outside the hit-test)
Modifier.clickable { }.padding(16.dp)

// ✅ padding then clickable → large touch area (padding expands hit-test)
Modifier.padding(16.dp).clickable { }
```

### Recommended Order (copy template)

```kotlin
Modifier
    .fillMaxWidth()                                    // 1. Size / layout
    .padding(horizontal = 16.sizeDp())                 // 2. Outer spacing (margin-like)
    .clip(RoundedCornerShape(12.sizeDp()))             // 3. Shape (must before background)
    .background(MaterialTheme.colorScheme.surface)     // 4. Background / border
    .debounceClickable { }                             // 5. Interaction (inside clip)
    .padding(16.sizeDp())                             // 6. Content padding (inner)
```

### Modifier Order Rules — Table

| # | Category | Examples | Rule |
|---|----------|----------|------|
| 1 | **Size** | `fillMaxWidth`, `size`, `height`, `aspectRatio` | Define space first |
| 2 | **Outer padding** | `padding(horizontal=16)` | Space *outside* the component |
| 3 | **Shape** | `clip(RoundedCornerShape(...))` | Before background or the corners won't clip |
| 4 | **Visual** | `background`, `border`, `shadow` | Applied *inside* the clipped shape |
| 5 | **Interaction** | `clickable`, `debounceClickable`, `pointerInput` | Inside clip → ripple is clipped correctly |
| 6 | **Content padding** | `padding(16.dp)` | Space *inside* the component for children |

> ⚠️ `clip()` before `clickable` → ripple respects shape. `clickable` before `clip` → rectangular ripple leaks outside.

---

## Custom Modifiers — Project Catalogue

```kotlin
// Debounced click — 300ms default, prevents double-tap
fun Modifier.debounceClickable(
    debounceInterval: Long = 300,
    onClick: () -> Unit,
) = composed { /* ... */ }

// Shimmer loading skeleton (use shimmerEffect(loading = isLoading))
fun Modifier.shimmerEffect(
    loading: Boolean = true,
    shape: Shape = RectangleShape,
) = composed { /* ... */ }

// Safe clickable with global/local cooldown tag
fun Modifier.safetyClickable(
    tag: String = "global",
    onClick: () -> Unit,
) = /* ... */

// Dark gradient overlay (use on video thumbnails)
fun Modifier.dimDarkenOverlay() = composed { /* gradient overlay */ }
```

### Usage Examples

```kotlin
// Shimmer skeleton while loading
Box(
    modifier = Modifier
        .fillMaxWidth()
        .height(120.sizeDp())
        .clip(RoundedCornerShape(12.sizeDp()))
        .shimmerEffect(loading = isLoading),
)

// Debounce click on card
ItemCard(
    modifier = Modifier
        .fillMaxWidth()
        .clip(RoundedCornerShape(12.sizeDp()))
        .debounceClickable { onItemClick(item) },
)
```

---

## Theme

### Colors — Never Hardcode

```kotlin
// ❌ Hardcoded color
Text(color = Color(0xFFFFFFFF))
Box(modifier = Modifier.background(Color.Black))

// ✅ MaterialTheme
Text(color = MaterialTheme.colorScheme.onSurface)
Text(style = MaterialTheme.typography.bodyLarge)
Box(modifier = Modifier.background(MaterialTheme.colorScheme.surface))
```

### Sizing — `sizeDp()` / `sizeSp()`

> All pixel values through `sizeDp()` for density-adaptive sizing. Never use raw `.dp` for layout intent.

```kotlin
Modifier.size(24.sizeDp())          // Icon size
Modifier.padding(16.sizeDp())       // Spacing
Modifier.height(48.sizeDp())        // Component height
Text(fontSize = 14.sizeSp())        // Adaptive font size
Text(lineHeight = 20.sizeSp())
```

### Color / Typography Quick Reference

| Use case | Token |
|----------|-------|
| Primary text | `MaterialTheme.colorScheme.onSurface` |
| Secondary text | `MaterialTheme.colorScheme.onSurfaceVariant` |
| Background | `MaterialTheme.colorScheme.surface` |
| Card background | `MaterialTheme.colorScheme.surfaceVariant` |
| Primary action | `MaterialTheme.colorScheme.primary` |
| Error | `MaterialTheme.colorScheme.error` |
| Heading | `MaterialTheme.typography.titleLarge` |
| Body | `MaterialTheme.typography.bodyMedium` |
| Caption | `MaterialTheme.typography.labelSmall` |

---

## Image Loading — Coil

### Standard AsyncImage Pattern

```kotlin
AsyncImage(
    model = ImageRequest.Builder(LocalContext.current)
        .data(imageUrl)
        .crossfade(true)
        .build(),
    contentDescription = stringResource(R.string.image_description),
    modifier = Modifier
        .fillMaxWidth()
        .aspectRatio(16f / 9f)
        .clip(RoundedCornerShape(8.sizeDp())),
    contentScale = ContentScale.Crop,
    placeholder = painterResource(R.drawable.placeholder),
    error = painterResource(R.drawable.error_placeholder),
)
```

### Avatar / Circle Image

```kotlin
AsyncImage(
    model = ImageRequest.Builder(LocalContext.current)
        .data(userAvatarUrl)
        .crossfade(true)
        .transformations(CircleCropTransformation())   // Coil transform
        .build(),
    contentDescription = stringResource(R.string.avatar_description),
    modifier = Modifier
        .size(40.sizeDp())
        .clip(CircleShape),                           // Or clip instead of transform
    contentScale = ContentScale.Crop,
    placeholder = painterResource(R.drawable.ic_avatar_placeholder),
    error = painterResource(R.drawable.ic_avatar_placeholder),
)
```

### Thumbnail with Shimmer Skeleton

```kotlin
Box(
    modifier = Modifier
        .fillMaxWidth()
        .aspectRatio(16f / 9f)
        .clip(RoundedCornerShape(8.sizeDp())),
) {
    // Show shimmer while loading
    if (isLoading) {
        Box(modifier = Modifier.fillMaxSize().shimmerEffect())
    } else {
        AsyncImage(
            model = imageUrl,
            contentDescription = null,
            modifier = Modifier.fillMaxSize(),
            contentScale = ContentScale.Crop,
        )
    }
}
```

### AsyncImage with SubcomposeAsyncImage (Fine-grained states)

```kotlin
SubcomposeAsyncImage(
    model = ImageRequest.Builder(LocalContext.current)
        .data(imageUrl)
        .crossfade(true)
        .build(),
    contentDescription = null,
    modifier = Modifier
        .fillMaxWidth()
        .aspectRatio(16f / 9f)
        .clip(RoundedCornerShape(8.sizeDp())),
) {
    val state = painter.state
    when {
        state is AsyncImagePainter.State.Loading -> {
            Box(modifier = Modifier.fillMaxSize().shimmerEffect())
        }
        state is AsyncImagePainter.State.Error -> {
            Box(
                modifier = Modifier.fillMaxSize().background(MaterialTheme.colorScheme.surfaceVariant),
                contentAlignment = Alignment.Center,
            ) {
                Icon(
                    imageVector = Icons.Default.BrokenImage,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }
        else -> SubcomposeAsyncImageContent()
    }
}
```

---

## Image Anti-Patterns Table

| ❌ NEVER | ✅ ALWAYS | Why |
|----------|----------|-----|
| `Image(bitmap = BitmapFactory.decodeFile(...))` in Composable | `AsyncImage` with Coil | Coil handles caching, thread, lifecycle |
| Raw `.dp` for image size | `.sizeDp()` | Density-adaptive |
| `contentDescription = null` for meaningful images | Provide a real description | Accessibility |
| `contentDescription = null` for decorative icons | Explicitly `null` is OK | But must be intentional |
| No `placeholder` | Always set `placeholder` | Prevents layout jump / empty flash |
| No `error` drawable | Always set `error` fallback | Graceful degradation on network fail |
| `CircleCropTransformation` + `clip(CircleShape)` together | Pick one | Double-clipping = wasted work |
| Hardcode `Color(0xFF...)` overlay on image | `dimDarkenOverlay()` modifier | Consistent, reusable |
| Load full-res image for thumbnail | Use `.size(width, height)` in `ImageRequest` | Memory & performance |

### Image Request — Size Optimization

```kotlin
AsyncImage(
    model = ImageRequest.Builder(LocalContext.current)
        .data(imageUrl)
        .size(200, 200)          // Downsample to target size
        .crossfade(true)
        .memoryCachePolicy(CachePolicy.ENABLED)
        .diskCachePolicy(CachePolicy.ENABLED)
        .build(),
    contentDescription = null,
    modifier = Modifier.size(100.sizeDp()),
    contentScale = ContentScale.Crop,
)
```

---

## Decision Tree

```
Need to display an image?
├── Static resource (bundled in APK)
│   └── Image(painter = painterResource(R.drawable.xxx))
│
└── Remote URL / dynamic path
    ├── Simple display → AsyncImage (standard pattern)
    ├── Need shimmer / custom loading state → SubcomposeAsyncImage
    ├── Avatar / circle → AsyncImage + clip(CircleShape)
    └── Thumbnail grid → AsyncImage + .size() in ImageRequest (downsample)

Modifier order issue?
└── Remember: SIZE → OUTER PADDING → CLIP → BACKGROUND → INTERACTION → CONTENT PADDING
```
