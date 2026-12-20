---
name: "STUDIO — Recording & Artist Management"
description: "Tactile, high-contrast studio operations dashboard pairing warm stone surfaces, obsidian floating panels, and vibrant studio orange accents."
---

## Overview

STUDIO is a music production and artist roster workspace designed with crisp geometric clarity, warm neutral surfaces, and bold obsidian-and-orange focal anchors. The interface balances scannable roster and session cards on a warm stone canvas with floating dark-surface collaboration tools (live schedule scrubber, active video call, and timestamped session notes).

## Colors

The palette pairs a warm stone light canvas with pure white cards, deep obsidian floating panels, and a signature studio orange accent used for active schedule timelines, live session cards, and popularity indicators.

```yaml
colors:
  brand-orange: "#FF5719"
  brand-orange-soft: "#FF8B66"
  brand-orange-tint: "#FFEDE8"
  primary: "#141414"
  on-primary: "#FFFFFF"
  surface: "#F2F2F0"
  on-surface: "#141414"
  surface-card: "#FFFFFF"
  surface-muted: "#E6E6E4"
  surface-subtle: "#EAEAE8"
  dark-panel: "#141414"
  dark-card: "#1F1F1F"
  dark-elevated: "#262626"
  on-dark: "#FFFFFF"
  on-dark-muted: "#A3A3A3"
  text-muted: "#666666"
  text-subtle: "#6E6E6E"
  border-hairline: "#E8E8E6"
  status-positive-bg: "#D8F3DC"
  status-positive-text: "#2D6A4F"
  status-alert-bg: "#FFE5D9"
  status-alert-text: "#C92A2A"
  status-scheduled: "#3B82F6"
  status-completed: "#10B981"
  status-upcoming: "#9CA3AF"
  danger: "#CA3939"
```

## Typography

Headlines and brand marks use **Red Hat Text** for clean geometric precision, paired with **Instrument Sans** for dense metadata, filter pills, and session notes, and **Source Code Pro** for timestamps and file sizes.

```yaml
typography:
  display-lg:
    fontFamily: "Red Hat Text"
    fontSize: 44px
    fontWeight: 700
    lineHeight: 48px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Red Hat Text"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.25px
  metric-lg:
    fontFamily: "Instrument Sans"
    fontSize: 36px
    fontWeight: 400
    lineHeight: 40px
    letterSpacing: -0.5px
  metric-lg-mobile:
    fontFamily: "Instrument Sans"
    fontSize: 28px
    fontWeight: 400
    lineHeight: 32px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Red Hat Text"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.2px
  title-lg:
    fontFamily: "Red Hat Text"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "Red Hat Text"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 16px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 14px
  label-xs:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 12px
  mono-sm:
    fontFamily: "Source Code Pro"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 14px
```

## Layout & Spacing

A desktop-first fluid workspace grid anchored by a full-width pill schedule header, a left floating circular icon rail, a primary two-row card workspace (Artists and Today's Sessions), and a floating right-hand collaboration column (live video call and Session Notes).

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 20px
  section: 24px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies on tonal surface separation (warm stone background `#F2F2F0` beneath pure white `#FFFFFF` cards) and high-contrast obsidian floating panels (`#141414`) with soft ambient drop shadows (`0 20px 40px -12px rgba(20, 20, 20, 0.28)`). Cards use crisp, borderless fills or subtle 1px hairline rings on circular action buttons.

## Shapes

Generous, tactile pill and super-rounded geometry defines every control: full pills (`9999px`) for navigation bars, filter chips, status dropdowns, and icon buttons, paired with `24px` card corners and `16px` media thumbnails.

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 16px
  lg: 20px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Interactions are immediate and tactile: pill filters and circular icon buttons respond within 120ms on hover and press, while floating panels enter with a crisp deceleration curve.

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
```

## Voice & Content Strategy

Direct, studio-native terminology: concise artist roles (`Singer / Songwriter`, `Producer / Beatmaker`), compact timestamps (`28 Mar 2025 · 2:15pm`), and action-oriented status tags (`In Progress`, `Scheduled`, `Upcoming`, `Completed`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Avatar** → `@components/avatar.html` — `avatar-image`, `avatar-editable`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
