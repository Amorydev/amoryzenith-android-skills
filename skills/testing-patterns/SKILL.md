---
name: testing-patterns
description: Nguyên tắc và mẫu testing. Unit, Integration, Mocking strategies. Áp dụng cho mọi nền tảng.
---

# Mẫu Testing

> Nguyên tắc viết test suite đáng tin cậy.

---

## 1. Testing Pyramid

```
        /\          E2E (Ít)
       /  \         Flow quan trọng
      /----\
     /      \       Integration (Vừa)
    /--------\      API, DB, services
   /          \
  /------------\    Unit (Nhiều)
                    Functions, classes
```

---

## 2. AAA Pattern

| Bước | Mục đích |
|------|----------|
| **Arrange** | Chuẩn bị dữ liệu test |
| **Act** | Thực thi code cần test |
| **Assert** | Kiểm tra kết quả |

---

## 3. Khi nào dùng loại test nào?

| Loại | Tốt cho | Tốc độ |
|------|---------|--------|
| **Unit** | Logic thuần, utility | Nhanh (<50ms) |
| **Integration** | ViewModel + Repository | Trung bình |
| **E2E/UI** | Flow người dùng quan trọng | Chậm |

---

## 4. Nguyên tắc Unit Test

### Tiêu chuẩn FIRST

| Nguyên tắc | Ý nghĩa |
|------------|---------|
| **Fast** | < 100ms mỗi test |
| **Isolated** | Không phụ thuộc bên ngoài |
| **Repeatable** | Kết quả luôn giống nhau |
| **Self-checking** | Không cần verify thủ công |
| **Timely** | Viết cùng lúc với code |

### Nên test gì?

| ✅ Test | ❌ Không test |
|---------|-------------|
| Business logic | Framework code |
| Edge cases | Third-party libs |
| Error handling | Simple getters |

---

## 5. Nguyên tắc Mocking

### Khi nào mock?

| ✅ Mock | ❌ Không mock |
|---------|-------------|
| API bên ngoài | Code đang test |
| Database (unit test) | Dependencies đơn giản |
| Time/random | Pure functions |
| Network | In-memory stores |

### Loại Mock

| Loại | Dùng khi |
|------|----------|
| **Stub** | Trả giá trị cố định |
| **Spy** | Theo dõi lời gọi |
| **Mock** | Đặt kỳ vọng |
| **Fake** | Implementation đơn giản hóa |

---

## 6. Đặt tên test

| Pattern | Ví dụ |
|---------|-------|
| Khi... thì... | "khi user null, trả về error" |
| Nên... khi... | "nên trả về empty list khi không có data" |
| Given-When-Then | "given X, when Y, then Z" |

---

## 7. Test Data

| Cách tiếp cận | Dùng khi |
|--------------|----------|
| **Factories** | Generate test data |
| **Fixtures** | Dataset định sẵn |
| **Builders** | Tạo object linh hoạt |

### Nguyên tắc
- Dùng data thực tế
- Giữ data tối thiểu
- Chia sẻ fixtures chung

---

## 8. Anti-Patterns

| ❌ Không | ✅ Nên |
|----------|--------|
| Test implementation | Test hành vi |
| Duplicate test code | Dùng factories |
| Setup phức tạp | Đơn giản hóa hoặc tách |
| Bỏ qua flaky tests | Sửa root cause |
| Quên cleanup | Reset state |

---

> **Nhớ:** Test là tài liệu. Nếu ai đó không hiểu code làm gì từ test, hãy viết lại test.
