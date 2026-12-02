// Configuration constants for Ghost in the Plant Room

// Energy tariff (INR per kWh)
export const TARIFF_INR_PER_KWH = 9;

// Chiller capacity (tons of refrigeration)
export const CHILLER_TR = 350;

// Occupied hours definition
// Building is occupied Monday-Friday 7:00-19:00
export function isOccupiedHour(t: number): boolean {
  const date = new Date(t * 1000);
  const day = date.getDay(); // 0 = Sunday, 6 = Saturday
  const hour = date.getHours();
  
  // Weekend check: 0 (Sunday) or 6 (Saturday)
  if (day === 0 || day === 6) {
    return false;
  }
  
  // Weekday occupied hours: 7:00-19:00 (7 AM to 7 PM)
  return hour >= 7 && hour < 19;
}
