# NawakAi v4 Brand Asset Integration

The source package is the user-provided `NawakAi-v4-Launcher-and-Dynamic-Mascot-Pack.zip`.

## Required Android resource mapping

Copy the package's `03-android-res/` contents into:

`app/src/main/res/`

This includes:
- `mipmap-mdpi` through `mipmap-xxxhdpi`
- `mipmap-anydpi-v26` adaptive icon XML
- `drawable-nodpi/nawakai_v4_mascot_monochrome.png`
- `drawable-nodpi/nawakai_v4_mascot_tintable.png`
- `values/nawakai_v4_palette.xml`

The adaptive icon references the supplied foreground, background and monochrome layers. Keep the background token at `#181818`.

## In-app mascot integration

The package's `04-integration-code-and-preview/NawakAiV4DynamicMascot.kt` provides the reference Compose implementation. It uses `nawakai_v4_mascot_tintable` with `BlendMode.Modulate` and animated theme color stops.

The palette JSON defines 15 solid and gradient themes. Use Sky Cyan as the initial default; expose palette choice later under Appearance.

## Source preservation

Keep the original package intact as the source of truth. Do not redraw, recompress destructively, rename source assets or replace the supplied mascot with a generic icon.

## Import status

The ZIP was located and inspected in the ChatGPT conversation. The GitHub connector used for this implementation supports UTF-8 text writes and Git blob writes, but it does not expose a direct binary file-upload path from the mounted conversation attachment. Therefore the original PNG files are **not yet committed** by this step. Do not treat this guide as proof that binary assets have been imported. Complete the binary transfer before release by committing the exact files listed above and validating adaptive/monochrome rendering on device.
