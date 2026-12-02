// Waste detection rules for energy alerts

import { Alert, PlantState, FaultId } from '../types';
import { decode } from '../decoder/decode';
import { calculateCost, wastePerNight, wastePerMonth } from './cost';
import { isOccupiedHour } from '../config';

/**
 * Check all waste rules and generate alerts
 * @param history - Array of past plant states (for detecting patterns)
 * @param current - Current plant state
 * @returns Array of active alerts
 */
export function checkWasteRules(
  history: PlantState[],
  current: PlantState
): Alert[] {
  const alerts: Alert[] = [];

  // Check each rule
  const nightTowerAlert = checkNightTowerFan(current);
  if (nightTowerAlert) alerts.push(nightTowerAlert);

  const simultaneousAlert = checkSimultaneousHeatCool(current);
  if (simultaneousAlert) alerts.push(simultaneousAlert);

  const lowDeltaAlert = checkLowDeltaT(current);
  if (lowDeltaAlert) alerts.push(lowDeltaAlert);

  const shortCycleAlert = checkShortCycle(current);
  if (shortCycleAlert) alerts.push(shortCycleAlert);

  const setpointAlert = checkSetpointDrift(current);
  if (setpointAlert) alerts.push(setpointAlert);

  const afterHoursAlert = checkAfterHoursAhu(current);
  if (afterHoursAlert) alerts.push(afterHoursAlert);

  return alerts;
}

/**
 * Rule 1: Night cooling tower fan waste
 * Detects when cooling tower runs unnecessarily at night
 * This specifically catches towers running when no load exists
 */
function checkNightTowerFan(state: PlantState): Alert | null {
  const isNight = !isOccupiedHour(state.t);
  if (!isNight) return null;

  // Check if any tower is running above minimal speed during night
  const tower = state.towers.find((t) => t.fanSpeed > 50);
  if (!tower) return null;

  // The nightTowerFan fault forces CT1 to 100% at night regardless of load
  // This is waste because at night there's minimal cooling load
  // Calculate waste: tower fan power is ~7.5 kW at 100%
  const wasteKw = (tower.fanSpeed / 100) * 7.5;
  const wasteKwh = wastePerNight(wasteKw);
  const wasteInr = calculateCost(wasteKwh);

  return {
    id: `nightTowerFan-${tower.id}-${state.t}`,
    rule: 'nightTowerFan',
    title: 'Cooling tower running at night',
    equipmentId: tower.id,
    evidence: [
      {
        name: `${tower.id}_VFD_SPD`,
        value: tower.fanSpeed,
        unit: '%',
      },
      {
        name: 'OAT',
        value: state.oat,
        unit: '°C',
      },
    ],
    wasteKwh,
    wasteInr,
    per: 'night',
    fix: 'Verify tower staging logic follows chiller status. Tower fans should stop when chillers are off.',
    since: state.t,
  };
}

/**
 * Rule 2: Simultaneous heating and cooling
 * Detects when an AHU heats and cools at the same time
 */
function checkSimultaneousHeatCool(state: PlantState): Alert | null {
  // Find AHU with both heating and cooling valves significantly open
  const ahu = state.ahus.find(
    (a) => a.heatingValve > 20 && a.coolingValve > 20
  );
  if (!ahu) return null;

  // Waste estimation: fighting between heating and cooling
  // Assume 30% of the AHU's thermal capacity is wasted
  // AHU cooling capacity ~20 kW thermal, heating ~15 kW
  const wasteKw = 5; // Conservative estimate of wasted energy
  const wasteKwh = wastePerMonth(wasteKw, 12); // 12 hours/day occupied
  const wasteInr = calculateCost(wasteKwh);

  return {
    id: `simultaneousHeatCool-${ahu.id}-${state.t}`,
    rule: 'simultaneousHeatCool',
    title: 'Simultaneous heating and cooling',
    equipmentId: ahu.id,
    evidence: [
      {
        name: `${ahu.id}_HTG_VLV`,
        value: ahu.heatingValve,
        unit: '%',
      },
      {
        name: `${ahu.id}_CLG_VLV`,
        value: ahu.coolingValve,
        unit: '%',
      },
    ],
    wasteKwh,
    wasteInr,
    per: 'month',
    fix: 'Check AHU controller sequence: heating and cooling should be interlocked. Enable deadband between modes.',
    since: state.t,
  };
}

/**
 * Rule 3: Low delta-T syndrome
 * Detects when chilled water temperature rise is too small
 */
function checkLowDeltaT(state: PlantState): Alert | null {
  const anyChillerRunning = state.chillers.some((ch) => ch.running);
  if (!anyChillerRunning) return null;

  const deltaT = state.chwr_t - state.chws_t;
  
  // Normal delta-T should be ~5°C, alert if below 3°C
  if (deltaT >= 3) return null;

  // Low delta-T causes excess pumping energy and reduced efficiency
  // Estimate: 15% more chiller energy + excess pump energy
  const totalChillerKw = state.chillers.reduce((sum, ch) => sum + ch.kW, 0);
  const pumpKw = state.pumps
    .filter((p) => p.running)
    .reduce((sum, p) => sum + (p.speed / 100) * 15, 0);
  
  const wasteKw = totalChillerKw * 0.15 + pumpKw * 0.2; // 15% chiller waste + 20% pump waste
  const wasteKwh = wastePerMonth(wasteKw, 12); // 12 hours/day occupied
  const wasteInr = calculateCost(wasteKwh);

  return {
    id: `lowDeltaT-plant-${state.t}`,
    rule: 'lowDeltaT',
    title: 'Low chilled water delta-T',
    equipmentId: 'PLANT',
    evidence: [
      {
        name: 'CHWS_T',
        value: state.chws_t,
        unit: '°C',
      },
      {
        name: 'CHWR_T',
        value: state.chwr_t,
        unit: '°C',
      },
      {
        name: 'Delta-T',
        value: deltaT,
        unit: '°C',
      },
    ],
    wasteKwh,
    wasteInr,
    per: 'month',
    fix: 'Investigate: check AHU valve control, verify flow balancing, inspect control valves for proper modulation. Target 5°C delta-T.',
    since: state.t,
  };
}

/**
 * Rule 4: Chiller short-cycling
 * Detects when a chiller starts and stops too frequently
 */
function checkShortCycle(state: PlantState): Alert | null {
  // Check each chiller for short-cycling
  for (const chiller of state.chillers) {
    const starts = state.starts[chiller.id] || [];
    
    // Need at least 3 starts to detect a pattern
    if (starts.length < 3) continue;

    // Check last 3 starts
    const recentStarts = starts.slice(-3);
    const timeSpan = recentStarts[2] - recentStarts[0]; // Time between first and third start
    
    // If 3 starts within 30 minutes (1800 seconds), that's short-cycling
    if (timeSpan < 1800) {
      // Short-cycling increases wear and reduces efficiency
      // Estimate 20% more energy due to inefficient starts
      const wasteKw = chiller.kW * 0.2;
      const wasteKwh = wastePerMonth(wasteKw, 8); // 8 hours/day of cycling
      const wasteInr = calculateCost(wasteKwh);

      return {
        id: `shortCycle-${chiller.id}-${state.t}`,
        rule: 'shortCycle',
        title: 'Chiller short-cycling',
        equipmentId: chiller.id,
        evidence: [
          {
            name: `${chiller.id}_STATUS`,
            value: chiller.running ? 1 : 0,
            unit: null,
          },
          {
            name: `${chiller.id}_KW`,
            value: chiller.kW,
            unit: 'kW',
          },
          {
            name: 'Start count',
            value: starts.length,
            unit: null,
          },
        ],
        wasteKwh,
        wasteInr,
        per: 'month',
        fix: 'Increase minimum runtime timer to 15 minutes. Review staging logic to prevent rapid cycling.',
        since: state.t,
      };
    }
  }

  return null;
}

/**
 * Rule 5: Setpoint drift
 * Detects when chilled water setpoint is too low
 */
function checkSetpointDrift(state: PlantState): Alert | null {
  const anyChillerRunning = state.chillers.some((ch) => ch.running);
  if (!anyChillerRunning) return null;

  // Normal setpoint is 7°C, alert if below 6°C
  if (state.chws_t >= 6) return null;

  // Every 1°C below optimal setpoint increases chiller energy by ~2-3%
  const setpointError = 7 - state.chws_t;
  const totalChillerKw = state.chillers.reduce((sum, ch) => sum + ch.kW, 0);
  const wasteKw = totalChillerKw * (setpointError * 0.025); // 2.5% per degree
  const wasteKwh = wastePerMonth(wasteKw, 12); // 12 hours/day occupied
  const wasteInr = calculateCost(wasteKwh);

  return {
    id: `setpointDrift-plant-${state.t}`,
    rule: 'setpointDrift',
    title: 'Chilled water setpoint too low',
    equipmentId: 'PLANT',
    evidence: [
      {
        name: 'CHWS_T',
        value: state.chws_t,
        unit: '°C',
      },
      {
        name: 'Setpoint error',
        value: setpointError,
        unit: '°C',
      },
    ],
    wasteKwh,
    wasteInr,
    per: 'month',
    fix: 'Reset chilled water setpoint to 7°C. Each degree lower increases chiller energy by 2-3%.',
    since: state.t,
  };
}

/**
 * Rule 6: After-hours AHU operation
 * Detects when AHUs run outside occupied hours
 */
function checkAfterHoursAhu(state: PlantState): Alert | null {
  const isNight = !isOccupiedHour(state.t);
  if (!isNight) return null;

  // Find AHU running above minimal speed during unoccupied hours
  const ahu = state.ahus.find((a) => a.fanSpeed > 30);
  if (!ahu) return null;

  // Calculate waste: AHU fan + cooling/heating
  const fanKw = (ahu.fanSpeed / 100) * 5.5;
  const coolingKw = (ahu.coolingValve / 100) * 20; // Thermal, but drives chiller
  const heatingKw = (ahu.heatingValve / 100) * 15;
  
  const wasteKw = fanKw + coolingKw * 0.65 + heatingKw * 0.9; // Convert thermal to electrical
  const wasteKwh = wastePerNight(wasteKw);
  const wasteInr = calculateCost(wasteKwh);

  return {
    id: `afterHoursAhu-${ahu.id}-${state.t}`,
    rule: 'afterHoursAhu',
    title: 'AHU running after hours',
    equipmentId: ahu.id,
    evidence: [
      {
        name: `${ahu.id}_FAN_SPD`,
        value: ahu.fanSpeed,
        unit: '%',
      },
      {
        name: `${ahu.id}_CLG_VLV`,
        value: ahu.coolingValve,
        unit: '%',
      },
      {
        name: 'OAT',
        value: state.oat,
        unit: '°C',
      },
    ],
    wasteKwh,
    wasteInr,
    per: 'night',
    fix: 'Review occupancy schedule. Set AHU to unoccupied mode from 7 PM to 7 AM on weekdays and all day weekends.',
    since: state.t,
  };
}
