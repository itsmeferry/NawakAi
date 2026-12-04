# NawakAi Design System — Working Baseline

**Status:** WORKING DRAFT — Phase 01  
**Theme direction:** Dynamic Color first, NawakAi fallback palette  
**Approval:** Dynamic Color direction approved; detailed token values remain proposals.

## 1. Foundations

| Foundation | Rule |
|---|---|
| Product character | Modern, calm, capable, friendly |
| Design language | Material 3 Expressive-inspired |
| Layout | Mobile-first, adaptive |
| Color | Semantic roles, Dynamic Color where supported |
| Shape | Rounded, consistent, restrained |
| Motion | Purposeful, responsive, reduced-motion aware |
| Accessibility | Contrast, focus, scalable text, touch targets |

## 2. Color roles

The design system must define these semantic roles rather than binding components to raw palette values:

- Primary / on-primary / primary-container / on-primary-container
- Secondary / on-secondary / secondary-container / on-secondary-container
- Tertiary / on-tertiary / tertiary-container / on-tertiary-container
- Error / on-error / error-container / on-error-container
- Background / on-background
- Surface / on-surface / surface-variant / on-surface-variant
- Surface-container-lowest, low, default, high, highest
- Outline / outline-variant
- Inverse-surface / inverse-on-surface / inverse-primary
- Scrim and shadow

### Theme behavior

**Android:** consume system Dynamic Color when available and allowed by user preference. Offer System, Light, Dark, and Dynamic options where supported.

**Web:** offer System, Light, and Dark. Use the NawakAi fallback palette unless a deliberate user-selected theme is configured. Do not claim browser wallpaper extraction.

**Fallback palette proposal:** indigo-blue primary family with neutral supporting surfaces. Exact hex values are not frozen until contrast and visual review.

## 3. Typography roles

| Token | Intended use |
|---|---|
| display-large / display-medium | Rare hero or onboarding emphasis |
| headline-large / medium / small | Page and major section titles |
| title-large / medium / small | Cards, panels, dialog titles |
| body-large / medium / small | Conversation and explanatory content |
| label-large / medium / small | Buttons, chips, navigation, metadata |

Rules:
- Long AI responses use comfortable body sizing and line height.
- Avoid all-caps for long labels.
- Support user font scaling.
- Use platform-native/system font fallback unless a bundled family is justified.
- Verify Indonesian text, punctuation, emoji, and Unicode rendering.

## 4. Shape tokens

Proposed semantic radius tokens:
- `radius-xs`: compact tags and small controls.
- `radius-sm`: fields and compact cards.
- `radius-md`: standard cards and menus.
- `radius-lg`: major panels.
- `radius-xl`: expressive sheets and prominent containers.
- `radius-full`: pills and circular icon controls.

Exact numeric values remain to be reviewed in mockups.

## 5. Spacing and layout

Use a consistent 4dp/4px base rhythm, with semantic spacing aliases for inline, component, section, and page spacing. Avoid arbitrary one-off values. Define content max-widths and breakpoints during responsive composition review.

## 6. Elevation and translucency

Prefer tonal surface differentiation over heavy shadows. Use elevation only to establish hierarchy. Frosted glass may be used for transient overlays or navigation surfaces when supported, with opaque fallback and verified contrast.

## 7. Component states

Interactive components must document:
- Rest
- Hover (where applicable)
- Focus-visible
- Pressed
- Selected
- Disabled
- Loading
- Error
- Expanded/collapsed (where applicable)

## 8. Accessibility baseline

- Keyboard access and visible focus on Web.
- Screen-reader labels for icon-only controls.
- Adequate contrast for text and controls.
- Touch targets sized for comfortable mobile use.
- No meaning communicated by color alone.
- Reduced-motion support.
- Dynamic type / font scaling without clipping.

## 9. Open design decisions

1. Exact fallback palette values.
2. Font family selection after platform and licensing review.
3. Exact spacing, radius, elevation, and motion token values.
4. Responsive breakpoint values after layout mockups.
5. Whether translucent navigation is used, and on which surfaces.

These decisions remain proposals until Owner review.
