// Property-based tests for cost calculation

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { calculateCost, wastePerNight, wastePerMonth } from './cost';
import { TARIFF_INR_PER_KWH } from '../config';

describe('Cost calculation properties', () => {
  /**
   * Property 4: Cost non-negative and proportional
   * For any kWh >= 0, cost(kWh) = kWh × tariff and SHALL be >= 0
   * **Validates: Requirements 4.1**
   */
  it('Property 4: cost is non-negative and proportional to kWh', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0, max: 100000, noNaN: true }), // kWh values from 0 to 100,000
        (kWh) => {
          const cost = calculateCost(kWh);
          
          // Cost must be non-negative
          expect(cost).toBeGreaterThanOrEqual(0);
          
          // Cost must equal kWh × tariff (with floating point tolerance)
          const expectedCost = kWh * TARIFF_INR_PER_KWH;
          expect(Math.abs(cost - expectedCost)).toBeLessThan(0.0001);
          
          // Proportionality: if kWh > 0, then cost > 0
          if (kWh > 0) {
            expect(cost).toBeGreaterThan(0);
          } else {
            expect(cost).toBe(0);
          }
        }
      ),
      { numRuns: 1000 }
    );
  });

  it('waste per night is proportional to hourly rate', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0, max: 1000, noNaN: true }),
        (kwPerHour) => {
          const waste = wastePerNight(kwPerHour);
          expect(waste).toBeGreaterThanOrEqual(0);
          expect(waste).toBe(kwPerHour * 12); // 12-hour night
        }
      )
    );
  });

  it('waste per month is proportional to hourly rate and hours per day', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0, max: 1000, noNaN: true }),
        fc.integer({ min: 1, max: 24 }),
        (kwPerHour, hoursPerDay) => {
          const waste = wastePerMonth(kwPerHour, hoursPerDay);
          expect(waste).toBeGreaterThanOrEqual(0);
          expect(waste).toBe(kwPerHour * hoursPerDay * 30);
        }
      )
    );
  });
});
