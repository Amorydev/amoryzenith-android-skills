---
name: android-testing
description: Hướng dẫn testing cho Android. JUnit 5, MockK, Turbine (test Flow/StateFlow), Compose UI Testing, Espresso. Dùng khi viết test cho code Kotlin/Compose.
---

# Android Testing

> **Triết lý:** Test hành vi, không test implementation. Mỗi bug fix phải đi kèm regression test.

---

## 🔺 Testing Pyramid cho Android

```
        /\          UI Tests (Ít)
       /  \         Compose UI Test, Espresso
      /----\
     /      \       Integration Tests (Vừa)
    /--------\      ViewModel + UseCase + Repository
   /          \
  /------------\    Unit Tests (Nhiều)
                    ViewModel, UseCase, Mapper, Utils
```

### Phân bổ khuyến nghị

| Loại | Tỷ lệ | Công cụ | Test gì? |
|------|--------|---------|----------|
| **Unit** | 70% | JUnit 5, MockK, Turbine | Logic thuần: ViewModel, UseCase, Mapper |
| **Integration** | 20% | JUnit 5, Hilt Testing | ViewModel + Repository thực |
| **UI** | 10% | Compose Testing, Espresso | User flows quan trọng |

---

## 🧪 Unit Test — ViewModel

### Template chuẩn (AAA Pattern)

```kotlin
@ExtendWith(MockKExtension::class)
class FeatureViewModelTest {

    @MockK
    private lateinit var useCase: FeatureUseCase

    private lateinit var viewModel: FeatureViewModel

    @BeforeEach
    fun setUp() {
        // Arrange: Setup dependencies
        viewModel = FeatureViewModel(
            featureUseCase = useCase,
            ioDispatcher = UnconfinedTestDispatcher(),
        )
    }

    @Test
    fun `khi LoadData thành công, uiState chứa danh sách items`() = runTest {
        // Arrange
        val mockItems = listOf(Item("1", "Item A"), Item("2", "Item B"))
        coEvery { useCase.invoke() } returns Result.success(mockItems)

        // Act
        viewModel.onTriggerEvent(FeatureViewModel.Event.LoadData)

        // Assert
        val uiState = viewModel.uiState.value
        assertThat(uiState.items).hasSize(2)
        assertThat(uiState.isLoading).isFalse()
        assertThat(uiState.error).isNull()
    }

    @Test
    fun `khi LoadData thất bại, uiState chứa error message`() = runTest {
        // Arrange
        coEvery { useCase.invoke() } returns Result.failure(IOException("Network error"))

        // Act
        viewModel.onTriggerEvent(FeatureViewModel.Event.LoadData)

        // Assert
        val uiState = viewModel.uiState.value
        assertThat(uiState.error).isNotNull()
        assertThat(uiState.isLoading).isFalse()
    }
}
```

### Test StateFlow với Turbine

```kotlin
@Test
fun `uiState emit đúng thứ tự: loading → success`() = runTest {
    coEvery { useCase.invoke() } returns Result.success(listOf(item))

    viewModel.uiState.test {
        // State ban đầu
        val initial = awaitItem()
        assertThat(initial.isLoading).isTrue()

        // Trigger event
        viewModel.onTriggerEvent(Event.LoadData)

        // State sau khi load xong
        val loaded = awaitItem()
        assertThat(loaded.isLoading).isFalse()
        assertThat(loaded.items).isNotEmpty()

        cancelAndIgnoreRemainingEvents()
    }
}
```

### Test ViewEffect (One-shot events)

```kotlin
@Test
fun `khi click item, emit NavigateTo effect`() = runTest {
    viewModel.effect.test {
        viewModel.onTriggerEvent(Event.OnItemClick("123"))

        val effect = awaitItem()
        assertThat(effect).isInstanceOf(Effect.NavigateTo::class.java)
        assertThat((effect as Effect.NavigateTo).route).isEqualTo("detail/123")

        cancelAndIgnoreRemainingEvents()
    }
}
```

---

## 🔧 MockK — Quy tắc

### Cú pháp cơ bản

```kotlin
// Mock interface/class
@MockK lateinit var repository: FeatureRepository
@MockK(relaxed = true) lateinit var logger: Logger  // Relaxed = không cần setup mọi method

// Stub behavior
every { repository.getItems() } returns flowOf(items)           // Sync
coEvery { repository.fetchData() } returns Result.success(data) // Suspend

// Verify
verify { repository.getItems() }
coVerify(exactly = 1) { repository.fetchData() }
verify(exactly = 0) { logger.error(any()) }  // Không được gọi
```

### Anti-patterns MockK

| ❌ KHÔNG | ✅ NÊN |
|----------|--------|
| Mock data class | Tạo instance thật |
| Mock quá nhiều | Chỉ mock boundary (Repository, API) |
| `relaxed = true` cho mọi mock | Chỉ relaxed cho dependencies không quan trọng |
| Verify implementation details | Verify kết quả (state, effect) |

---

## 📱 Compose UI Testing

### Setup

```kotlin
@get:Rule
val composeTestRule = createComposeRule()

@Test
fun `hiển thị danh sách items khi có data`() {
    // Arrange
    val items = listOf(Item("1", "Item A"), Item("2", "Item B"))

    // Act
    composeTestRule.setContent {
        StreamingTheme {
            FeatureContent(
                items = items,
                onItemClick = {},
            )
        }
    }

    // Assert
    composeTestRule
        .onNodeWithText("Item A")
        .assertIsDisplayed()

    composeTestRule
        .onNodeWithText("Item B")
        .assertIsDisplayed()
}

@Test
fun `click item gọi callback đúng ID`() {
    var clickedId: String? = null

    composeTestRule.setContent {
        StreamingTheme {
            FeatureContent(
                items = listOf(Item("123", "Test Item")),
                onItemClick = { clickedId = it },
            )
        }
    }

    composeTestRule
        .onNodeWithText("Test Item")
        .performClick()

    assertThat(clickedId).isEqualTo("123")
}
```

### Compose Test Cheat Sheet

| Tìm node | Cú pháp |
|----------|---------|
| Theo text | `onNodeWithText("Hello")` |
| Theo tag | `onNodeWithTag("submit_btn")` |
| Theo content description | `onNodeWithContentDescription("Close")` |
| Tất cả nodes | `onAllNodesWithText("Item")` |

| Hành động | Cú pháp |
|-----------|---------|
| Click | `.performClick()` |
| Nhập text | `.performTextInput("hello")` |
| Scroll | `.performScrollTo()` |
| Swipe | `.performTouchInput { swipeLeft() }` |

| Kiểm tra | Cú pháp |
|----------|---------|
| Hiển thị | `.assertIsDisplayed()` |
| Không hiển thị | `.assertDoesNotExist()` |
| Enabled | `.assertIsEnabled()` |
| Có text | `.assertTextEquals("Hello")` |

---

## 📋 Test Naming Convention

```kotlin
// Format: `khi [điều kiện], [kết quả mong đợi]`

✅ `khi LoadData thành công, uiState chứa danh sách items`
✅ `khi network lỗi, hiển thị error message`
✅ `khi click retry, gọi lại loadData`

❌ `testLoadData`           // Không rõ test gì
❌ `test1`                  // Vô nghĩa
❌ `viewModelTest`          // Quá chung
```

---

## 📝 Checklist trước khi viết test

```
🧪 TESTING CHECKPOINT:

Test Type:  [ Unit / Integration / UI ]
Target:     [ Class/Function đang test ]

Quy tắc:
- [ ] AAA pattern (Arrange → Act → Assert)
- [ ] Tên test mô tả hành vi
- [ ] Mock chỉ ở boundary (Repository, API)
- [ ] Test cả happy path VÀ error path
- [ ] StateFlow test dùng Turbine
- [ ] ViewEffect test dùng Turbine
- [ ] Compose UI test dùng stateless composable
```
