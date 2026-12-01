# Design: Ghost in the Plant Room

## Architecture
Everything runs in the browser. Domain logic is pure TypeScript, UI is React.

```
src/
  types.ts            shared types (Point, RawPoint, Decoded, PlantState, Alert, Fault, Answer)
  config.ts           TARIFF_INR_PER_KWH = 9, CHILLER_TR = 350, occupied hours
  sim/
    rng.ts            mulberry32 seeded RNG
    plant.ts          createPlant(seed), step(state, dtSeconds, faults) -> state
    points.ts         toRawPoints(state) -> RawPoint[]  (cryptic names + values)
  decoder/
    lexicon.ts        equipment + suffix dictionaries, Brick classes
    decode.ts         decode(name) -> Decoded
  rules/
    rules.ts          6 waste rules: (history, decodedPoints, t) -> Alert | null
    cost.ts           kWh and INR estimates
  ghost/
    intents.ts        intent matching (regex/keywords)
    answer.ts         answer(question, snapshot) -> Answer
    gemini.ts         optional fetch to Gemini (only if key present)
  ui/
    App.tsx           screens: Summon -> Dashboard
    SummonScreen.tsx  scan animation listing raw points
    Dashboard.tsx     totals, equipment cards, alerts, ghost chat, rosetta
    EquipmentCard.tsx, Sparkline.tsx, AlertList.tsx, GhostChat.tsx, Rosetta.tsx, HauntPanel.tsx, TimeControls.tsx
  styles.css
```

## Data model
```ts
type RawPoint = { name: string; value: number };              // e.g. { name: 'CH2_KW', value: 214.6 }
type Decoded = { name: string; equipment: string; equipmentId: string; description: string;
                 unit: string | null; brick: string; confidence: 'high'|'medium'|'low' };
type PlantState = { t: number /* sim epoch seconds */; seed: number; rngState: number;
                    chillers: Chiller[]; towers: Tower[]; pumps: Pump[]; ahus: Ahu[]; meter: Meter; oat: number;
                    starts: Record<string, number[]> /* start timestamps for short-cycle rule */ };
type FaultId = 'nightTowerFan'|'simultaneousHeatCool'|'lowDeltaT'|'shortCycle'|'setpointDrift'|'afterHoursAhu';
type Alert = { id: string; rule: FaultId; title: string; equipmentId: string; evidence: {name: string; value: number; unit: string|null}[];
               wasteKwh: number; wasteInr: number; per: 'night'|'month'; fix: string; since: number; resolvedAt?: number };
type Answer = { text: string; cites: string[]; source: 'rules'|'ai'|'none' };
```

## Simulator
- Sim clock starts Tue 10:00. Diurnal cooling load = f(hour, OAT): high 12:00–16:00, near zero at night.
- Chiller staging: CH1 on above 15% plant load, CH2 on above 55%. kW = load% × 350 × 0.65 / 100 (+ noise).
- Faults modify behaviour: `nightTowerFan` forces CT1 fan 100% at night; `simultaneousHeatCool` opens AHU2 heating valve 45% while cooling; `lowDeltaT` makes CHWR_T ≈ CHWS_T + 2; `shortCycle` toggles CH2 every 10 sim-minutes; `setpointDrift` sets CHWS_T 5 °C; `afterHoursAhu` keeps AHU3 fan 80% at night.
- History ring buffer of last 360 snapshots (for sparklines and rules).

## Decoder
Tokenise on `_`; match the longest known equipment prefix, then the longest known suffix sequence (e.g. `CHWS_T`, `VFD_SPD`). Confidence: high if equipment and suffix both known, medium if one known, low otherwise.

## Correctness properties (property-based tests with fast-check)
### Property 1: Decoder determinism
_For any_ point name, decode(name) SHALL equal decode(name). **Validates: Req 2.4**
### Property 2: No invented units
_For any_ name containing an unknown suffix token, decode(name).unit SHALL be null and confidence SHALL be 'low'. **Validates: Req 2.2**
### Property 3: Simulator physical sanity
_For any_ seed and any sequence of steps and faults, all powers SHALL be ≥ 0, speeds/valves within 0–100, temperatures within −10..60 °C, cumulative kWh non-decreasing. **Validates: Req 1.3, 3.2**
### Property 4: Cost non-negative and proportional
_For any_ kWh ≥ 0, cost(kWh) = kWh × tariff and SHALL be ≥ 0. **Validates: Req 4.1**
### Property 5: Rules are silent on a healthy plant
_For any_ seed with no faults injected, during occupied hours no waste rule except possibly low ΔT SHALL fire. **Validates: Req 4.1**
### Property 6: Every injected fault is detected
_For each_ fault, injecting it and advancing to its demonstration time SHALL produce the matching alert within 30 simulated minutes. **Validates: Req 4.3**

## UI notes
- Summon screen: old green-phosphor terminal printing discovered points, then the dashboard "materialises".
- Dashboard grid: totals bar, equipment cards (2–3 columns desktop, 1 column phone), right rail with Haunting Alerts and Ask the Ghost. Rosetta table in a tab.
- Theme copy: "The plant is restless" (alerts), "The spirits are calm" (no alerts).
