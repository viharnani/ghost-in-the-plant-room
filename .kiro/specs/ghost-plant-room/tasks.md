# Implementation Plan

- [ ] 1. Scaffold the project
  - Vite + React 18 + TypeScript strict, Vitest, fast-check, `npm test` / `npm run build` scripts
  - `vite.config.ts` with `base: '/ghost-in-the-plant-room/'`
  - MIT LICENSE, `.gitignore`
  - _Requirements: 6.1, 6.3_

- [ ] 2. Shared types and config
  - `src/types.ts` and `src/config.ts` exactly as in design.md
  - _Requirements: 3.2, 4.1_

- [ ] 3. Plant simulator
  - [ ] 3.1 `src/sim/rng.ts` (mulberry32) and `src/sim/plant.ts` with createPlant/step, diurnal load, chiller staging, towers, pumps, AHUs, meter, OAT
  - [ ] 3.2 Fault injection for all 6 FaultIds
  - [ ] 3.3 `src/sim/points.ts` producing the cryptic raw point list
  - [ ] 3.4 Property test 3 (physical sanity) with fast-check
  - _Requirements: 1.2, 1.3, 4.3_

- [ ] 4. Decoder
  - [ ] 4.1 `src/decoder/lexicon.ts` from the BMS steering file
  - [ ] 4.2 `src/decoder/decode.ts`
  - [ ] 4.3 Unit tests for every raw point the simulator emits (all decode with high confidence)
  - [ ] 4.4 Property tests 1 and 2
  - _Requirements: 2.1, 2.2, 2.4_

- [ ] 5. Waste rules
  - [ ] 5.1 `src/rules/cost.ts` + property test 4
  - [ ] 5.2 `src/rules/rules.ts` with the 6 rules, evidence, fix text and INR estimate
  - [ ] 5.3 Property tests 5 and 6
  - _Requirements: 4.1, 4.2, 4.3_

- [ ] 6. Ask the Ghost engine
  - [ ] 6.1 `src/ghost/intents.ts` + `src/ghost/answer.ts` covering the 6 intents in Req 5.1 with citations
  - [ ] 6.2 `src/ghost/gemini.ts` optional call (key from localStorage), never required
  - [ ] 6.3 Unit tests for each intent
  - _Requirements: 5.1–5.5_

- [ ] 7. UI
  - [ ] 7.1 `styles.css` séance theme from tech.md
  - [ ] 7.2 SummonScreen with scan animation
  - [ ] 7.3 Dashboard: totals bar, EquipmentCard + Sparkline, TimeControls (1×/60×/600×, jump to 02:00 / 14:00)
  - [ ] 7.4 AlertList (active + resolved), HauntPanel (fault toggles)
  - [ ] 7.5 GhostChat with suggested-question chips and Settings for optional Gemini key
  - [ ] 7.6 Rosetta table (raw → decoded, filter by equipment)
  - [ ] 7.7 Responsive check at 1280×720 and 390 px
  - _Requirements: 1.1, 1.4, 2.3, 3.1–3.4, 4.4, 5.5_

- [ ] 8. Delivery
  - [ ] 8.1 `.github/workflows/deploy.yml` building and publishing to GitHub Pages
  - [ ] 8.2 README: Resurrection story, screenshots placeholders, run instructions, "How we used Kiro" section (specs, steering, hooks, property-based tests)
  - _Requirements: 6.1, 6.2, 6.4_
