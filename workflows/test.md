---
description: Chạy test và tạo test cho code Android. Tạo + thực thi tests.
---

# /test - Tạo và Chạy Test

$ARGUMENTS

---

## Mục đích

Tạo tests, chạy tests, hoặc kiểm tra test coverage cho project Android.

---

## Sub-commands

```
/test                - Chạy tất cả tests
/test [file/feature] - Tạo tests cho target cụ thể
/test coverage       - Hiển thị coverage report
```

---

## Hành vi

### Tạo Tests

Khi được yêu cầu test file hoặc feature:

1. **Phân tích code**
   - Xác định functions và methods
   - Tìm edge cases
   - Phát hiện dependencies cần mock

2. **Tạo test cases**
   - Happy path tests
   - Error cases
   - Edge cases

3. **Viết tests**
   - Dùng JUnit 5 + MockK
   - Dùng Turbine cho Flow/StateFlow
   - Tuân thủ patterns hiện tại trong project
   - Mock external dependencies

---

## Ví dụ Test Pattern

### Unit Test (ViewModel)

```kotlin
@ExtendWith(MockKExtension::class)
class LoginViewModelTest {

    @MockK
    private lateinit var loginUseCase: LoginUseCase

    private lateinit var viewModel: LoginViewModel

    @BeforeEach
    fun setup() {
        viewModel = LoginViewModel(loginUseCase)
    }

    @Test
    fun `login thành công thì emit success state`() = runTest {
        // Arrange
        coEvery { loginUseCase(any(), any()) } returns Result.success(User("test"))

        // Act
        viewModel.login("email@test.com", "pass123")

        // Assert
        viewModel.uiState.test {
            val state = awaitItem()
            assertEquals(true, state.isSuccess)
        }
    }

    @Test
    fun `login thất bại thì emit error state`() = runTest {
        // Arrange
        coEvery { loginUseCase(any(), any()) } returns Result.failure(Exception("Invalid"))

        // Act
        viewModel.login("email@test.com", "wrong")

        // Assert
        viewModel.uiState.test {
            val state = awaitItem()
            assertEquals("Invalid", state.errorMessage)
        }
    }
}
```

---

## Chạy Tests

```bash
# Chạy tất cả unit tests
./gradlew test

# Chạy tests cho module cụ thể
./gradlew :app:test

# Chạy với coverage
./gradlew testDebugUnitTest jacocoTestReport
```

---

## Nguyên tắc

- **Test behavior, không test implementation**
- **Một assertion mỗi test** (khi phù hợp)
- **Tên test mô tả rõ ràng**
- **Arrange-Act-Assert pattern**
- **Mock external dependencies**
