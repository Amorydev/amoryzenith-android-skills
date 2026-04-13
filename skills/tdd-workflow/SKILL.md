---
name: tdd-workflow
description: Quy trình Test-Driven Development. Chu kỳ RED-GREEN-REFACTOR.
---

# Quy Trình TDD

> Viết test trước, code sau.

---

## 1. Chu kỳ TDD

```
🔴 RED → Viết test fail
    ↓
🟢 GREEN → Viết code tối thiểu để pass
    ↓
🔵 REFACTOR → Cải thiện code
    ↓
   Lặp lại...
```

---

## 2. Ba quy luật TDD

1. Chỉ viết production code khi có test fail
2. Chỉ viết đủ test để chứng minh lỗi
3. Chỉ viết đủ code để test pass

---

## 3. Giai đoạn RED

| Tập trung | Ví dụ |
|-----------|-------|
| Hành vi | "nên cộng hai số" |
| Edge cases | "nên xử lý input rỗng" |
| Trạng thái lỗi | "nên throw khi data không hợp lệ" |

### Quy tắc
- Test PHẢI fail trước
- Tên test mô tả hành vi mong đợi
- Lý tưởng: một assertion mỗi test

---

## 4. Giai đoạn GREEN

| Nguyên tắc | Ý nghĩa |
|------------|---------|
| **YAGNI** | Chưa cần thì chưa làm |
| **Simplest thing** | Cách đơn giản nhất để pass |
| **No optimization** | Chỉ cần chạy được |

### Quy tắc
- Không viết code thừa
- Chưa optimize
- Pass test, không hơn

---

## 5. Giai đoạn REFACTOR

| Lĩnh vực | Hành động |
|----------|-----------|
| Trùng lặp | Extract code chung |
| Đặt tên | Làm rõ ý định |
| Cấu trúc | Cải thiện tổ chức |
| Phức tạp | Đơn giản hóa logic |

### Quy tắc
- Tất cả tests phải vẫn GREEN
- Thay đổi nhỏ, từng bước
- Commit sau mỗi refactor

---

## 6. Khi nào dùng TDD?

| Tình huống | Giá trị TDD |
|-----------|-------------|
| Feature mới | Cao |
| Fix bug | Cao (viết test trước) |
| Logic phức tạp | Cao |
| Khám phá / prototype | Thấp (spike trước, TDD sau) |
| UI layout | Thấp |

---

## 7. Thứ tự ưu tiên test

| Ưu tiên | Loại test |
|---------|-----------|
| 1 | Happy path |
| 2 | Error cases |
| 3 | Edge cases |
| 4 | Performance |

---

## 8. Anti-Patterns

| ❌ Không | ✅ Nên |
|----------|--------|
| Bỏ qua RED phase | Xem test fail trước |
| Viết test sau | Viết test trước |
| Over-engineer lần đầu | Giữ đơn giản |
| Nhiều assert một test | Một hành vi mỗi test |
| Test implementation | Test hành vi |

---

> **Nhớ:** Test chính là specification. Nếu không viết được test, nghĩa là chưa hiểu yêu cầu.
