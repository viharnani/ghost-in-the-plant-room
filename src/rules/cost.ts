// Cost calculation utilities for energy waste estimation

import { TARIFF_INR_PER_KWH } from '../config';

/**
 * Calculate cost in INR for a given kWh consumption
 * @param kWh - Energy consumption in kilowatt-hours (must be >= 0)
 * @returns Cost in INR (always >= 0)
 */
export function calculateCost(kWh: number): number {
  if (kWh < 0) {
    throw new Error('kWh must be non-negative');
  }
  return kWh * TARIFF_INR_PER_KWH;
}

/**
 * Estimate waste per night for given hourly waste rate
 * Assumes 12-hour night period (19:00 to 7:00)
 * @param wasteKwPerHour - Waste rate in kW
 * @returns Waste in kWh per night
 */
export function wastePerNight(wasteKwPerHour: number): number {
  return wasteKwPerHour * 12; // 12-hour night
}

/**
 * Estimate waste per month for given hourly waste rate
 * @param wasteKwPerHour - Waste rate in kW
 * @param hoursPerDay - Hours of waste per day (default 24)
 * @returns Waste in kWh per month (30 days)
 */
export function wastePerMonth(wasteKwPerHour: number, hoursPerDay: number = 24): number {
  return wasteKwPerHour * hoursPerDay * 30; // 30 days
}
