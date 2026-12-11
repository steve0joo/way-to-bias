---
name: "Iris Blue Venue"
description: "Dark-first live event wayfinding and venue companion design system built around deep obsidian surfaces, electric iris violet accents, and color-coded facility markers."
---

## Overview

Iris Blue Venue is a dark-first mobile wayfinding and companion design system crafted for live concertgoers navigating large stadium venues. The interface feels calm, legible, and decisive in low-light environments—combining deep obsidian-indigo surfaces with a vibrant electric iris violet accent for active states, navigation cues, and celebratory milestones.

Designed around a **Tonal Layering + High-Contrast Action** aesthetic, the system pairs subtle hairline borders and dark surface tiers with unmistakable, color-coded venue category tiles (Merch Booth, Pre-order Pickup, Gates, Cloakroom, Box Office) and high-contrast pure white primary calls to action.

## Colors

The palette is anchored in a deep obsidian dark mode (`#14121B` surface, `#1C1A24` and `#201E28` card containers) to prevent glare at outdoor evening venues, paired with an **Electric Iris Violet** (`#6246EA`) primary brand accent. Light mode roles are also defined for system completeness and high-glare daytime fallback.

- **Brand & Interactive Accent (`brand-violet` / `primary-container`):** `#6246EA` drives floating milestone banners, active toggle tracks, `DEMO` badges, map layer FABs, and `SITE MAP` eyebrows.
- **Venue Category Tokens:** Mode-agnostic semantic colors distinguish facility types at a glance across both map pins and list cards—`merch-rose` for Merch Booths, `pickup-plum` for Pre-order Pickup, `gate-teal` for Stadium Gates, and `cloakroom-amber` for Cloakrooms.
- **Transit & Live Wayfinding Tokens:** `transit-green` (`#4A7A30`) identifies Seoul green-bus legs (`7011`), `subway-magenta` (`#BA1D58`) identifies Seoul Metro Line 8 legs (`8`), `exit-gold` (`#E8B838`) highlights station exits (`Exit 9`) and urgent alight-next-stop cards, and `live-indigo` (`#505CE0`) marks live-tracking pills.
- **Directional Decision Tokens:** `direction-follow-bg` / `direction-follow-text` and `direction-avoid-bg` / `direction-avoid-text` distinguish the correct platform direction (`Follow`) from the opposite track (`Not this`).
- **Sample / Demo Notice (`notice-amber`):** Warm amber text (`#E5B84B`) on a deep amber-tinted container (`#332914`) signals demo or sample official notices without competing with primary violet actions.

```yaml
colors:
  brand-violet: "#6246EA"
  on-brand-violet: "#FFFFFF"
  transit-green: "#4A7A30"
  on-transit-green: "#FFFFFF"
  subway-magenta: "#BA1D58"
  on-subway-magenta: "#FFFFFF"
  exit-gold: "#E8B838"
  on-exit-gold: "#14121B"
  direction-follow-bg: "#162B1E"
  direction-follow-text: "#6EE79A"
  direction-avoid-bg: "#2E181B"
  direction-avoid-text: "#FCA5A5"
  live-indigo: "#505CE0"
  on-live-indigo: "#FFFFFF"
  merch-rose: "#C7556F"
  on-merch-rose: "#0F0F0F"
  pickup-plum: "#8C4278"
  on-pickup-plum: "#FFFFFF"
  gate-teal: "#3D6B66"
  on-gate-teal: "#FFFFFF"
  cloakroom-amber: "#995E24"
  on-cloakroom-amber: "#FFFFFF"
  notice-amber-bg: "#332914"
  notice-amber-text: "#E5B84B"
  tip-cream-bg: "#FEF3DC"
  tip-cream-text: "#8C4F08"
  light:
    primary: "#4925D2"
    on-primary: "#FFFFFF"
    primary-container: "#6246EA"
    on-primary-container: "#FFFFFF"
    secondary: "#5E559C"
    on-secondary: "#FFFFFF"
    secondary-container: "#BAAFFE"
    on-secondary-container: "#493F85"
    tertiary: "#803800"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#A54A00"
    on-tertiary-container: "#FFDBCA"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#FDF8FF"
    on-background: "#1C1A24"
    surface: "#FDF8FF"
    surface-dim: "#DDD8E5"
    surface-bright: "#FDF8FF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F7F1FF"
    surface-container: "#F1ECF9"
    surface-container-high: "#EBE6F4"
    surface-container-highest: "#E5E0EE"
    on-surface: "#1C1A24"
    surface-variant: "#E5E0F4"
    on-surface-variant: "#474555"
    outline: "#787587"
    outline-variant: "#C9C4D8"
    inverse-surface: "#312F39"
    inverse-on-surface: "#F4EEFC"
    inverse-primary: "#C8BFFF"
  dark:
    primary: "#C8BFFF"
    on-primary: "#2D009D"
    primary-container: "#6246EA"
    on-primary-container: "#FFFFFF"
    secondary: "#C8BFFF"
    on-secondary: "#2F256B"
    secondary-container: "#493F85"
    on-secondary-container: "#B9AFFE"
    tertiary: "#FFB68D"
    on-tertiary: "#532200"
    tertiary-container: "#A54A00"
    on-tertiary-container: "#FFDBCA"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#14121B"
    on-background: "#E5E0EE"
    surface: "#14121B"
    surface-dim: "#14121B"
    surface-bright: "#3A3842"
    surface-container-lowest: "#0E0D16"
    surface-container-low: "#1C1A24"
    surface-container: "#201E28"
    surface-container-high: "#2A2933"
    surface-container-highest: "#35333E"
    on-surface: "#E5E0EE"
    surface-variant: "#474555"
    on-surface-variant: "#C9C4D8"
    outline: "#928EA1"
    outline-variant: "#474555"
    inverse-surface: "#FFFFFF"
    inverse-on-surface: "#14121B"
    inverse-primary: "#5B3EE3"
```

## Typography

The type system pairs **Red Hat Display** for geometric, high-impact venue titles and card headings with **Instrument Sans** for crisp UI copy, bilingual metadata, and tracked uppercase eyebrow labels. **Red Hat Mono** handles tabular showtimes, operating hours, and landmark distances.

```yaml
typography:
  display-md:
    fontFamily: "Red Hat Display"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 42px
    letterSpacing: -0.5px
  display-md-mobile:
    fontFamily: "Red Hat Display"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Red Hat Display"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: -0.2px
  title-lg:
    fontFamily: "Red Hat Display"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "Red Hat Display"
    fontSize: 16px
    fontWeight: 700
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-eyebrow:
    fontFamily: "Instrument Sans"
    fontSize: 11px
    fontWeight: 700
    lineHeight: 16px
    letterSpacing: 0.6px
  mono-sm:
    fontFamily: "Red Hat Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

A single-column mobile-first fluid layout (390px baseline viewport) with a bottom-sheet container over an interactive venue map. A 4px base unit governs internal component padding (`12px`–`16px`) and vertical card stacks (`12px` gap), while `16px`–`20px` horizontal margins frame the sheet content.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 20px
  section: 24px
  page-margin: 16px
```

## Elevation & Depth

Hierarchy relies on **Tonal Layering** and **Low-Contrast Outlines** rather than heavy drop shadows. The base map sits behind a `surface-container-low` (`#1C1A24`) bottom sheet, while cards use `surface-container` (`#201E28`) or `surface-container-lowest` (`#0E0D16`) framed by crisp `1px` `outline-variant` (`#474555` at low opacity) borders. Floating overlays—the top show header, the violet milestone banner, and circular map FABs—use subtle ambient shadows (`0 8px 24px rgba(0, 0, 0, 0.45)`) to separate from the map canvas.

## Shapes

Generous, friendly corner radii soften dark technical surfaces. Cards and action tiles use `16px` (`lg`), inner facility icon tiles and primary CTA buttons use `12px` (`md`), compact badges use `6px` (`sm`), and landmark chips, toggles, FABs, and top notification banners use full pill rounding (`9999px`).

```yaml
rounded:
  sm: 6px
  DEFAULT: 10px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp, tactile, and restrained. Button presses and toggle switches respond within `120ms` to feel immediate in crowded venue conditions, while bottom-sheet detents and floating banners decelerate smoothly over `240ms`.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Direct, reassuring, and scannable at a glance while walking. Avoids filler; leads with venue names, gate codes, operating hours, and walking distances.
- **Capitalisation:** Sentence case for card titles, body copy, and action buttons (`Check a sign`, `Point at any sign.`); uppercase tracked eyebrows for section and facility categories (`YOUR SHOW`, `AT THE VENUE`, `MERCH BOOTH`, `BOX OFFICE`).
- **Numbers & units:** 24-hour time format (`16:30`, `10:00–18:00`) and metric distances (`180 m`, `370 m`, `±15 m`) separated by middots (`·`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Alert** → `@components/alert.html` — `alert-venue-tip`, `alert-info`
- **Badge** → `@components/badge.html` — `badge-live-demo`, `badge-transit-route`, `badge-status-demo`, `badge-status-warning`, `badge-quote`, `badge-landmark-gate`, `badge-landmark-shuttle`, `badge-numeric`, `badge-dot`
- **Banner** → `@components/banner.html` — `banner-step-walk`, `banner-step-transit`, `banner-dismissible`, `banner-info`
- **Button** → `@components/button.html` — `button-primary-next`, `button-primary`, `button-primary-pill`, `button-secondary-ask`, `button-secondary-tinted`, `button-secondary-stops`, `button-primary-alert`, `button-with-icon`, `button-icon-prev`, `button-icon`, `button-icon-fab-primary`, `button-icon-fab-neutral`, `button-icon-add`, `button-tertiary-back`, `button-light-primary-scan`, `button-light-secondary`
- **Card** → `@components/card.html` — `card-transit-live`, `card-illustration`, `card-action`, `card-elevated`, `card-interactive`, `card-interactive-2`, `card-scanner-frame`
- **Carousel** → `@components/carousel.html` — `carousel-default`
- **Progress** → `@components/progress.html` — `progress-segmented-walk`, `progress-segmented-bus`, `progress-linear-transit`
- **Radio** → `@components/radio.html` — `radio-card-group`
- **Select** → `@components/select.html` — `select-custom`, `select-native`
- **Skeleton** → `@components/skeleton.html` — `skeleton-text`, `skeleton-card`
- **Tabs** → `@components/tabs.html` — `tabs-with-icon`, `tabs-with-icon-3d`, `tabs-horizontal`
- **Toggle** → `@components/toggle.html` — `toggle-standard`, `toggle-standard-on`, `toggle-standard-disabled`, `toggle-label`, `toggle-description`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-headline`, `typography-title`, `typography-body`, `typography-body-sm`, `typography-label`, `typography-eyebrow`, `typography-mono`
