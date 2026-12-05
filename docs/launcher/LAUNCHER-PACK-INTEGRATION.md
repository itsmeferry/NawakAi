# NawakAi — Official Launcher Pack Integration Record

**Application ID:** `com.nawakai.fsw`  
**Source archive:** Owner-provided `NawakAi-Launcher-W.zip`  
**Inspection date:** 2026-12-04  
**Status:** SOURCE ARCHIVE RECEIVED AND PRESERVED — BINARY RESOURCE COMMIT / ANDROID INTEGRATION STILL PENDING

## 1. Source integrity and inventory

The supplied ZIP opened successfully. It contains 167 entries:

| Directory / file group | Count |
|---|---:|
| `android-res/` | 129 |
| `custom-launcher-pack/` | 26 |
| `master/` | 8 |
| `integration-code/` | 2 |
| Root preview sheet and README | 2 |

The source README specifies Android density resources from `mdpi` through `xxxhdpi`, adaptive icon XML resources under `mipmap-anydpi-v26`, monochrome support, custom launcher images, master renders, and optional in-app icon-switching code.

## 2. Official variant

The supplied preview sheet labels **#01 Aurora Signature (Default)** as the default variant. The package also includes alternate visual variants such as Aurora Pearl Light, Cobalt Blue, Electric Violet, Emerald Mint, Ocean Teal, Sunset Amber, Crimson Coral, and monochrome options.

**Preservation rule:** use the supplied official files unchanged. Do not redraw, recolor, crop, regenerate, or substitute the official mascot artwork.

## 3. Intended Android resource integration

When the Android application module exists, copy the contents of the archive's `android-res/` directory into:

```
app/src/main/res/
```

Keep the original resource names and directory structure. The default adaptive launcher resource is:

- `mipmap-anydpi-v26/ic_launcher.xml`
- Matching default foreground/background resources in the density directories.
- Monochrome layer and versioned color resources as supplied.

Do not copy the archive's outer `android-res` folder as an extra nested resource directory. The resource directory contents belong directly under `app/src/main/res/`.

## 4. Optional assets and code

- `custom-launcher-pack/`: external launcher customization assets; not Android app resources.
- `master/`: high-resolution source renders and separated layers; retain as brand source assets if repository policy permits.
- `integration-code/AndroidManifest-IconAliases.xml`: optional aliases for multiple launcher variants.
- `integration-code/NawakAiIconSwitcher.kt`: optional in-app launcher icon switching implementation.

The alias manifest and Kotlin switcher are optional. Do not integrate them automatically before reviewing Android manifest structure, activity names, exported/enabled states, and user-facing icon-switching requirements.

## 5. Current repository gate

A preview-only Android `app/` module now exists under Phase 01 authorization. However, `app/src/main/res/` does not yet contain the official launcher resource set, and the original binary archive `NawakAi-Launcher-W.zip` is not present in the current repository workspace. The original archive has now been received again and preserved in the user's ChatGPT Library at `/NawakAi/Assets/NawakAi-Launcher-W.zip`. Its SHA-256 and 167-entry inventory are recorded in `ASSET-ARCHIVE-RECEIPT.md`. The prepared 129-file Android resource archive (`assets/launcher/NawakAi-Android-Launcher-Resources.zip`, 1,882,964 bytes, SHA-256 `e0818aec91df2dd9fde94f395ab1422cbfd1c51490132bcb77e39c4f58ca9f91`) still requires Owner binary upload before executing `.github/workflows/import-launcher-assets.yml`. Therefore no launcher resource extraction into `app/src/main/res/` or APK launcher verification is claimed yet.

This is an explicit status distinction, not a claim of successful APK integration.

## 6. Acceptance checks when Android module exists

- [x] Confirm application ID is `com.nawakai.fsw` (`app/build.gradle.kts`).
- [x] Re-upload original archive and preserve a durable Library backup.
- [ ] Add original ZIP or extracted binary assets to the GitHub repository.
- [ ] Verify archive contents against the prior 167-entry inventory.
- [ ] Copy original `android-res/` contents unchanged into `app/src/main/res/`.
- [ ] Verify default adaptive icon XML references resolve.
- [ ] Verify legacy launcher PNGs and round icon resources resolve.
- [ ] Verify Android 13+ monochrome themed icon behavior.
- [ ] Verify density and adaptive masking on representative launchers.
- [ ] Build debug APK and inspect launcher icon.
- [ ] Install on a physical Android device and capture evidence.
- [ ] Review optional icon aliases separately before enabling them.

## 7. References

- Owner-provided archive: `NawakAi-Launcher-W.zip`
- Showcase review: `docs/reports/chatgpt-reviews/PHASE-01-VISUAL-COMPOSITION-001.md`
