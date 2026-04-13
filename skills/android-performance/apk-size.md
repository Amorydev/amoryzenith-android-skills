# APK / AAB Size Optimization

> **When to read:** Any task involving `APK size`, `R8`, `ProGuard`, `minify`, `shrink resources`, `AAB`, `App Bundle`, `WebP`, `APK Analyzer`, `dependency size`, `unused code`.

---

## Build Config — Release Optimization

```kotlin
// app/build.gradle.kts
android {
    buildTypes {
        release {
            isMinifyEnabled = true          // Enable R8 (code shrinking + obfuscation)
            isShrinkResources = true        // Remove unused resources
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro",
            )
        }
        debug {
            isMinifyEnabled = false         // Disable for fast builds
            isShrinkResources = false
        }
    }
}
```

---

## R8 — What It Does

| Step | What | Result |
|------|------|--------|
| **Shrinking** | Removes unused classes, methods, fields | Smaller DEX |
| **Obfuscation** | Renames to short names (`a`, `b`, `c`) | Harder to reverse engineer |
| **Optimization** | Inlines, removes dead branches | Faster execution |
| **Desugaring** | Backports Java 8+ APIs to older Android | Compatibility |

---

## ProGuard Rules — Keep What You Need

```proguard
# proguard-rules.pro

# Keep data classes used with Gson / Moshi / kotlinx.serialization
-keep class com.example.app.data.model.** { *; }
-keepclassmembers class com.example.app.data.model.** { *; }

# Keep Hilt entry points
-keep @dagger.hilt.InstallIn class * { *; }
-keep @dagger.hilt.android.EarlyEntryPoint class * { *; }

# Keep Parcelable implementations
-keep class * implements android.os.Parcelable {
    public static final android.os.Parcelable$Creator *;
}

# Keep Enum values (needed for serialization)
-keepclassmembers enum * {
    public static **[] values();
    public static ** valueOf(java.lang.String);
}

# Keep Room entity classes
-keep @androidx.room.Entity class * { *; }

# Retrofit — keep API interfaces
-keep interface com.example.app.data.network.** { *; }
-keepattributes Signature
-keepattributes Exceptions
```

---

## App Bundle (AAB) vs APK

```
APK — ships everything to every device:
  - All screen densities (mdpi, hdpi, xxhdpi...)
  - All languages (en, vi, zh, ar...)
  - All ABIs (arm64, x86, x86_64...)
  ≈ 3-4x larger than necessary

AAB — Google Play delivers only what each device needs:
  - Correct screen density only
  - Correct language only
  - Correct ABI only
  ≈ 15-50% smaller download for users
```

```kotlin
// Generate AAB for Play Store
./gradlew bundleRelease

// Generate APK for testing / sideload
./gradlew assembleRelease
```

---

## Resource Optimization

### WebP / AVIF — Replace PNG/JPEG

```
PNG  (lossless): large, use for icons with transparency
JPEG (lossy): medium, use for photos
WebP (both modes): 25-30% smaller than PNG/JPEG at same quality
AVIF (both modes): 40-50% smaller — Android 9+ only

Convert in Android Studio:
Right-click PNG → Convert to WebP
```

### Remove Unused Resources

```kotlin
// Automatic with isShrinkResources = true
// Or manually: Android Studio → Refactor → Remove Unused Resources

// Language resources — keep only what you support
android {
    defaultConfig {
        resourceConfigurations += setOf("en", "vi")  // only EN and VI
    }
}
```

### Vector Drawables — Use Instead of PNGs

```xml
<!-- Use VectorDrawable for icons — scales to any density, 1 file instead of 5 -->
<!-- res/drawable/ic_home.xml -->
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="24"
    android:viewportHeight="24">
    <path android:fillColor="#FF000000" android:pathData="..." />
</vector>
```

---

## APK Analyzer — Find What's Large

```
Android Studio → Build → Analyze APK...
→ Select release .apk or .aab

Look for:
- classes.dex — largest contributor, R8 should shrink this
- res/ — check for redundant images
- lib/ — native .so files (if large, check if all ABIs needed)
- assets/ — fonts, JSON files, bundled data

Useful views:
- "File Size" column — largest files first
- "Download Size" column — actual size after compression

Compare two APKs: drag & drop two files to compare sizes
```

---

## Dependency Audit — Remove What You Don't Use

```kotlin
// Find what's adding to your APK
// Gradle plugin: com.github.ben-manes:gradle-versions-plugin
./gradlew dependencyUpdates   // find outdated deps
./gradlew dependencies        // full dependency tree

// Common large dependencies to audit:
// - Guava: use only what you need, or use Android-specific alternatives
// - Gson: consider Moshi or kotlinx.serialization (smaller)
// - Full Play Services: use modular dependencies
```

### Split Feature Modules — Dynamic Delivery

```kotlin
// For rarely-used large features (e.g., AR, ML)
// Deliver on-demand instead of at install time
// Dynamic Feature Module:
plugins { id("com.android.dynamic-feature") }

// Request install when needed
val splitInstallManager = SplitInstallManagerFactory.create(context)
val request = SplitInstallRequest.newBuilder()
    .addModule("ar_feature")
    .build()
splitInstallManager.startInstall(request)
```

---

## Size Reduction Checklist

```
- [ ] isMinifyEnabled = true (release)
- [ ] isShrinkResources = true (release)
- [ ] Publishing AAB, not APK
- [ ] PNGs converted to WebP (or VectorDrawable for icons)
- [ ] resourceConfigurations limited to supported languages
- [ ] APK Analyzer reviewed — no unexpected large files
- [ ] Unused dependencies removed
- [ ] ProGuard rules: keep only what's needed
- [ ] Dynamic delivery for large optional features
```

---

## Anti-Patterns

| ❌ NEVER | ✅ ALWAYS | Why |
|----------|----------|-----|
| `isMinifyEnabled = false` in release | Enable for release builds | 30-50% larger DEX without R8 |
| Publish APK to Play Store | Use AAB | Users download 15-50% more data |
| Keep all language resources | `resourceConfigurations` to supported langs | Unused string files take space |
| PNG for scalable icons | VectorDrawable | 1 file vs 5 density folders |
| Giant proguard `-keep class com.example.** { *; }` | Targeted keep rules | Disables R8 for entire package |
| Bundle heavy optional features in base APK | Dynamic Feature Modules | Forces download for all users |
