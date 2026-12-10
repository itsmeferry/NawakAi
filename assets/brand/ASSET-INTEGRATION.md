# Official NawakAi v4 brand assets

## Original source archive

The owner-supplied original ZIP is committed and preserved at:

`assets/source/NawakAi-v4-Launcher-and-Dynamic-Mascot-Pack.zip`

Keep this ZIP unchanged as the source of truth. Do not regenerate, recolor, recompress destructively, rename files inside it, or replace supplied artwork without owner approval.

## Organized integration destinations

After extracting and auditing the archive, place verified copies in these destinations:

- `app/src/main/res/mipmap-*/` — density-specific launcher icons.
- `app/src/main/res/mipmap-anydpi-v26/` — adaptive icon XML.
- `app/src/main/res/drawable-nodpi/` — mascot and monochrome/tintable artwork.
- `app/src/main/res/values/` — supplied palette resources.
- `assets/brand/preview/` — non-runtime previews and reference renders.
- `assets/brand/integration/` — integration notes and mapping manifest.

Preserve original filenames where practical. Record source-to-destination mappings and SHA-256 checksums in `assets/brand/ASSET-MANIFEST.md`.

## Validation gates

Before marking integration complete:
1. Inventory ZIP contents and confirm archive integrity.
2. Inspect adaptive icon foreground/background/safe-zone composition.
3. Validate monochrome and themed icon behavior.
4. Verify all Android resource references and build the APK.
5. Compare the rendered launcher and in-app mascot against the owner-supplied previews.

**Status:** original ZIP is committed. Extraction, asset inventory, Android resource integration and device validation remain pending.