// Configuration constants for Ghost in the Plant Room

// Energy tariff (INR per kWh)
export const TARIFF_INR_PER_KWH = 9;

// Chiller capacity (tons of refrigeration)
export const CHILLER_TR = 350;

// Occupied hours (from .kiro/steering/bms-domain.md): 08:00-20:00, Monday-Saturday.
// Sim time is UTC epoch seconds, so UTC getters keep it identical in every browser time zone.
export const OCCUPIED_START_HOUR = 8;
export const OCCUPIED_END_HOUR = 20;

export function simHour(t: number): number {
  return new Date(t * 1000).getUTCHours();
}

export function isOccupiedHour(t: number): boolean {
  const date = new Date(t * 1000);
  const day = date.getUTCDay(); // 0 = Sunday
  const hour = date.getUTCHours();
  if (day === 0) return false;
  return hour >= OCCUPIED_START_HOUR && hour < OCCUPIED_END_HOUR;
}

// Cooling tower fan rated power (kW at 100%); fan power follows the cube law.
export const TOWER_FAN_KW = 15;
export function towerFanKw(speedPct: number): number {
  return TOWER_FAN_KW * Math.pow(Math.max(0, Math.min(100, speedPct)) / 100, 3);
}
