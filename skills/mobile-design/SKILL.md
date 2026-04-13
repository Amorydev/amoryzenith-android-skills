---
name: mobile-design
description: Mobile-first design thinking cho iOS và Android. Touch interaction, performance patterns, platform conventions. Dùng khi xây dựng ứng dụng mobile native.
---

# Hệ Thống Thiết Kế Mobile

> **Triết lý:** Touch-first. Tiết kiệm pin. Tôn trọng platform. Offline-capable.
> **Nguyên tắc:** Mobile KHÔNG phải desktop thu nhỏ.

---

## 🔴 BẮT BUỘC: Đọc file tham khảo trước khi làm!

### Luôn đọc

| File | Nội dung |
|------|----------|
| **[mobile-design-thinking.md](mobile-design-thinking.md)** | ⚠️ Chống AI dùng pattern mặc định — buộc tư duy theo ngữ cảnh |
| **[touch-psychology.md](touch-psychology.md)** | Fitts' Law, cử chỉ, haptics, thumb zone |
| **[mobile-performance.md](mobile-performance.md)** | Performance 60fps, memory, battery |
| **[platform-android.md](platform-android.md)** | Material Design 3, Compose patterns |

### Đọc khi cần

| File | Khi nào |
|------|---------|
| [mobile-navigation.md](mobile-navigation.md) | Thiết kế navigation |
| [mobile-typography.md](mobile-typography.md) | Dynamic Type, font system |
| [mobile-color-system.md](mobile-color-system.md) | Dark mode, OLED, battery |
| [decision-trees.md](decision-trees.md) | Chọn framework/state/storage |

---

## ⛔ ANTI-PATTERNS Mobile (BẮT BUỘC TRÁNH)

### Touch/UX

| ❌ KHÔNG | Tại sao sai | ✅ NÊN |
|----------|-------------|--------|
| Touch target < 48dp | Không tap chính xác được | Tối thiểu 48dp × 48dp |
| Spacing < 8dp giữa targets | Tap nhầm | Tối thiểu 8-12dp |
| Chỉ dùng gesture | Người khuyết tật bị loại | Luôn có button thay thế |
| Không có loading state | User tưởng app crash | LUÔN hiển thị loading |
| Không có error state | User bị kẹt | Hiển thị lỗi + retry |
| Bỏ qua offline | Crash khi mất mạng | Graceful degradation, cache |

### Bảo mật

| ❌ KHÔNG | ✅ NÊN |
|----------|--------|
| Token trong SharedPreferences | `EncryptedSharedPreferences` |
| Hardcode API keys | BuildConfig, secure storage |
| Bỏ qua SSL pinning | Pin certificates ở production |
| Log dữ liệu nhạy cảm | Không log token, password, PII |

### Kiến trúc

| ❌ KHÔNG | ✅ NÊN |
|----------|--------|
| Business logic trong UI | Tách ViewModel / UseCase |
| Global state cho mọi thứ | Local state mặc định, lift khi cần |
| Deep linking sau cùng | Plan deep links từ ngày đầu |
| Quên dispose/cleanup | Clean up subscriptions, observers |

---

## 📱 Tâm lý UX Mobile

### Fitts' Law cho Touch

```
Desktop: Con trỏ chính xác (1px)
Mobile:  Ngón tay không chính xác (~7mm)

→ Touch targets PHẢI ≥ 48dp
→ Hành động quan trọng ở THUMB ZONE (dưới màn hình)
→ Hành động nguy hiểm XA tầm với
```

### Thumb Zone (Dùng một tay)

```
┌─────────────────────────────┐
│      KHÓ CHẠM TỚI          │ ← Navigation, menu, back
│      (phải vươn)            │
├─────────────────────────────┤
│      CHẠM ĐƯỢC              │ ← Hành động phụ
│      (tự nhiên)             │
├─────────────────────────────┤
│      DỄ CHẠM                │ ← CTA CHÍNH, tab bar
│    (cung tự nhiên của ngón) │ ← Tương tác nội dung chính
└─────────────────────────────┘
```

### Khác biệt Desktop vs Mobile

| Desktop | Mobile |
|---------|--------|
| Nhiều cửa sổ | MỘT task cùng lúc |
| Phím tắt | Touch gestures |
| Hover states | KHÔNG có hover |
| Viewport lớn | Không gian hạn chế |
| Tập trung ổn định | Bị gián đoạn liên tục |

---

## Android Quick Reference

| Phần tử | Giá trị |
|---------|---------|
| **Font** | Roboto / Custom |
| **Min touch target** | 48dp × 48dp |
| **Back navigation** | System back button/gesture |
| **Bottom nav** | Material NavigationBar |
| **Action sheet** | BottomSheet |
| **Progress** | LinearProgressIndicator |
| **Pull to refresh** | SwipeRefreshLayout / PullToRefreshBox |

---

## 📝 CHECKPOINT (BẮT BUỘC trước khi làm mobile)

```
🧠 CHECKPOINT:

Platform:   [ Android ]
Framework:  [ Kotlin + Jetpack Compose ]
Files Read: [ Liệt kê skill files đã đọc ]

3 Nguyên tắc sẽ áp dụng:
1. _______________
2. _______________
3. _______________

Anti-Patterns sẽ tránh:
1. _______________
2. _______________
```

---

## 📋 Checklist trước mỗi Screen

- [ ] Touch targets ≥ 48dp?
- [ ] CTA chính ở thumb zone?
- [ ] Loading state có?
- [ ] Error state + retry có?
- [ ] Offline handling?
- [ ] Platform conventions đúng?

---

> **Nhớ:** Người dùng mobile thiếu kiên nhẫn, bị gián đoạn, và dùng ngón tay không chính xác trên màn hình nhỏ. Thiết kế cho điều kiện TỒI TỆ NHẤT: mạng kém, một tay, nắng chói, pin yếu.
