// Property-based tests for waste detection rules

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { checkWasteRules } from './rules';
import { createPlant, step } from '../sim/plant';
import { FaultId } from '../types';
import { isOccupiedHour } from '../config';

describe('Waste detection rules properties', () => {
  /**
   * Property 5: Rules are silent on a healthy plant
   * For any seed with no faults injected, during occupied hours
   * no waste rule except possibly low ΔT SHALL fire
   * **Validates: Requirements 4.1**
   */
  it('Property 5: rules are silent on healthy plant during occupied hours', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 1000000 }), // Random seed
        (seed) => {
          // Create plant with no faults
          let state = createPlant(seed);
          
          // Advance to occupied hours (10:00 AM Tuesday)
          // We're already starting at 10:00 AM Tuesday
          
          // Run for a few hours during occupied time
          const noFaults: FaultId[] = [];
          for (let i = 0; i < 20; i++) {
            state = step(state, 300, noFaults); // 5-minute steps
            
            // Only check during occupied hours
            if (isOccupiedHour(state.t)) {
              const alerts = checkWasteRules([], state);
              
              // Filter out low delta-T alerts (they may occur even on healthy plants)
              const nonDeltaTAlerts = alerts.filter((a) => a.rule !== 'lowDeltaT');
              
              // No other waste rules should fire on a healthy plant during occupied hours
              expect(nonDeltaTAlerts).toHaveLength(0);
            }
          }
        }
      ),
      { numRuns: 50 } // Reduced runs since simulation is involved
    );
  });

  /**
   * Property 6: Every injected fault is detected
   * For each fault, injecting it and advancing to its demonstration time
   * SHALL produce the matching alert within 30 simulated minutes
   * **Validates: Requirements 4.3**
   */
  it('Property 6: nightTowerFan fault is detected', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 100000 }),
        (seed) => {
          let state = createPlant(seed);
          
          // Advance to night time (22:00 / 10 PM)
          // Start is 10:00, advance 12 hours = 43200 seconds
          for (let i = 0; i < 12 * 12; i++) {
            state = step(state, 300, []); // 5-minute steps
          }
          
          // Now inject nightTowerFan fault
          const faults: FaultId[] = ['nightTowerFan'];
          
          // Run for 30 minutes with fault
          let alertFound = false;
          for (let i = 0; i < 6; i++) {
            state = step(state, 300, faults); // 5-minute steps = 30 minutes total
            const alerts = checkWasteRules([], state);
            
            if (alerts.some((a) => a.rule === 'nightTowerFan')) {
              alertFound = true;
              break;
            }
          }
          
          expect(alertFound).toBe(true);
        }
      ),
      { numRuns: 20 }
    );
  });

  it('Property 6: simultaneousHeatCool fault is detected', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 100000 }),
        (seed) => {
          let state = createPlant(seed);
          
          // Stay in occupied hours (we start at 10:00 AM)
          const faults: FaultId[] = ['simultaneousHeatCool'];
          
          // Run for 30 minutes with fault
          let alertFound = false;
          for (let i = 0; i < 6; i++) {
            state = step(state, 300, faults); // 5-minute steps
            const alerts = checkWasteRules([], state);
            
            if (alerts.some((a) => a.rule === 'simultaneousHeatCool')) {
              alertFound = true;
              break;
            }
          }
          
          expect(alertFound).toBe(true);
        }
      ),
      { numRuns: 20 }
    );
  });

  it('Property 6: lowDeltaT fault is detected', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 100000 }),
        (seed) => {
          let state = createPlant(seed);
          
          // Advance to peak hours (14:00 / 2 PM) when chillers should be running
          // Start is 10:00, advance 4 hours = 14400 seconds
          for (let i = 0; i < 4 * 12; i++) {
            state = step(state, 300, []); // 5-minute steps
          }
          
          const faults: FaultId[] = ['lowDeltaT'];
          
          // Run for 30 minutes with fault
          let alertFound = false;
          for (let i = 0; i < 6; i++) {
            state = step(state, 300, faults);
            const alerts = checkWasteRules([], state);
            
            if (alerts.some((a) => a.rule === 'lowDeltaT')) {
              alertFound = true;
              break;
            }
          }
          
          expect(alertFound).toBe(true);
        }
      ),
      { numRuns: 20 }
    );
  });

  it('Property 6: shortCycle fault is detected', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 100000 }),
        (seed) => {
          let state = createPlant(seed);
          
          // Advance to afternoon when load is high enough for CH2
          for (let i = 0; i < 4 * 12; i++) {
            state = step(state, 300, []); // Get to 14:00
          }
          
          const faults: FaultId[] = ['shortCycle'];
          
          // Run for longer to catch multiple cycles
          // Short-cycle toggles every 10 min, need at least 30 min to get 3 starts
          let alertFound = false;
          for (let i = 0; i < 12; i++) {
            state = step(state, 300, faults); // 60 minutes total
            const alerts = checkWasteRules([], state);
            
            if (alerts.some((a) => a.rule === 'shortCycle')) {
              alertFound = true;
              break;
            }
          }
          
          expect(alertFound).toBe(true);
        }
      ),
      { numRuns: 20 }
    );
  });

  it('Property 6: setpointDrift fault is detected', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 100000 }),
        (seed) => {
          let state = createPlant(seed);
          
          // Advance to peak hours when chillers run
          for (let i = 0; i < 4 * 12; i++) {
            state = step(state, 300, []);
          }
          
          const faults: FaultId[] = ['setpointDrift'];
          
          // Run for 30 minutes with fault
          let alertFound = false;
          for (let i = 0; i < 6; i++) {
            state = step(state, 300, faults);
            const alerts = checkWasteRules([], state);
            
            if (alerts.some((a) => a.rule === 'setpointDrift')) {
              alertFound = true;
              break;
            }
          }
          
          expect(alertFound).toBe(true);
        }
      ),
      { numRuns: 20 }
    );
  });

  it('Property 6: afterHoursAhu fault is detected', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 100000 }),
        (seed) => {
          let state = createPlant(seed);
          
          // Advance to night time (22:00)
          for (let i = 0; i < 12 * 12; i++) {
            state = step(state, 300, []);
          }
          
          const faults: FaultId[] = ['afterHoursAhu'];
          
          // Run for 30 minutes with fault
          let alertFound = false;
          for (let i = 0; i < 6; i++) {
            state = step(state, 300, faults);
            const alerts = checkWasteRules([], state);
            
            if (alerts.some((a) => a.rule === 'afterHoursAhu')) {
              alertFound = true;
              break;
            }
          }
          
          expect(alertFound).toBe(true);
        }
      ),
      { numRuns: 20 }
    );
  });

  /**
   * Property 5 (strong form): a healthy plant raises no alert at any hour over 3 days.
   * Guards against false night-time alerts in the evening ramp-down.
   */
  it('Property 5b: healthy plant is silent around the clock', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 1000000 }), (seed) => {
        let state = createPlant(seed);
        for (let i = 0; i < 72 * 12; i++) {
          state = step(state, 300, []);
          expect(checkWasteRules([], state)).toHaveLength(0);
        }
      }),
      { numRuns: 10 }
    );
  });
});
