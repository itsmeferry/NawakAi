# NawakAi — Visual Composition Showcase 001

**Phase:** 01 — Design System & UI Foundation  
**Status:** EXPRESSIVE REVISION — RESPONSIVE REVIEW RECORDED; DEVICE VALIDATION PENDING  
**Type:** Standalone HTML design prototype; not production application code.

## Open the prototype

Open `index.html` in a modern browser. It is self-contained and requires no build step, network access, API key, account, or backend.

## Owner-approved direction

The Owner selected **B — More Expressive**. This revision applies a stronger Material 3 Expressive visual language using the official #01 Aurora Signature launcher palette as the brand source of truth.

- Aurora Signature source colors: #181622 background and #F472B6 accent.
- Aurora Pearl Light variant references: #FAF5FF background and #EC4899 accent.
- Supporting artwork tones: pearl pink, violet, and cyan sampled from the supplied master foreground.
- More prominent expressive color accents and gradient headline treatment.
- Stronger shape language across the app shell, navigation, cards, composer, and controls.
- Layered cool surfaces with restrained ambient color fields.
- More visible interaction affordances and subtle hover movement.
- Conversation-first hierarchy and readable response column remain intact.
- Light and Dark preview themes remain available.

## Included composition

- Conversation-first assistant desktop shell.
- Persistent desktop navigation and compact responsive layout.
- Assistant response, user message, suggestions, and composer.
- Primary/secondary controls, status feedback, and component sampler.
- Light and Dark fallback theme toggle.
- Responsive behavior for compact, medium, and expanded widths.
- Reduced-motion preference support and visible keyboard focus.

## Launcher artwork

The Owner supplied `NawakAi-Launcher-W.zip`. The archive was inspected and contains 167 entries, including Android density resources, adaptive icon XMLs, monochrome layers, 10 theme variants, custom launcher PNGs, master artwork, and integration snippets. The package labels **#01 Aurora Signature** as the default.

The showcase repository is still documentation-only and does not yet contain an Android `app/src/main/res` module. Therefore the launcher pack has **not** been copied into an Android app module or built into an APK. See `docs/launcher/LAUNCHER-PACK-INTEGRATION.md` for the verified inventory and integration gate. Official artwork must be used unchanged.

## Responsive review update

The responsive concept was reviewed across phone, tablet/iPad, and desktop compositions. The standalone HTML showcase is the maintained responsive reference. Actual browser/device verification remains pending; this is not evidence of a native APK build. The official launcher foreground must remain transparent and separate from the Aurora Ink adaptive-icon background. See `../../reports/chatgpt-reviews/PHASE-01-RESPONSIVE-LAUNCHER-TRANSPARENCY-REVIEW-001.md`.

## Theme accuracy

The Web preview uses deterministic Aurora Signature fallback colors: Aurora Ink (#181622), Aurora Pink (#F472B6), Aurora Pearl (#FAF5FF), and Aurora Rose (#EC4899). It does **not** simulate Android wallpaper-derived Dynamic Color. Semantic action colors are contrast-oriented derivatives and remain proposals pending rendered contrast validation. Android Dynamic Color remains a separate platform validation item.

## Important limitations

- All conversation content is sample content.
- No Gemini calls, authentication, persistence, attachments, skills, or network operations.
- Controls that appear interactive are limited to local visual feedback.
- No contrast certification, browser matrix, physical device, TalkBack, or screen-reader audit is claimed.
- The composition is a visual proposal, not production UI.

## Owner review checklist

- [ ] Expressive visual direction and information density.
- [ ] Desktop navigation and compact navigation behavior.
- [ ] Message readability and assistant identity.
- [ ] Composer size, shape, and action placement.
- [ ] Rounded component language and surface layering.
- [ ] Light/Dark theme separation.
- [ ] Responsive composition.
- [ ] Component details and visual hierarchy.
- [ ] Launcher integration plan and default variant.

## Source references

- `../design-system/design-tokens.proposal.json`
- `../design-system/COLOR-THEME-SPEC.md`
- `../design-system/COMPONENT-SPECIFICATIONS.md`
- `../design-system/RESPONSIVE-PLATFORM-RULES.md`
- `../../launcher/LAUNCHER-PACK-INTEGRATION.md`
