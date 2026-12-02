// Convert PlantState to cryptic BMS raw points

import { PlantState, RawPoint } from '../types';

/**
 * Convert plant state to raw BMS points with cryptic legacy names
 * Point names deliberately use obscure BMS conventions to demonstrate decoder value
 * @param state - Current plant state
 * @returns Array of raw points with cryptic names
 */
export function toRawPoints(state: PlantState): RawPoint[] {
  const points: RawPoint[] = [];

  // Chillers: power and status
  for (const chiller of state.chillers) {
    points.push({
      name: `${chiller.id}_KW`,
      value: chiller.kW,
    });
    points.push({
      name: `${chiller.id}_STAT`,
      value: chiller.running ? 1 : 0,
    });
  }

  // Cooling towers: fan speed
  for (const tower of state.towers) {
    points.push({
      name: `${tower.id}_FAN_SPD`,
      value: tower.fanSpeed,
    });
  }

  // Pumps: status and speed
  for (const pump of state.pumps) {
    points.push({
      name: `${pump.id}_STAT`,
      value: pump.running ? 1 : 0,
    });
    points.push({
      name: `${pump.id}_VFD_SPD`,
      value: pump.speed,
    });
  }

  // AHUs: fan speed, heating valve, cooling valve
  for (const ahu of state.ahus) {
    points.push({
      name: `${ahu.id}_FAN_SPD`,
      value: ahu.fanSpeed,
    });
    points.push({
      name: `${ahu.id}_HTG_VLV`,
      value: ahu.heatingValve,
    });
    points.push({
      name: `${ahu.id}_CLG_VLV`,
      value: ahu.coolingValve,
    });
  }

  // Meter: cumulative energy
  points.push({
    name: 'MTR_KWH',
    value: state.meter.kWh,
  });

  // Temperatures: outside air, chilled water supply, chilled water return
  points.push({
    name: 'OAT',
    value: state.oat,
  });
  points.push({
    name: 'CHWS_T',
    value: state.chws_t,
  });
  points.push({
    name: 'CHWR_T',
    value: state.chwr_t,
  });

  return points;
}
