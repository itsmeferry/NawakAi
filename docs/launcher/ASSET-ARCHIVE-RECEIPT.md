# NawakAi Official Launcher Pack — Source Archive Receipt

**Source:** `NawakAi-Launcher-W.zip` (Owner supplied, received 2026-12-05)  
**SHA-256:** `79044b3ad2209ce61222c554bbbdabaef886e4ffb0e6151d5a4cb320a2ceef7c`  
**Archive size:** 9,973,203 bytes  
**Entries:** 167

## Verified archive inventory

| Path | Entries | Uncompressed bytes |
|---|---:|---:|
| `android-res/` | 129 | 1,886,553 |
| `custom-launcher-pack/` | 26 | 3,663,072 |
| `master/` | 8 | 3,631,624 |
| `integration-code/` | 2 | 7,113 |
| Root README + preview sheet | 2 | included in total |

The ZIP was opened and inspected in the current session. The default variant is **#01 Aurora Signature**. Official foreground PNGs are RGBA with transparency; the default xxxhdpi foreground is 432×432 px with visible artwork bounds (82,82)–(350,355). The corresponding background is a separate 432×432 RGB image. The master foreground is 1024×1024 RGBA. No artwork was modified.

## Durable source backup

The exact original ZIP has been preserved in the user's ChatGPT Library at:

`/NawakAi/Assets/NawakAi-Launcher-W.zip`

This is a persistent source backup, not a GitHub repository upload. The SHA-256 above can be used to verify that a future export matches the inspected archive.

## GitHub integration status

**Status: SOURCE RECEIVED; BINARY RESOURCE COMMIT PENDING.**

The GitHub integration available in this workflow can create and update UTF-8 source files and Git objects, but it does not provide a direct binary file upload from the attached ZIP into repository paths. The ZIP has therefore not been falsely represented as extracted/committed to GitHub. No placeholder PNGs or regenerated artwork were substituted.

Once the archive is added to the repository (or the binary upload route is available), extract only `android-res/*` into `app/src/main/res/`, preserving every file byte-for-byte. Do not flatten density folders. Do not integrate optional activity aliases until separately reviewed.

## Extraction commands

From the repository root, after placing the original ZIP at `assets/launcher/NawakAi-Launcher-W.zip`:

```bash
mkdir -p app/src/main/res
unzip -oq assets/launcher/NawakAi-Launcher-W.zip 'android-res/*' -d /tmp/nawakai-launcher
cp -a /tmp/nawakai-launcher/android-res/. app/src/main/res/
```

Verify the source archive before extraction:

```bash
echo '79044b3ad2209ce61222c554bbbdabaef886e4ffb0e6151d5a4cb320a2ceef7c  assets/launcher/NawakAi-Launcher-W.zip' | sha256sum -c -
```

Then configure `android:icon` and `android:roundIcon` to `@mipmap/ic_launcher` in the application manifest, build, and inspect the icon on a real launcher. Resource extraction alone is not proof of launcher rendering.


## One-time GitHub import handoff

A compact archive containing exactly the 129 Android resource files under the original `android-res/` folder has been extracted and prepared. Its contents preserve the original resource files byte-for-byte.

- Prepared archive: `NawakAi-Android-Launcher-Resources.zip`
- Size: 1,882,964 bytes
- SHA-256: `e0818aec91df2dd9fde94f395ab1422cbfd1c51490132bcb77e39c4f58ca9f91`
- Persistent backup: `/NawakAi/Assets/NawakAi-Android-Launcher-Resources.zip`

**One manual GitHub upload remains** because the available GitHub integration cannot upload binary files directly from the attached ZIP:
1. Download the prepared archive from the ChatGPT Library / current conversation attachment.
2. Upload the ZIP to the repository at `assets/launcher/NawakAi-Android-Launcher-Resources.zip` (create the folders if needed).
3. Open Actions → **Import Official Launcher Resources** → Run workflow.

The workflow verifies the SHA-256, extracts exactly 129 files into `app/src/main/res/`, and commits the extracted resources. It does not modify artwork or import optional activity aliases. After it commits, run Android Preview Build and inspect the launcher on a physical device.
