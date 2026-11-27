# Phase 2 report: design system and shell

Result: **PASS WITH WARNINGS** (no real-browser visual or axe verification was possible in the build environment).

## Delivered
Tokens (`design/tokens.css`), Tailwind token mapping, 26 UI primitives/components, responsive shell (fixed sidebar >= 1024 px, drawer below), breadcrumbs, centralised navigation with planned modules rendered as non-links labelled "Planned", landing page, auth layout and pages, overview shell, household page, settings page, status page, error/not-found boundaries, localisation structure.

## Criteria
| Criterion | Evidence |
|---|---|
| Routes render | production build lists all routes; public routes 200 in live smoke test |
| Navigation works | links only for implemented routes; planned items are `aria-disabled` spans |
| Responsive / no overflow at 360 px | layout uses `min-w-0`, wrapping, scroll containers for tables, `overflow-x: hidden` guard; Playwright overflow spec written but **not executed** |
| Tokens used | no literal colours in components; hardcoding audit clean |
| Validation, loading, error, empty states | implemented and unit-tested |
| Accessibility foundations | see frontend architecture; component tests assert roles, ARIA wiring and keyboard operation |
| No fabricated metrics | overview shows truthful "not yet available" panels; landing contains no statistics; e2e asserts no `AQI <number>` text |
| No dead controls | every button has behaviour; the Hindi option is shown disabled with an explanation |
| Not a generic AI dashboard | warm off-white, forest green, serif/sans pairing, contour motif, flat bordered cards, no gradients/glass |

## Deviations
Chart container not built (ADR-005 item 9). Sliders are used for budget only.

## Warnings
Colour contrast pairs were chosen by design to meet AA but not measured by a tool. Run axe and a manual screen-reader pass before release.
