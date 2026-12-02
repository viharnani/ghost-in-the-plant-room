# 👻 Ghost in the Plant Room

**Kiroween 2026 · Resurrection category** · **[Live demo](https://viharnani.github.io/ghost-in-the-plant-room/)** · MIT licence

Thousands of buildings in India still run on 1990s building-automation panels. The vendor is gone, the manuals are lost, and the points have names like `CH2_KW`, `CT1_FAN_SPD` and `PNL_BATT_V`. Nobody knows what the panel is doing, so nobody sees the cooling tower that runs all night or the air handler that heats and cools at the same time.

**Ghost in the Plant Room brings the dead controller back to life.** Summon it, and it:

1. **Discovers and decodes** every cryptic point into equipment, meaning, unit, Brick class and a confidence level. It never guesses a unit it doesn't know.
2. **Shows the plant live** on a séance dashboard: chillers, towers, pumps and AHUs with status, sparklines, total kW, today's kWh and ₹, and kW/TR efficiency.
3. **Raises haunting alerts** for six real energy-waste patterns, each with the evidence points, a rupee estimate and the fix an engineer would make.
4. **Answers plain-English questions** ("Is anything wrong?", "Why is chiller 1 using more power?") from live data, citing the points it used. An optional Gemini key handles anything the rules can't.

No backend, no API key needed. It runs entirely in the browser against a deterministic simulated 2 × 350 TR office plant.

![Dashboard](docs/dashboard.png)

## Try the demo in 60 seconds

1. Open the [live demo](https://viharnani.github.io/ghost-in-the-plant-room/) and click **Summon the controller**.
2. In **Haunt the plant**, tick *Cooling tower fan stuck on at night* and *AHU3 left running after hours*.
3. Click **☾ Tonight 02:00**. The plant becomes restless: two alerts, about ₹75,000 a month of waste.
4. Click the chip **Is anything wrong?**. The Ghost explains both problems, how to fix them, and which points it read.
5. Open the **Rosetta** tab to see every raw point decoded, including undocumented registers marked medium or low confidence.

| Haunted plant at 02:00 | Rosetta decoder | Phone |
|---|---|---|
| ![Haunted](docs/haunted.png) | ![Rosetta](docs/rosetta.png) | ![Phone](docs/phone.png) |

## The six waste rules

From [`.kiro/steering/bms-domain.md`](.kiro/steering/bms-domain.md):

| Rule | Trigger | Typical fix |
|---|---|---|
| Night cooling-tower fan | Tower fan > 30% with both chillers off | Interlock tower to chiller status |
| Simultaneous heat / cool | AHU heating and cooling valves both > 20% | Deadband, check passing valve |
| Low chilled-water ΔT | CHWR − CHWS < 3 °C while chillers run | Find valves stuck open, bypasses |
| Chiller short-cycling | More than 4 starts in an hour | Minimum run/off timers |
| Setpoint drift | CHWS below 6 °C | Reset to 7 °C (about 2.5% energy per °C) |
| After-hours AHU | AHU fan > 40% outside 08:00–20:00 Mon–Sat | Restore occupancy schedule |

Waste is costed at ₹9/kWh (`src/config.ts`). Tower fans follow the cube law.

## How we used Kiro

The project was built spec-first. Everything Kiro needed is in [`.kiro/`](.kiro):

- **Spec** ([`.kiro/specs/ghost-plant-room/`](.kiro/specs/ghost-plant-room)):
  - `requirements.md`: 6 requirements written as EARS acceptance criteria.
  - `design.md`: architecture, data model and **6 correctness properties**.
  - `tasks.md`: the 8-task implementation plan, executed task by task with Kiro's *Start task*.
- **Steering** ([`.kiro/steering/`](.kiro/steering)):
  - `product.md` and `tech.md` are always included. They hold the story, stack, palette, "no `any`", deterministic RNG, and money in INR.
  - `bms-domain.md` is included only when editing `src/{sim,decoder,rules,ghost}`. It is the HVAC knowledge base (equipment, normal behaviour, waste thresholds, the naming dictionary), so the agent never invents HVAC facts.
- **Hooks** ([`.kiro/hooks/`](.kiro/hooks)):
  - Saving a domain file runs the tests and the type-check.
  - An agent hook reviews domain changes against the BMS steering.
  - A stop hook keeps this README in sync.
- **Property-based tests** (fast-check) turn the design's correctness properties into executable checks:
  - Decoder determinism, and no invented units.
  - Simulator physical sanity.
  - Costs are non-negative and proportional.
  - A healthy plant is silent around the clock.
  - Every injected fault is detected within 30 simulated minutes.

  Property 6 caught a real bug: the short-cycle rule could never fire at the simulator's cycling rate. Property 5b caught false night-time alerts during the evening ramp-down.

Kiro generated the specs, steering and hooks workflow, and implemented tasks 1–4 (scaffold, types, simulator, decoder) plus the first pass of the waste rules. Then the free-tier credits ran out, and tasks 5–8 were finished against the same spec, steering and test suite.

## Run locally

```bash
npm ci
npm run dev       # http://localhost:5173/ghost-in-the-plant-room/
npm test          # 116 unit + property-based tests
npm run build     # production build in dist/
```

Every push to `main` deploys to GitHub Pages via [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml).

## Architecture

```
src/
  sim/       seeded plant simulator, raw point names, plant totals
  decoder/   lexicon + longest-prefix/suffix decoder → Brick classes
  rules/     six waste rules, ₹ cost model, alert lifecycle (active → resolved)
  ghost/     intent matcher, cited answers, optional Gemini fallback
  ui/        Summon screen, dashboard, cards, alerts, chat, Rosetta, haunt panel
```

All domain logic is pure TypeScript, testable without a browser. Simulated time is passed in explicitly: no `Date.now()` in domain code.

## Why it matters

Building HVAC is the largest energy load in Indian commercial buildings. The waste patterns here are the ones energy auditors find again and again, and they are invisible on panels nobody can read. The same decoder-plus-rules approach works on real BACnet and Modbus point lists.

Made by [Vihar N](https://github.com/viharnani), a data engineer who builds BMS energy platforms.
