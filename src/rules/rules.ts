// Waste detection rules for energy alerts.
// Thresholds come from .kiro/steering/bms-domain.md ("Waste patterns the rules must catch").
// Evidence names are the raw point names emitted by src/sim/points.ts, so the UI can decode them.

import { Alert, PlantState } from '../types';
import { calculateCost, wastePerNight, wastePerMonth } from './cost';
import { isOccupiedHour, towerFanKw } from '../config';

/** Occupied hours per day (08:00 to 20:00). */
const DAY_HOURS = 12;

const AHU_FAN_KW = 5.5;
const AHU_COIL_KW_THERMAL = 20;
const PUMP_KW = 15;

/**
 * Check all six waste rules against the current state.
 * `history` is accepted for rules that need trends; current rules only need `state.starts`.
 */
export function checkWasteRules(_history: PlantState[], current: PlantState): Alert[] {
  return [
    ...checkNightTowerFan(current),
    ...checkSimultaneousHeatCool(current),
    ...checkLowDeltaT(current),
    ...checkShortCycle(current),
    ...checkSetpointDrift(current),
    ...checkAfterHoursAhu(current),
  ];
}

function base(rule: Alert['rule'], equipmentId: string, t: number): Pick<Alert, 'id' | 'rule' | 'equipmentId' | 'since'> {
  return { id: `${rule}-${equipmentId}`, rule, equipmentId, since: t };
}

/** Rule 1: cooling tower fan > 30% while both chillers are off. */
function checkNightTowerFan(s: PlantState): Alert[] {
  if (s.chillers.some((c) => c.running)) return [];
  return s.towers
    .filter((t) => t.fanSpeed > 30)
    .map((t) => {
      const wasteKwh = wastePerNight(towerFanKw(t.fanSpeed));
      return {
        ...base('nightTowerFan', t.id, s.t),
        title: `${t.id} fan running with both chillers off`,
        evidence: [
          { name: `${t.id}_FAN_SPD`, value: t.fanSpeed, unit: '%' },
          { name: 'CH1_STAT', value: 0, unit: null },
          { name: 'CH2_STAT', value: 0, unit: null },
        ],
        wasteKwh,
        wasteInr: calculateCost(wasteKwh),
        per: 'night' as const,
        fix: `Interlock ${t.id} fan to chiller run status (or condenser water temperature) so it stops when the chillers stop. Check for a manual "hand" override on the VFD.`,
      };
    });
}

/** Rule 2: AHU chilled-water valve > 20% and heating valve > 20% together. */
function checkSimultaneousHeatCool(s: PlantState): Alert[] {
  return s.ahus
    .filter((a) => a.heatingValve > 20 && a.coolingValve > 20)
    .map((a) => {
      // The overlap of the two coils is energy spent cooling air that is then reheated.
      const overlapPct = Math.min(a.heatingValve, a.coolingValve);
      const wasteKw = (overlapPct / 100) * AHU_COIL_KW_THERMAL * 2;
      const wasteKwh = wastePerMonth(wasteKw, DAY_HOURS);
      return {
        ...base('simultaneousHeatCool', a.id, s.t),
        title: `${a.id} is heating and cooling at the same time`,
        evidence: [
          { name: `${a.id}_HTG_VLV`, value: a.heatingValve, unit: '%' },
          { name: `${a.id}_CLG_VLV`, value: a.coolingValve, unit: '%' },
        ],
        wasteKwh,
        wasteInr: calculateCost(wasteKwh),
        per: 'month' as const,
        fix: `Check ${a.id} heating valve for a stuck actuator or a passing valve, and add a deadband so heating and cooling sequences can never overlap.`,
      };
    });
}

/** Rule 3: CHWR_T − CHWS_T < 3 °C while a chiller runs. */
function checkLowDeltaT(s: PlantState): Alert[] {
  if (!s.chillers.some((c) => c.running)) return [];
  const deltaT = s.chwr_t - s.chws_t;
  if (deltaT >= 3) return [];
  const chillerKw = s.chillers.reduce((sum, c) => sum + c.kW, 0);
  const pumpKw = s.pumps.filter((p) => p.running).reduce((sum, p) => sum + (p.speed / 100) * PUMP_KW, 0);
  const wasteKw = chillerKw * 0.1 + pumpKw * 0.3;
  const wasteKwh = wastePerMonth(wasteKw, DAY_HOURS);
  return [
    {
      ...base('lowDeltaT', 'PLANT', s.t),
      title: `Low chilled-water ΔT: ${deltaT.toFixed(1)} °C (target 5 °C)`,
      evidence: [
        { name: 'CHWS_T', value: s.chws_t, unit: '°C' },
        { name: 'CHWR_T', value: s.chwr_t, unit: '°C' },
      ],
      wasteKwh,
      wasteInr: calculateCost(wasteKwh),
      per: 'month' as const,
      fix: 'Look for AHU control valves stuck open, open bypass valves or 3-way valves on coils. Fixing ΔT lets you run fewer pumps and chillers for the same load.',
    },
  ];
}

/** Rule 4: a chiller starts more than 4 times in one hour. */
function checkShortCycle(s: PlantState): Alert[] {
  return s.chillers.flatMap((c) => {
    const startsLastHour = (s.starts[c.id] ?? []).filter((t) => t > s.t - 3600).length;
    if (startsLastHour <= 4) return [];
    const wasteKw = Math.max(c.kW, 50) * 0.15;
    const wasteKwh = wastePerMonth(wasteKw, 8);
    return [
      {
        ...base('shortCycle', c.id, s.t),
        title: `${c.id} started ${startsLastHour} times in the last hour`,
        evidence: [
          { name: `${c.id}_STAT`, value: c.running ? 1 : 0, unit: null },
          { name: `${c.id}_KW`, value: c.kW, unit: 'kW' },
        ],
        wasteKwh,
        wasteInr: calculateCost(wasteKwh),
        per: 'month' as const,
        fix: `Set a minimum run time (15 min) and minimum off time on ${c.id}, and widen the staging band so it doesn't stage on and off around one load point.`,
      },
    ];
  });
}

/** Rule 5: CHWS_T below 6 °C (overcooling; ~2.5% chiller energy per °C below 7 °C). */
function checkSetpointDrift(s: PlantState): Alert[] {
  if (!s.chillers.some((c) => c.running) || s.chws_t >= 6) return [];
  const chillerKw = s.chillers.reduce((sum, c) => sum + c.kW, 0);
  const wasteKw = chillerKw * (7 - s.chws_t) * 0.025;
  const wasteKwh = wastePerMonth(wasteKw, DAY_HOURS);
  return [
    {
      ...base('setpointDrift', 'PLANT', s.t),
      title: `Chilled water at ${s.chws_t.toFixed(1)} °C, setpoint is 7 °C`,
      evidence: [
        { name: 'CHWS_T', value: s.chws_t, unit: '°C' },
        { name: 'CH1_KW', value: s.chillers[0]?.kW ?? 0, unit: 'kW' },
      ],
      wasteKwh,
      wasteInr: calculateCost(wasteKwh),
      per: 'month' as const,
      fix: 'Reset the chilled-water supply setpoint to 7 °C and remove any manual override. Each 1 °C colder costs about 2–3% more chiller energy.',
    },
  ];
}

/** Rule 6: AHU fan > 40% during unoccupied hours. */
function checkAfterHoursAhu(s: PlantState): Alert[] {
  if (isOccupiedHour(s.t)) return [];
  return s.ahus
    .filter((a) => a.fanSpeed > 40)
    .map((a) => {
      const wasteKw = (a.fanSpeed / 100) * AHU_FAN_KW + (a.coolingValve / 100) * AHU_COIL_KW_THERMAL * 0.65;
      const wasteKwh = wastePerNight(wasteKw);
      return {
        ...base('afterHoursAhu', a.id, s.t),
        title: `${a.id} running after hours`,
        evidence: [
          { name: `${a.id}_FAN_SPD`, value: a.fanSpeed, unit: '%' },
          { name: `${a.id}_CLG_VLV`, value: a.coolingValve, unit: '%' },
        ],
        wasteKwh,
        wasteInr: calculateCost(wasteKwh),
        per: 'night' as const,
        fix: `Put ${a.id} back on the occupancy schedule (08:00–20:00, Mon–Sat). Look for a timed override that was never cleared.`,
      };
    });
}
