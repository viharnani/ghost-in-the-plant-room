---
inclusion: always
---
# Tech stack and conventions

- **App**: Vite + React 18 + TypeScript (strict). Single-page app, fully client-side.
- **Styling**: plain CSS modules or one `src/styles.css` with CSS variables. No UI kit. Dark "séance" palette:
  - background `#0E0B14`, panel `#17121F`, ink `#ECE6F5`, muted `#9C90B0`
  - ghost green `#7CF2B4` (healthy), candle amber `#F2B54A` (warning), blood red `#FF5C6C` (alert), spectral violet `#A98BFF` (accent)
  - Fonts: system UI for body; a display font for headings is optional (self-host, no Google Fonts CDN).
- **Charts**: hand-rolled SVG sparklines (no chart library).
- **Tests**: Vitest + **fast-check** for property-based tests. Every module in `src/sim`, `src/decoder`, `src/rules`, `src/ghost` has tests. Run with `npm test`.
- **Deploy**: GitHub Pages via GitHub Actions (`.github/workflows/deploy.yml`), `base` set in `vite.config.ts` to `/<repo-name>/`.
- **Optional AI**: if the user pastes a Gemini API key in Settings (stored only in `localStorage`), unanswered "Ask the Ghost" questions may be sent to Gemini with the current plant snapshot. The app must be fully usable with no key: rule-based answers first, and a clear "AI key not set" note.

## Code rules
- Pure functions for all domain logic (simulator step, decoder, rules, ghost answers) so they are testable without the DOM.
- No `any`. Export types from `src/types.ts`.
- Deterministic simulation: seeded RNG (`mulberry32`), time passed in explicitly. Never call `Date.now()` inside domain code.
- Money in INR, energy in kWh, power in kW, temperatures in °C. Tariff constant `TARIFF_INR_PER_KWH = 9` in `src/config.ts`.
- Keep components small; no file over ~250 lines.
- Accessibility: colour is never the only signal (icons/labels too), contrast AA, keyboard reachable.
