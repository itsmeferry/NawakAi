# PHASE 01 — Design System & UI Foundation

**Status:** IN_PROGRESS  
**Owner decision:** Repository initialization APPROVED; Dynamic Color direction APPROVED.  
**Scope:** Design-system definition and UI foundation only.

## 1. Objective

Establish a coherent, accessible, responsive design language for NawakAi across Web PWA and Android. The visual direction follows Android 17-era Material 3 Expressive principles while preserving NawakAi's own product identity.

## 2. Confirmed decisions

- Repository may be initialized.
- Dynamic Color is the primary color strategy.
- A NawakAi brand fallback palette is required for environments without dynamic color.
- Web and Android should share semantic design tokens where practical.
- Official launcher artwork is supplied by the Owner and must be integrated unchanged; it is not part of a redesign task.
- The phase must be reviewed and explicitly approved before it is marked COMPLETE.

## 3. Work packages

| ID | Work package | Deliverable | Status |
|---|---|---|---|
| 01.1 | Design principles and visual identity | Design principles specification | IN_PROGRESS |
| 01.2 | Color system and Dynamic Color | Semantic color tokens and theme rules | PROPOSED |
| 01.3 | Typography and iconography | Type scale and icon rules | PROPOSED |
| 01.4 | Spacing, shape and elevation | Layout and surface tokens | PROPOSED |
| 01.5 | Component foundation | Component inventory and behavior contracts | PROPOSED |
| 01.6 | Motion and interaction | Motion tokens and interaction rules | PROPOSED |
| 01.7 | Responsive and platform foundation | Breakpoints and platform adaptation rules | PROPOSED |

## 4. Design principles

1. **Conversation-first:** the assistant's conversation is the primary product surface.
2. **Calm clarity:** reduce visual noise and prioritize readable content.
3. **Expressive, not ornamental:** use expressive shapes and motion to clarify hierarchy and interaction.
4. **Adaptive by default:** support compact phones, large phones, tablets, and desktop.
5. **Semantic theming:** components consume semantic roles rather than hard-coded colors.
6. **Progressive disclosure:** advanced controls and skill options appear when relevant.
7. **Accessible interaction:** clear focus, adequate touch targets, readable contrast, and reduced-motion support.
8. **Platform respect:** share the design language while honoring platform navigation, insets, and input conventions.

## 5. Visual identity boundary

NawakAi should feel modern, friendly, intelligent, and dependable. The interface may use rounded containers, layered surfaces, restrained translucency, and subtle motion. Do not introduce an unrelated mascot, redraw the official launcher character, or use launcher artwork as a substitute for a complete UI identity system.

## 6. Color strategy

Dynamic Color is the approved primary direction. Define semantic roles for primary, secondary, tertiary, error, background, surface, surface-container levels, outline, and inverse roles.

Fallback behavior:
- If Android dynamic color is available and enabled, derive the app theme from the system-provided scheme.
- If unavailable, use the documented NawakAi fallback palette.
- On Web, provide an equivalent user-selectable theme and a deterministic fallback palette; browser wallpaper-derived color is not assumed.
- Preserve semantic contrast across light and dark schemes.
- Never use raw palette values directly in feature components when a semantic token exists.

The precise fallback palette and token values remain proposals pending visual review.

## 7. Typography and iconography

Typography must prioritize chat readability, long-form assistant responses, compact metadata, and clear control labels. Define roles for display, headline, title, body, label, and supporting text. Use a consistent font stack with platform fallbacks; verify Indonesian diacritics and broad Unicode coverage.

Use a consistent outline/filled icon policy, consistent stroke weight, and clear distinction between navigation, action, status, and decorative icons. Do not recreate the official launcher icon as an in-app icon set.

## 8. Shape, spacing, and surfaces

Use a documented spacing scale and a restrained set of corner-radius tokens. Establish separate roles for page background, surface, elevated surface, and nested surface containers. Frosted-glass effects are optional accents only; they must not reduce text contrast, create unnecessary compositing cost, or obscure content.

## 9. Component foundation

The component inventory should cover:
- Buttons and icon buttons.
- Text fields and chat composer.
- Cards and list rows.
- Chips and filter controls.
- Navigation rail, drawer, and bottom navigation.
- Dialogs and bottom sheets.
- Menus and tooltips.
- Tabs and segmented controls.
- Progress, loading, and streaming indicators.
- Empty, error, and offline states.

Each component specification must define anatomy, variants, states, responsive behavior, accessibility, and interaction contract.

## 10. Motion and interaction

Use motion to communicate state changes and spatial relationships. Define duration, easing, and spring behavior tokens. Support reduced-motion preferences. Avoid motion that delays task completion or interferes with reading. Android back behavior and edge-to-edge treatment must be platform-specific implementation considerations, not merely visual decoration.

## 11. Responsive and platform foundation

Design for:
- Compact mobile: one-column, touch-first.
- Expanded mobile/tablet: adaptive navigation and content width.
- Desktop: persistent navigation region and constrained reading width.
- PWA: installable shell and graceful offline presentation.

Breakpoints and exact layout thresholds remain proposed until verified against actual screen compositions.

## 12. Out of scope

- Production authentication.
- Gemini API integration.
- Firebase implementation and security rules.
- Persistent memory implementation.
- Skill execution and migration.
- APK release pipeline.
- Full feature-screen implementation belonging to later phases.

## 13. Review and completion gate

Phase 01 can move to READY_FOR_AUDIT when all seven work packages have complete specifications, token tables, component contracts, responsive rules, and visual review material. It can move to COMPLETE only after audit findings are resolved or explicitly deferred and the Owner approves the final report.

## 14. Change log

- Initial baseline created after Owner approved repository initialization and Dynamic Color direction.
