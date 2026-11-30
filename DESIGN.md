# Nocturne Atlas · Design System

## Color Strategy
**Restrained** on a dark After-Hours Museum Gallery surface. Warm umber-charcoal neutrals tinted toward hue 68 (chroma 0.008 to 0.014) so canvases feel lit by museum halogen spots rather than cold blue monitor glow. Never pure `#000` or `#fff`.

### Semantic OKLCH Tokens
- `--bg-canvas`: `oklch(0.145 0.009 68)` (map fallback / deep gallery floor)
- `--bg-surface`: `oklch(0.185 0.010 68)` (docked drawer, floating controls)
- `--bg-surface-2`: `oklch(0.225 0.011 68)` (hover rows, input fields, museum section bands)
- `--bg-surface-3`: `oklch(0.265 0.012 68)` (active pills, pressed controls)
- `--border-subtle`: `oklch(0.30 0.012 68 / 0.55)`
- `--border-strong`: `oklch(0.38 0.014 68 / 0.75)`
- `--text-primary`: `oklch(0.935 0.009 78)` (warm alabaster)
- `--text-secondary`: `oklch(0.735 0.010 74)`
- `--text-muted`: `oklch(0.575 0.010 70)`
- `--accent`: `oklch(0.77 0.115 76)` (museum brass / warm ochre, used strictly for active selection, primary action, and saved bookmarks)
- `--accent-soft`: `oklch(0.77 0.115 76 / 0.14)`
- `--accent-ink`: `oklch(0.16 0.015 68)`
- `--danger`: `oklch(0.67 0.14 25)`

## Typography
- **UI Family**: `Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif` (all buttons, labels, metadata, search, pills, tabular numbers).
- **Artwork Title Family**: `'Cormorant Garamond', Georgia, serif` (used strictly for painting titles and city headings in the curatorial drawer, never in UI controls or data labels).
- **Scale**: Fixed rem scale (0.75rem, 0.8125rem, 0.875rem, 1rem, 1.25rem, 1.625rem). Prose capped at 65ch. `font-variant-numeric: tabular-nums` on all years, dimensions, and counts.

## Layout & Elevation
- Full-viewport interactive MapLibre map (`100vw x 100dvh`).
- Top floating command bar (max-width 680px, solid `--bg-surface` with crisp 1px border, no decorative glassmorphism) containing unified search, era filter pills, Random Tour, and Bucket List toggle.
- Docked right curatorial drawer (`440px` wide on desktop, bottom sheet on mobile) with smooth 220ms `cubic-bezier(0.22, 1, 0.36, 1)` transform transition.
- In-drawer transition from City Painting List to Painting Detail + full-bleed Pan/Zoom Loupe overlay.
- Zero nested cards, zero thick side-stripe borders, zero gradient text.
