# Responsive & Platform Rules

**Status:** SPECIFICATION REVIEWED — Phase 01; validation pending  
**Target surfaces:** Web PWA and Android phone/tablet.

## 1. Responsive classes

Use content-driven breakpoints. The following widths are proposed CSS starting points, not frozen requirements:

| Class | Proposed viewport | Layout |
|---|---:|---|
| Compact | < 600px | Single column, bottom navigation or compact top bar |
| Medium | 600–839px | Wider content, navigation rail/drawer where appropriate |
| Expanded | >= 840px | Persistent navigation region, constrained main content |

Re-evaluate thresholds against actual Android window size classes and Web layouts. Do not assume viewport width alone captures foldables or multi-window behavior.

## 2. Compact layout

- One primary content column.
- Page gutters proposed at 16px/dp.
- Primary actions remain reachable by thumb.
- Bottom sheets may host contextual options.
- Composer remains visible when keyboard is open.
- Avoid side-by-side panels that make reading cramped.

## 3. Medium layout

- Page gutters proposed at 24px/dp.
- Navigation rail or adaptive drawer may replace bottom navigation.
- Content width expands while preserving readable text measure.
- Dialogs/sheets should not consume the entire available window unnecessarily.

## 4. Expanded layout

- Page gutters proposed at 32px/dp.
- Persistent navigation region.
- Main content uses a constrained reading width.
- Optional contextual side panel only when it adds task value.
- Avoid stretching conversation text edge-to-edge across wide displays.

## 5. Android adaptation

- Respect status bar, navigation bar, cutout, and IME insets.
- Edge-to-edge layout must preserve contrast and safe content areas.
- Predictive back should be integrated with navigation and dismissible surfaces.
- Support font scaling, touch input, keyboard, and multi-window.
- Do not conflict with system gesture regions.
- Platform-specific behavior must be validated on actual Android versions/devices.

## 6. Web/PWA adaptation

- Support mouse, touch, keyboard, and visible focus.
- Respect browser viewport changes and safe-area insets on mobile.
- Support prefers-color-scheme and prefers-reduced-motion.
- Provide installable PWA presentation in a later implementation phase.
- Offline UI must clearly distinguish cached content from live operations.

## 7. Responsive acceptance checks

Test at representative compact phone, large phone, tablet, and desktop widths; portrait and landscape; keyboard-open state; large text; and browser zoom. No primary control may be clipped or unreachable.


## 8. Batch review — responsive acceptance contract

**Review state:** SPECIFICATION REVIEWED; composed-layout/device validation pending.

### Required viewport matrix
| Class | Representative widths | Required composition |
|---|---|---|
| Compact | 320, 360, 390, 430px | Single column; reachable composer and primary actions |
| Medium | 600, 768px | Adaptive navigation; readable central content |
| Expanded | 1024, 1280, 1440px | Persistent navigation; constrained conversation measure; optional contextual panel |

These are test samples, not a commitment that every breakpoint changes exactly at those values. Layout must respond to available space and content, not device labels alone.

### Required scenarios
- Portrait and landscape; narrow split-screen and resizable Android windows.
- Keyboard/IME open with composer focused and long conversation history.
- Browser zoom and large system font; no horizontal page overflow.
- Safe-area/cutout and system-bar insets; bottom controls remain above gesture/navigation regions.
- Tablet and desktop: avoid oversized empty gutters and avoid stretching message text edge-to-edge.
- Web pointer, touch, and keyboard input; Android touch, hardware keyboard, and predictive back.

### Platform parity rule
Keep information architecture, semantic tokens, and task outcomes consistent. Adapt navigation pattern, insets, focus behavior, and input conventions to the platform rather than forcing pixel-identical layouts.

### Decision boundary
Responsive rules are specified. Actual breakpoint tuning, foldable/window-size behavior, and cross-browser/device verification remain open until visual compositions and runtime builds are available.
