# Android Platform Cheat Sheet

> Material Design 3 essentials cho Android. Đọc khi cần tham khảo nhanh platform conventions.

---

## Typography — Material Type Scale

| Role | Size | Weight | Usage |
|------|------|--------|-------|
| Display Large | 57sp | Regular | Hero text |
| Headline Large | 32sp | Regular | Page titles |
| Headline Medium | 28sp | Regular | Section headers |
| Title Large | 22sp | Regular | Dialogs, cards |
| Title Medium | 16sp | Medium | Lists, navigation |
| Body Large | 16sp | Regular | Primary content |
| Body Medium | 14sp | Regular | Secondary content |
| Body Small | 12sp | Regular | Captions |
| Label Large | 14sp | Medium | Buttons, FAB |
| Label Small | 11sp | Medium | Chips, badges |

> **RULE:** ALWAYS use `sp` for text, `dp` for everything else.

---

## Color System

### Semantic Roles

| Role | Dùng cho |
|------|----------|
| `Primary` | Key actions, FAB |
| `Secondary` | Less emphasis |
| `Surface` | Main background |
| `SurfaceVariant` | Cards, containers |
| `OnSurface` | Primary text |
| `OnSurfaceVariant` | Secondary text |
| `Error` | Errors, destructive actions |
| `Outline` | Borders, dividers |

### Dark Theme

- Background: `#121212` (not pure black)
- Higher elevation = lighter overlay (5% → 14%)
- Reduce saturation on colors

---

## Spacing — 8dp Grid

| Value | Usage |
|-------|-------|
| 4dp | Component internal |
| 8dp | Minimum spacing |
| 16dp | Standard spacing, phone margins |
| 24dp | Section spacing, tablet margins |

---

## Components Quick Reference

| Component | Height | Notes |
|-----------|--------|-------|
| Top App Bar | 64dp | Max 3 action icons |
| Bottom Navigation | 80dp | 3-5 destinations, labels always visible |
| Button | 40dp | Min touch: 48dp |
| FAB (standard) | 56dp | Bottom right, 16dp from edges |
| Text Field | 56dp | Label animates to top |
| Card | - | 12dp corner radius, 16dp padding |
| Chip | 32dp | 8dp corner radius |
| Bottom Sheet | - | 28dp top corners |

---

## Navigation Patterns

| Window < 600dp (Phone) | 600-840dp (Tablet) | > 840dp (Large) |
|---|---|---|
| Bottom Navigation | Navigation Rail (80dp) | Navigation Drawer |
| Single column | 2 columns | Multi-column |

### Back Navigation
- Support system back (button + gesture)
- Predictive back animation (Android 14+)
- Never hijack back unexpectedly

---

## Accessibility

| Requirement | Value |
|-------------|-------|
| Touch target | **48dp × 48dp** minimum |
| Spacing | **8dp** minimum between targets |
| Font scaling | Test at **200%** |
| Content description | Every interactive element |
| Ripple | Every touchable element |

---

## Checklist

- [ ] Material 3 components
- [ ] Touch targets ≥ 48dp, ripple on all touchables
- [ ] Semantic colors (dynamic color support)
- [ ] Dark theme tested
- [ ] Back navigation works
- [ ] Tested at 200% font scale
