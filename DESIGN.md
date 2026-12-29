# Chaldea Farm Tracker: Design System

Adapted from the dark monochrome foundation and hairline technical spec grammar of the user's reference `DESIGN.md`, reshaped for a data-dense Fate/Grand Order farming tracker and AP planner.

## Design Read & Dials

- **Product**: Client-side Fate/Grand Order servant material calculator, inventory ledger, Free Quest advisor, and AP completion planner.
- **Visual language**: True-black monochrome instrument ledger with crisp hairline borders, technical `01`..`04` section counters, razor-thin progress lines, tabular numeric alignment, and restrained semantic rarity/status hues.
- **Dial**: `ENERGY 2 / RHYTHM 2 / MOTION 1`
  - **ENERGY 2**: High-contrast white-on-black anchors and Champagne Gold telemetry highlights without neon or glow.
  - **RHYTHM 2**: Structured dark ledger with asymmetric summary bands, a featured `#1` overlap node, and hairline-divided spec rows (no nested box-inside-box clutter).
  - **MOTION 1**: Crisp hover/focus feedback and quick `140ms` opacity/transform tab transitions; respects `prefers-reduced-motion`.
- **Density**: `7/10` (compact and scannable for multi-column tables and numeric inputs, with generous `44px` tap targets on mobile).

## Colors

All text pairings meet WCAG AA (`>= 4.5:1` for normal text, `>= 3:1` for large text) against `#000000` and `#0A0A0A`.

| Role | Token | Value | Notes |
| --- | --- | --- | --- |
| Canvas | `--bg-canvas` | `#000000` | Primary page background |
| Elevated surface | `--bg-surface` | `#0A0A0A` | Cards, panels, sticky bars, dropdowns |
| Well / nested band | `--bg-well` | `#111111` | Table headers, expanded breakdown bands, input wells |
| Hover surface | `--bg-hover` | `#171717` | Row and control hover states |
| Hairline subtle | `--border-subtle` | `#222222` | Structural row dividers and container edges (`rgba(255,255,255,0.13)`) |
| Hairline strong | `--border-strong` | `#363636` | Interactive borders, active outlines (`rgba(255,255,255,0.21)`) |
| Text primary | `--text-primary` | `#FFFFFF` | Headings, primary values, primary button fill |
| Text secondary | `--text-secondary` | `#B3B3B3` | Body text, secondary values (~10:1 on black) |
| Text muted | `--text-muted` | `#8C8C8C` | Labels, captions, metadata (~6.2:1 on black, fixes the 0.4 alpha contrast fail) |
| Accent (single) | `--accent-gold` | `#E5B567` | Champagne Gold for QP totals, active progress lines, and key completion telemetry only |
| Primary action | `--action-primary-bg` / `--action-primary-fg` | `#FFFFFF` / `#000000` | Inverted high-contrast primary pill button |
| Deficit / destructive | `--status-danger` | `#F87171` | Material deficits, remove actions, error toasts |
| Sufficient / ready | `--status-ok` | `#4ADE80` | Fully stocked materials, on-track schedules, `+1 Drop` confirmation |
| Warning / fallback | `--status-warn` | `#FBBF24` | Short AP deadlines, offline sample indicators |
| Rarity Gold | `--rarity-gold` | `#D4A853` | Material thumbnail ring only |
| Rarity Silver | `--rarity-silver` | `#A1A1AA` | Material thumbnail ring only |
| Rarity Bronze | `--rarity-bronze` | `#C4835A` | Material thumbnail ring only |

## Typography

- **UI & Headings**: `IBM Plex Sans` (`400`, `500`, `600`, `700`), engineered humanist sans built for high-density data interfaces and clear table scanning.
- **Technical Specs, Counters & Numbers**: `JetBrains Mono` (`400`, `500`, `600`) with `font-variant-numeric: tabular-nums` strictly for AP, APD, QP, drop rates, level ranges, and `01`/`02`/`03` index markers.
- **Scale**:
  - Brand / H1: `1.125rem` (`18px`) in header, `clamp(1.75rem, 3vw, 2.25rem)` section focal readouts
  - Section H2: `1.125rem`–`1.25rem` (`18–20px`), weight `600`, tracking `-0.02em`
  - Card H3: `0.9375rem`–`1rem` (`15–16px`), weight `600`
  - Body / Table: `0.875rem` (`14px`) / `1.5`
  - Compact controls / labels: `0.75rem` (`12px`)–`0.8125rem` (`13px`)

## Shapes, Elevation & Dividers

- **Border radius** (fixes the `9999px` card clipping bug from the reference template):
  - Containers / Cards: `10px`
  - Inputs / Selects / Thumbnails / Secondary buttons: `6px`
  - Primary CTA & Region switcher pills: `9999px` (selective nod to the source pill button)
- **Elevation**: Flat luminance layering (`#000000` -> `#0A0A0A` -> `#111111`) plus `1px` crisp hairlines. Shadows only on floating layers (search dropdown, toast stack).
- **Glassmorphism cap**: `backdrop-blur-md` on the sticky header only (1 element). All data cards and tables remain opaque.
- **Identity motif**: Hairline horizontal/vertical dividers (`divide-y`, `border-t`, `border-r`), `01`..`04` monospace index prefixes, and `2px` progress lines instead of nested bordered boxes.

## Layout & Responsive Contract

- **Max width**: `1280px` (`max-w-7xl`), centered, `px-4 sm:px-6`.
- **Base height**: `min-h-[100dvh]` (never `h-screen`).
- **Navigation**:
  - Desktop (`>= 640px`): sticky single-row header + horizontal indexed underline tabs (`01 My Servants`, `02 Materials & Inventory`, `03 Farming Advisor`).
  - Mobile (`< 640px`): compact header + fixed bottom 3-tab bar with safe-area padding (`pb-[env(safe-area-inset-bottom)]`); `<main>` reserves bottom clearance so no row is obscured.
- **Touch targets**: Minimum `44px` hit height on mobile controls, clear gaps between adjacent buttons, zero hover-only affordances.
- **Breakpoints**: Mobile (`< 640px`) single column -> Tablet (`640px–1023px`) 2-column / scrollable ledger -> Desktop (`>= 1024px` / `1280px`) asymmetric splits and 2-column roster grid.
- **z-index**: base (`0`), sticky header (`30`), mobile bottom nav (`35`), dropdown (`40`), toast (`50`).

## Accessibility & Performance Rules

- Visible `2px solid #FFFFFF` focus ring with `2px` offset on `:focus-visible`.
- Base `cursor: pointer` on enabled interactive controls; `cursor: not-allowed` when disabled.
- All images declare explicit `width` and `height` attributes (or `aspect-square`) to avoid CLS.
- Keyboard support: Tab navigation, Enter/Space activation, `Escape` closes the Servant search dropdown.
- Reduced motion: `<MotionConfig reducedMotion="user">` and `@media (prefers-reduced-motion: reduce)` disable non-essential transitions and shimmers.
- Copy: concise, specific, no em dashes, no emojis in UI, no fabricated metrics.

## Decisions Log

- **True-black canvas + thin borders**: Retained directly from the user's reference `DESIGN.md` preference for focused darkroom readability.
- **Dropped full-screen background video & `Orbitron`**: A daily farming tracker needs fast visual scanning and numeric legibility rather than showcase chrome.
- **Added Champagne Gold + semantic rarity/status hues**: Monochrome alone cannot distinguish FGO Gold/Silver/Bronze material tiers, missing deficits, or ready stock.
- **Flattened nested borders into hairline dividers**: Reduces visual noise inside Servant cards, planner panels, and party specs while sharpening the technical-ledger aesthetic.
