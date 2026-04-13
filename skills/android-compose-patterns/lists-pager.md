# LazyColumn / LazyRow / Pager

> **When to read:** Any task involving `list`, `LazyColumn`, `LazyRow`, `Grid`, `Pager`, `pagination`, `scroll`, `snap`, `key`.

---

## Choosing the Right List Component

| Component | Use when | Key consideration |
|-----------|----------|-------------------|
| `LazyColumn` | Vertical scrolling list (most common) | Always provide `key` |
| `LazyRow` | Horizontal scrolling list | Always provide `key` |
| `LazyVerticalGrid` | Grid layout (2+ columns) | `GridCells.Fixed(n)` or `Adaptive(minSize)` |
| `LazyVerticalStaggeredGrid` | Masonry / Pinterest-style | Variable-height items |
| `Column` / `Row` (non-lazy) | ≤ 10 fixed items | All items compose at once |
| `VerticalPager` | Full-screen swipe (TikTok-style) | Snap to page |
| `HorizontalPager` | Tab content, image carousel | Snap to page |

---

## LazyColumn — Standard Pattern

```kotlin
@Composable
fun ItemList(
    items: ImmutableList<Item>,
    onAction: (ListAction) -> Unit,
    modifier: Modifier = Modifier,
) {
    val listState = rememberLazyListState()

    LazyColumn(
        state = listState,
        contentPadding = PaddingValues(vertical = 8.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
        modifier = modifier,
    ) {
        items(
            items = items,
            key = { it.id },  // 🔴 MANDATORY: stable unique key
        ) { item ->
            ItemCard(
                item = item,
                onAction = onAction,
                modifier = Modifier.animateItem(), // animate add/remove/reorder
            )
        }
    }
}
```

### Headers + mixed content

```kotlin
LazyColumn {
    // Header (single item, not lazy-iterated)
    item(key = "header") {
        HeaderSection(title = stringResource(R.string.home_title))
    }

    // Section with sticky header
    stickyHeader(key = "section_popular") {
        SectionHeader(title = "Popular")
    }

    // Items
    items(
        items = popularItems,
        key = { "popular_${it.id}" },  // prefix to avoid key collision
    ) { item ->
        ItemCard(item = item)
    }

    // Footer / Load more indicator
    if (isLoadingMore) {
        item(key = "loading_footer") {
            LoadingIndicator(modifier = Modifier.fillMaxWidth())
        }
    }
}
```

### Pagination (infinite scroll)

```kotlin
@Composable
fun PaginatedList(
    items: ImmutableList<Item>,
    isLoadingMore: Boolean,
    onLoadMore: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val listState = rememberLazyListState()

    // Trigger load more when near the end
    LaunchedEffect(listState) {
        snapshotFlow {
            val lastVisibleIndex = listState.layoutInfo.visibleItemsInfo.lastOrNull()?.index ?: 0
            val totalItems = listState.layoutInfo.totalItemsCount
            lastVisibleIndex to totalItems
        }
        .distinctUntilChanged()
        .collect { (lastVisible, total) ->
            if (lastVisible >= total - 3 && !isLoadingMore) { // 3 items before end
                onLoadMore()
            }
        }
    }

    LazyColumn(state = listState, modifier = modifier) {
        items(items = items, key = { it.id }) { item ->
            ItemCard(item = item)
        }
        if (isLoadingMore) {
            item(key = "loader") { LoadingIndicator() }
        }
    }
}
```

### Scroll-to-top / scroll-to-position

```kotlin
val listState = rememberLazyListState()
val coroutineScope = rememberCoroutineScope()

// Scroll to top with animation
Button(onClick = {
    coroutineScope.launch {
        listState.animateScrollToItem(index = 0)
    }
}) { Text("Scroll to Top") }

// Show "scroll to top" FAB when scrolled down
val showScrollToTop by remember {
    derivedStateOf { listState.firstVisibleItemIndex > 5 }
}
```

---

## LazyVerticalGrid

```kotlin
LazyVerticalGrid(
    columns = GridCells.Adaptive(minSize = 150.dp), // or GridCells.Fixed(2)
    contentPadding = PaddingValues(8.dp),
    horizontalArrangement = Arrangement.spacedBy(8.dp),
    verticalArrangement = Arrangement.spacedBy(8.dp),
) {
    items(
        items = gridItems,
        key = { it.id },
    ) { item ->
        GridCard(item = item)
    }
}
```

---

## VerticalPager — TikTok-style

```kotlin
@Composable
fun VideoFeedPager(
    items: ImmutableList<VideoContent>,
    onAction: (FeedAction) -> Unit,
    modifier: Modifier = Modifier,
) {
    val pagerState = rememberPagerState(
        initialPage = 0,
        pageCount = { items.size },
    )

    VerticalPager(
        state = pagerState,
        flingBehavior = PagerDefaults.flingBehavior(
            state = pagerState,
            snapAnimationSpec = spring(stiffness = 5000f), // TikTok snap feel
        ),
        key = { items.getOrNull(it)?.id ?: it },
        beyondViewportPageCount = 1, // pre-load 1 page ahead
        modifier = modifier,
    ) { page ->
        items.getOrNull(page)?.let { content ->
            VideoPlayerItem(
                content = content,
                isCurrentPage = pagerState.settledPage == page,
            )
        }
    }
}
```

### Page change detection

```kotlin
// Track settled page changes
LaunchedEffect(pagerState) {
    snapshotFlow { pagerState.settledPage }
        .distinctUntilChanged()
        .collect { page ->
            onPageChanged(page)
            // Load more when reaching near end
            if (page >= items.size - 2) {
                onLoadMore()
            }
        }
}
```

### Pager state for UI effects

```kotlin
// Detect user dragging (e.g., dim UI while swiping)
val isDragging by pagerState.interactionSource.collectIsDraggedAsState()

val contentAlpha by remember {
    derivedStateOf {
        if (pagerState.isScrollInProgress && isDragging) 0.5f else 1f
    }
}

// Current page offset for parallax/transition effects
val pageOffset = pagerState.currentPageOffsetFraction
```

---

## HorizontalPager + TabRow

```kotlin
@Composable
fun TabbedContent(
    tabs: ImmutableList<TabItem>,
    modifier: Modifier = Modifier,
) {
    val pagerState = rememberPagerState(pageCount = { tabs.size })
    val coroutineScope = rememberCoroutineScope()

    Column(modifier = modifier) {
        // Tab row synced with pager
        ScrollableTabRow(
            selectedTabIndex = pagerState.currentPage,
            edgePadding = 0.dp,
        ) {
            tabs.forEachIndexed { index, tab ->
                Tab(
                    selected = pagerState.currentPage == index,
                    onClick = {
                        coroutineScope.launch {
                            pagerState.animateScrollToPage(index)
                        }
                    },
                    text = { Text(tab.title) },
                )
            }
        }

        // Pager content
        HorizontalPager(
            state = pagerState,
            key = { tabs[it].id },
        ) { page ->
            tabs[page].content()
        }
    }
}
```

---

## Performance Rules

| ❌ NEVER | ✅ ALWAYS | Why |
|----------|----------|-----|
| `items(list)` without key | `items(list, key = { it.id })` | Without key → full list recomposition on any change |
| `ScrollView { Column { } }` for long lists | `LazyColumn` | ScrollView composes ALL items at once = OOM |
| Nested `LazyColumn` inside `LazyColumn` | Use `item {}` for headers + flat structure | Nested lazy layouts throw exception |
| Heavy computation in `items {}` lambda | Extract to separate `@Composable` | Keeps composition fast |
| `items(items.size)` with index | `items(items = items, key = { it.id })` | Type-safe, keyed |
| `MutableList` as items param | `ImmutableList` from kotlinx.collections | Mutable → Compose can't skip recomposition |
| Fetch data in `items {}` block | Fetch in ViewModel, pass result as state | Side-effects in composition = bug |
| Missing `contentType` | `items(..., contentType = { it.type })` | Helps Compose reuse compositions for same types |

### contentType for mixed lists

```kotlin
LazyColumn {
    items(
        items = feedItems,
        key = { it.id },
        contentType = { it.type }, // "header", "post", "ad" etc.
    ) { item ->
        when (item) {
            is FeedItem.Header -> HeaderRow(item)
            is FeedItem.Post -> PostCard(item)
            is FeedItem.Ad -> AdBanner(item)
        }
    }
}
```

---

## Decision Tree

```
How many items?
├── ≤ 10 fixed → Column / Row (non-lazy)
├── 10+ scrollable
│   ├── Vertical list → LazyColumn
│   ├── Horizontal list → LazyRow  
│   ├── Grid → LazyVerticalGrid
│   └── Masonry → LazyVerticalStaggeredGrid
└── Full-screen pages (swipe)
    ├── Vertical (TikTok) → VerticalPager
    └── Horizontal (carousel/tabs) → HorizontalPager

Need pagination?
├── LazyColumn → snapshotFlow on layoutInfo (last visible index)
└── Pager → snapshotFlow on settledPage
```
