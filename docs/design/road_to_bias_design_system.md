---
name: "Road to Bias — Iris Blue Venue"
description: "Dark-first live event wayfinding color system from Iris Blue Venue (obsidian surfaces #14121B, electric iris violet #6246EA, transit-green #4A7A30, subway-magenta #BA1D58, exit-gold #E8B838) paired with 4px-grid, 20px/40px/pill geometry."
---

## Overview

Road to Bias (최애보러가는길) uses the **Iris Blue Venue** dark-first wayfinding color system—deep obsidian surfaces (`#14121B`, `#1C1A24`, `#201E28`) with electric iris violet (`#6246EA` / `#C8BFFF`), transit green (`#4A7A30`), subway magenta (`#BA1D58`), exit gold (`#E8B838`), and live indigo (`#505CE0`)—paired with the 4px-grid, 20px/40px/pill geometry and 24px card padding rules.

## Colors

Adopted directly from `iris_blue_venue_design_system-16cc8b.md` and `code-596029.html`, mapped onto the project's semantic color roles for seamless WCAG AA contrast across all components and screens.

```yaml
colors:
  brand-violet: "#6246EA"
  on-brand-violet: "#FFFFFF"
  transit-green: "#4A7A30"
  subway-magenta: "#BA1D58"
  exit-gold: "#E8B838"
  live-indigo: "#505CE0"
  primary: "#C8BFFF"
  on-primary: "#2D009D"
  primary-container: "#6246EA"
  on-primary-container: "#FFFFFF"
  secondary: "#C8BFFF"
  on-secondary: "#2F256B"
  secondary-container: "#493F85"
  on-secondary-container: "#E5E0EE"
  tertiary: "#6EE79A"
  on-tertiary: "#162B1E"
  background: "#14121B"
  on-background: "#E5E0EE"
  surface: "#14121B"
  surface-container-lowest: "#0E0D16"
  surface-container-low: "#1C1A24"
  surface-container: "#201E28"
  surface-container-high: "#2A2933"
  on-surface: "#E5E0EE"
  on-surface-variant: "#C9C4D8"
  outline: "#928EA1"
  outline-variant: "#474555"
  inverse-surface: "#312F39"
  inverse-on-surface: "#F4EEFC"
  error: "#FFB4AB"
  on-error: "#690005"
  error-container: "#2E181B"
  on-error-container: "#FCA5A5"
  warning: "#E5B84B"
  on-warning: "#332914"
  warning-container: "#332914"
  on-warning-container: "#E5B84B"
  success: "#6EE79A"
  on-success: "#162B1E"
  success-container: "#162B1E"
  on-success-container: "#6EE79A"
  user-pin: "#505CE0"
```

## Typography

Because **Pretendard** is not hosted on Google Fonts, **Inter** (Latin headlines, Pretendard's geometric Latin base) paired with **Noto Sans KR** (Korean/bilingual body and UI labels) provides the closest Google Fonts equivalent, alongside **JetBrains Mono** for tabular transit times, fares, and `DemoClockBadge` timestamps.

```yaml
typography:
  display-lg:
    fontFamily: "Inter"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Inter"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.4px
  headline-lg:
    fontFamily: "Inter"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: -0.3px
  headline-md:
    fontFamily: "Inter"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 26px
    letterSpacing: -0.2px
  title-md:
    fontFamily: "Noto Sans KR"
    fontSize: 16px
    fontWeight: 700
    lineHeight: 22px
    letterSpacing: -0.1px
  body-lg:
    fontFamily: "Noto Sans KR"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Noto Sans KR"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Noto Sans KR"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Noto Sans KR"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-md:
    fontFamily: "JetBrains Mono"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "JetBrains Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

4px base unit (`design-a4ae23.md` comfortable density): `4px–12px` element gaps, `16px` mobile page margins, `24px` standard card padding (`p-6`), and `48px` section rhythm.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 20px
  card-padding: 24px
  section: 48px
  page-margin: 16px
```

## Elevation & Depth

Flat solid color bands (`surface-container-low` `#EFF4FF` sky-paper ground → `surface-container-lowest` `#FFFFFF` cards) separated by crisp `1px` borders (`outline-variant` `#CBD5E1` or `on-surface` `#0B1C30`), with zero heavy drop shadows and no gradients.

## Shapes & Component Padding Rules

Following `design-a4ae23.md` softness and padding specs:
- **Cards**: `20px` (`rounded-md`) standard cards, `40px` (`rounded-lg`) elevated/hero cards, `24px` (`p-card-padding`) internal padding, `4px–12px` (`gap-gutter-xs` to `gap-gutter-md`) internal element gap.
- **Buttons & Pills**: `9999px` (`rounded-full`) pill shape, `10px` vertical / `12px` horizontal padding (`py-2.5 px-3`) for CTAs, `15px` vertical / `12px` horizontal padding (`py-[15px] px-3`) for nav pills, `4px` (`gap-gutter-xs`) gap between pill groups, `1px` crisp border.
- **Icon Tiles & Inner Boxes**: `16px` (`rounded-sm` / `rounded`) corner radius.

```yaml
rounded:
  sm: 16px
  DEFAULT: 16px
  md: 20px
  lg: 40px
  full: 9999px
```

## Motion & Micro-interaction

Snappy, purposeful transitions (`150ms–200ms ease-out`) for route chip toggles and card state feedback.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  card-expand:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

Clear, action-first English instructions paired with exact Korean station and venue names in parentheses.

## Live GPS Navigation & Visual Aid Rules

Integrated from the step-by-step transit walkthrough pattern while preserving the **Seoul Color MD3** palette (`primary: #BB0023`, `secondary: #006768`, `surface-container-low: #F3F4F5`, `surface-container-lowest: #FFFFFF`, `user-pin: #2563EB`):

- **Top Step Banner (`gps-step-banner`)**: Sticky header displaying the step counter (`N / Total`), transport icon and leg distance (`40 m`, `Line 2`, `7011`), concise action title, and a high-contrast bilingual pill (`홍대입구역 2번 출구 · Hongik Univ. Exit 2`). Use `bg-primary` for active walk/action legs, `bg-secondary` for transit riding/transfer legs, and `bg-success` on arrival.
- **Map & "What you'll see" Toggle (`gps-map-controls`)**: Float a `Live GPS` status pill top-left and a `3D Map | What you'll see` segmented toggle top-right over the map canvas.
- **Choice-Point Visual Aid (`gps-what-you-see-card`)**: On boarding, transfer, or alighting choice points, display a concise visual cue card (LED dot-matrix direction board, stop ID + next-stop direction, front-door `승차 · Board` vs. back-door `하차 · Get off`, or interior `STOP` bell cue).
- **Bottom Guidance Sheet (`gps-bottom-sheet`)**: Anchored `rounded-t-lg` sheet with drag handle, remaining distance/ETA, `Ask someone` Korean phrase chip (expandable polite Korean question for locals), optional `Alert me before stop` chip during multi-stop rides, segmented journey progress bar (`bg-secondary` completed, `bg-primary` active, `bg-surface-container-high` upcoming), and `<` / `Next >` navigation row.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Alert** → `@components/alert.html` — `alert-info`
- **Badge** → `@components/badge.html` — `badge-status-clock`, `badge-success`, `badge-warning`, `badge-error`, `badge-numeric`
- **Button** → `@components/button.html` — `button-primary`, `button-secondary`, `button-accent`, `button-primary-disabled`, `button-chip-active`, `button-chip-idle`, `button-icon`, `button-with-icon`
- **Camera Capture** → `@components/camera-capture.html` — `upload-dropzone`, `camera-viewfinder`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive-2`
- **Carousel** → `@components/carousel.html` — `carousel-default`
- **Chat Ui** → `@components/chat-ui.html` — `app-header`, `chat-bubble-user`, `chat-bubble-assistant`, `chat-composer`
- **Gps Navigation** → `@components/gps-navigation.html` — `gps-step-banner`, `gps-map-controls`, `gps-what-you-see-card`, `gps-bottom-sheet`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Map View** → `@components/map-view.html` — `map-view-live`, `map-view-static`
- **Radio** → `@components/radio.html` — `radio-standard`
- **Route Card** → `@components/route-card.html` — `route-card-segmented`, `route-card-naver-share`
- **Select** → `@components/select.html` — `select-native`, `select-custom`
- **Skeleton** → `@components/skeleton.html` — `skeleton-text`, `skeleton-card`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
- **Toggle** → `@components/toggle.html` — `toggle-standard`, `toggle-label`, `toggle-description`
- **Transit Sign** → `@components/transit-sign.html` — `transit-led-strip`, `sign-comparison-card`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
