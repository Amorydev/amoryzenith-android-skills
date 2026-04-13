---
name: systematic-debugging
description: Phương pháp debug 4 bước có hệ thống. Phân tích root cause và xác minh bằng bằng chứng. Dùng khi debug vấn đề phức tạp.
---

# Debug Có Hệ Thống

> Đừng đoán — Hãy chứng minh.

---

## Quy trình Debug 4 Bước

### Bước 1: Tái hiện (Reproduce)

Trước khi sửa, phải tái hiện được bug.

```
## Các bước tái hiện
1. [Bước cụ thể 1]
2. [Bước cụ thể 2]
3. [Kết quả mong đợi vs thực tế]

## Tần suất
- [ ] Luôn luôn (100%)
- [ ] Thường xuyên (50-90%)
- [ ] Thỉnh thoảng (10-50%)
- [ ] Hiếm (<10%)
```

### Bước 2: Cô lập (Isolate)

Thu hẹp phạm vi nguồn gốc.

```
## Câu hỏi cô lập
- Khi nào bắt đầu xảy ra?
- Gần đây thay đổi gì?
- Có xảy ra trên mọi thiết bị/môi trường không?
- Có thể tái hiện với code tối thiểu không?
- Thay đổi nhỏ nhất nào trigger bug?
```

### Bước 3: Hiểu (Understand)

Tìm nguyên nhân gốc rễ, không chỉ triệu chứng.

```
## Phân tích Root Cause — 5 Whys
1. Tại sao: [Quan sát đầu tiên]
2. Tại sao: [Lý do sâu hơn]
3. Tại sao: [Sâu hơn nữa]
4. Tại sao: [Gần đến gốc]
5. Tại sao: [Nguyên nhân gốc rễ]
```

### Bước 4: Sửa & Xác minh (Fix & Verify)

Sửa và xác nhận đã thực sự sửa được.

```
## Xác minh sửa lỗi
- [ ] Bug không còn tái hiện
- [ ] Chức năng liên quan vẫn hoạt động
- [ ] Không tạo ra vấn đề mới
- [ ] Đã thêm test chống regression
```

---

## Checklist Debug

```
## Trước khi bắt đầu
- [ ] Tái hiện được nhất quán
- [ ] Có case tái hiện tối thiểu
- [ ] Hiểu hành vi mong đợi

## Trong quá trình điều tra
- [ ] Kiểm tra thay đổi gần đây (git log)
- [ ] Kiểm tra logs lỗi
- [ ] Thêm logging nếu cần
- [ ] Dùng debugger/breakpoints

## Sau khi sửa
- [ ] Root cause đã ghi nhận
- [ ] Fix đã xác minh
- [ ] Regression test đã thêm
- [ ] Kiểm tra code tương tự
```

---

## Lệnh debug phổ biến

```bash
# Thay đổi gần đây
git log --oneline -20
git diff HEAD~5

# Tìm pattern trong code
grep -rn "pattern" src/

# Kiểm tra logs (Android)
adb logcat | grep "tag"
adb logcat *:E  # Chỉ lỗi
```

---

## Anti-Patterns

❌ **Thay đổi random** — "Thử sửa cái này xem..."
❌ **Bỏ qua bằng chứng** — "Chắc không phải vì cái đó"
❌ **Giả định** — "Chắc do X" mà không chứng minh
❌ **Không tái hiện trước** — Sửa mù
❌ **Dừng ở triệu chứng** — Không tìm root cause
