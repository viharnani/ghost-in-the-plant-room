// Unit tests for plant simulator

import { describe, it, expect } from 'vitest';
import { createPlant, step } from './plant';
import { FaultId } from '../types';
import fc from 'fast-check';

describe('createPlant', () => {
  it('should create initial state with given seed', () => {
    const seed = 12345;
    const plant = createPlant(seed);
    
    expect(plant.seed).toBe(seed);
    expect(plant.rngState).toBe(seed);
    expect(plant.chillers).toHaveLength(2);
    expect(plant.towers).toHaveLength(2);
    expect(plant.pumps).toHaveLength(3);
    expect(plant.ahus).toHaveLength(3);
    expect(plant.meter.kWh).toBe(0);
  });
  
  it('should initialize all equipment as off', () => {
    const plant = createPlant(999);
    
    expect(plant.chillers[0].running).toBe(false);
    expect(plant.chillers[1].running).toBe(false);
    expect(plant.chillers[0].kW).toBe(0);
    expect(plant.chillers[1].kW).toBe(0);
    
    expect(plant.towers[0].fanSpeed).toBe(0);
    expect(plant.towers[1].fanSpeed).toBe(0);
    
    expect(plant.pumps[0].running).toBe(false);
    expect(plant.pumps[1].running).toBe(false);
    expect(plant.pumps[2].running).toBe(false);
    
    expect(plant.ahus[0].fanSpeed).toBe(0);
    expect(plant.ahus[1].fanSpeed).toBe(0);
    expect(plant.ahus[2].fanSpeed).toBe(0);
  });
  
  it('should create deterministic initial states for same seed', () => {
    const plant1 = createPlant(777);
    const plant2 = createPlant(777);
    
    expect(plant1).toEqual(plant2);
  });
});

describe('step', () => {
  it('should advance time', () => {
    const plant = createPlant(100);
    const initialTime = plant.t;
    const stepped = step(plant, 60, []);
    
    expect(stepped.t).toBe(initialTime + 60);
  });
  
  it('should be deterministic for same seed and steps', () => {
    const plant1 = createPlant(500);
    const plant2 = createPlant(500);
    
    const stepped1 = step(plant1, 60, []);
    const stepped2 = step(plant2, 60, []);
    
    expect(stepped1).toEqual(stepped2);
  });
  
  it('should accumulate kWh when equipment runs', () => {
    const plant = createPlant(200);
    
    // Step during peak hours (14:00)
    const targetTime = plant.t + (4 * 3600); // +4 hours to 14:00
    let current = plant;
    for (let i = 0; i < 4; i++) {
      current = step(current, 3600, []); // Step by 1 hour
    }
    
    expect(current.meter.kWh).toBeGreaterThan(0);
  });
  
  it('should stage chillers based on load', () => {
    const plant = createPlant(300);
    
    // Step to peak hours (14:00) for high load
    let current = plant;
    for (let i = 0; i < 4; i++) {
      current = step(current, 3600, []);
    }
    
    // At peak, both chillers should be running (load > 55%)
    expect(current.chillers[0].running).toBe(true);
    expect(current.chillers[1].running).toBe(true);
  });
  
  it('should turn off equipment at night', () => {
    const plant = createPlant(400);
    
    // Step to late night time (02:00 = +16 hours from 10:00)
    let current = plant;
    for (let i = 0; i < 16; i++) {
      current = step(current, 3600, []);
    }
    
    // At deep night, load should be minimal
    expect(current.chillers[0].running).toBe(false);
    expect(current.chillers[1].running).toBe(false);
  });
  
  it('should run towers when chillers run', () => {
    const plant = createPlant(500);
    
    // Step to peak hours
    let current = plant;
    for (let i = 0; i < 4; i++) {
      current = step(current, 3600, []);
    }
    
    // Towers should run when chillers run
    if (current.chillers[0].running) {
      expect(current.towers[0].fanSpeed).toBeGreaterThan(0);
    }
    if (current.chillers[1].running) {
      expect(current.towers[1].fanSpeed).toBeGreaterThan(0);
    }
  });
  
  it('should run pumps when chillers run', () => {
    const plant = createPlant(600);
    
    // Step to peak hours
    let current = plant;
    for (let i = 0; i < 4; i++) {
      current = step(current, 3600, []);
    }
    
    // Pumps should run when any chiller runs
    const anyChillerRunning = current.chillers.some((ch) => ch.running);
    if (anyChillerRunning) {
      expect(current.pumps[0].running).toBe(true);
      expect(current.pumps[0].speed).toBeGreaterThan(0);
    }
  });
  
  it('should keep all values within physical bounds', () => {
    const plant = createPlant(700);
    
    // Run for 24 hours
    let current = plant;
    for (let i = 0; i < 24; i++) {
      current = step(current, 3600, []);
      
      // Check chillers
      current.chillers.forEach((ch) => {
        expect(ch.kW).toBeGreaterThanOrEqual(0);
        expect(ch.kW).toBeLessThanOrEqual(500); // Reasonable upper bound
      });
      
      // Check towers
      current.towers.forEach((t) => {
        expect(t.fanSpeed).toBeGreaterThanOrEqual(0);
        expect(t.fanSpeed).toBeLessThanOrEqual(100);
      });
      
      // Check pumps
      current.pumps.forEach((p) => {
        expect(p.speed).toBeGreaterThanOrEqual(0);
        expect(p.speed).toBeLessThanOrEqual(100);
      });
      
      // Check AHUs
      current.ahus.forEach((ahu) => {
        expect(ahu.fanSpeed).toBeGreaterThanOrEqual(0);
        expect(ahu.fanSpeed).toBeLessThanOrEqual(100);
        expect(ahu.heatingValve).toBeGreaterThanOrEqual(0);
        expect(ahu.heatingValve).toBeLessThanOrEqual(100);
        expect(ahu.coolingValve).toBeGreaterThanOrEqual(0);
        expect(ahu.coolingValve).toBeLessThanOrEqual(100);
      });
      
      // Check OAT
      expect(current.oat).toBeGreaterThan(-10);
      expect(current.oat).toBeLessThan(60);
      
      // Check meter
      expect(current.meter.kWh).toBeGreaterThanOrEqual(0);
    }
  });
  
  it('should ensure kWh is non-decreasing', () => {
    const plant = createPlant(800);
    
    let current = plant;
    let previousKwh = 0;
    
    for (let i = 0; i < 48; i++) {
      current = step(current, 1800, []); // 30 minute steps
      expect(current.meter.kWh).toBeGreaterThanOrEqual(previousKwh);
      previousKwh = current.meter.kWh;
    }
  });
});

describe('step with faults', () => {
  it('should force tower fan at night with nightTowerFan fault', () => {
    const plant = createPlant(900);
    
    // Step to night time (22:00)
    let current = plant;
    for (let i = 0; i < 12; i++) {
      current = step(current, 3600, []);
    }
    
    // Without fault, CT1 should be off or low
    const normalState = step(current, 60, []);
    
    // With fault, CT1 should be at 100%
    const faultyState = step(current, 60, ['nightTowerFan']);
    expect(faultyState.towers[0].fanSpeed).toBe(100);
  });
  
  it('should open heating valve with simultaneousHeatCool fault', () => {
    const plant = createPlant(1000);
    
    // Step to occupied hours
    let current = plant;
    for (let i = 0; i < 2; i++) {
      current = step(current, 3600, []);
    }
    
    // Without fault
    const normalState = step(current, 60, []);
    expect(normalState.ahus[1].heatingValve).toBe(0);
    
    // With fault
    const faultyState = step(current, 60, ['simultaneousHeatCool']);
    expect(faultyState.ahus[1].heatingValve).toBe(45);
  });
  
  it('should run AHU3 at night with afterHoursAhu fault', () => {
    const plant = createPlant(1100);
    
    // Step to night time (22:00)
    let current = plant;
    for (let i = 0; i < 12; i++) {
      current = step(current, 3600, []);
    }
    
    // Without fault, AHU3 should be off at night
    const normalState = step(current, 60, []);
    expect(normalState.ahus[2].fanSpeed).toBe(0);
    
    // With fault, AHU3 should run
    const faultyState = step(current, 60, ['afterHoursAhu']);
    expect(faultyState.ahus[2].fanSpeed).toBe(80);
    expect(faultyState.ahus[2].coolingValve).toBe(30);
  });
  
  it('should handle multiple faults simultaneously', () => {
    const plant = createPlant(1200);
    
    // Step to night time
    let current = plant;
    for (let i = 0; i < 12; i++) {
      current = step(current, 3600, []);
    }
    
    const faults: FaultId[] = ['nightTowerFan', 'afterHoursAhu'];
    const faultyState = step(current, 60, faults);
    
    // Both faults should be active
    expect(faultyState.towers[0].fanSpeed).toBe(100);
    expect(faultyState.ahus[2].fanSpeed).toBe(80);
  });
  
  it('should track start times for short-cycle detection', () => {
    const plant = createPlant(1300);
    
    // Step multiple times and check that starts are tracked
    let current = plant;
    for (let i = 0; i < 10; i++) {
      current = step(current, 1800, []); // 30 minute steps
    }
    
    // If any chiller started, it should be in starts
    if (current.chillers[0].running || current.chillers[1].running) {
      expect(Object.keys(current.starts).length).toBeGreaterThan(0);
    }
  });
  
  it('should toggle CH2 every 10 minutes with shortCycle fault', () => {
    const plant = createPlant(1400);
    
    // Step to peak hours when CH2 would normally run (load > 55%)
    let current = plant;
    for (let i = 0; i < 4; i++) {
      current = step(current, 3600, []); // 14:00
    }
    
    // Verify that without fault, CH2 runs during peak
    const normalState = step(current, 60, []);
    expect(normalState.chillers[1].running).toBe(true);
    
    // With shortCycle fault, CH2 should toggle every 10 minutes (600 seconds)
    // The cycle phase is: floor((t % 1200) / 600), which gives 0 or 1
    // Phase 0: CH2 runs, Phase 1: CH2 off
    
    // Start of cycle (phase 0) - CH2 should run
    const phase0State = step(current, 60, ['shortCycle']);
    
    // Step forward 10 minutes (phase 1) - CH2 should be off
    const phase1State = step(phase0State, 600, ['shortCycle']);
    
    // Step forward another 10 minutes (phase 0 again) - CH2 should run
    const phase0AgainState = step(phase1State, 600, ['shortCycle']);
    
    // Verify toggling behavior
    expect(phase0State.chillers[1].running).toBe(true);
    expect(phase1State.chillers[1].running).toBe(false);
    expect(phase0AgainState.chillers[1].running).toBe(true);
  });
  
  it('should set CHWS_T to 5°C with setpointDrift fault', () => {
    const plant = createPlant(1500);
    
    // Step once without fault
    const normalState = step(plant, 60, []);
    expect(normalState.chws_t).toBe(7); // Normal setpoint
    expect(normalState.chwr_t).toBe(12); // Normal return (5°C delta)
    
    // Step with setpointDrift fault
    const faultyState = step(plant, 60, ['setpointDrift']);
    expect(faultyState.chws_t).toBe(5); // Drifted to 5°C (too cold)
    expect(faultyState.chwr_t).toBe(12); // Return remains normal (without lowDeltaT)
  });
  
  it('should create poor delta-T with lowDeltaT fault', () => {
    const plant = createPlant(1600);
    
    // Step without fault
    const normalState = step(plant, 60, []);
    expect(normalState.chws_t).toBe(7);
    expect(normalState.chwr_t).toBe(12);
    expect(normalState.chwr_t - normalState.chws_t).toBe(5); // Normal 5°C delta
    
    // Step with lowDeltaT fault
    const faultyState = step(plant, 60, ['lowDeltaT']);
    expect(faultyState.chws_t).toBe(7);
    expect(faultyState.chwr_t).toBe(9); // chws_t + 2 = poor delta-T
    expect(faultyState.chwr_t - faultyState.chws_t).toBe(2); // Only 2°C delta
  });
  
  it('should combine setpointDrift and lowDeltaT faults correctly', () => {
    const plant = createPlant(1700);
    
    // Both faults together
    const faults: FaultId[] = ['setpointDrift', 'lowDeltaT'];
    const faultyState = step(plant, 60, faults);
    
    expect(faultyState.chws_t).toBe(5); // Drifted setpoint
    expect(faultyState.chwr_t).toBe(7); // 5 + 2 = poor delta-T on drifted setpoint
    expect(faultyState.chwr_t - faultyState.chws_t).toBe(2); // Poor delta
  });
  
  it('should verify all 6 faults can be injected individually', () => {
    const plant = createPlant(1800);
    
    // Step to night time for night-based faults
    let nightState = plant;
    for (let i = 0; i < 12; i++) {
      nightState = step(nightState, 3600, []);
    }
    
    // Test each fault individually
    const fault1 = step(nightState, 60, ['nightTowerFan']);
    expect(fault1.towers[0].fanSpeed).toBe(100);
    
    const fault2 = step(plant, 60, ['simultaneousHeatCool']);
    expect(fault2.ahus[1].heatingValve).toBe(45);
    
    const fault3 = step(plant, 60, ['lowDeltaT']);
    expect(fault3.chwr_t - fault3.chws_t).toBe(2);
    
    // shortCycle requires peak hours
    let peakState = plant;
    for (let i = 0; i < 4; i++) {
      peakState = step(peakState, 3600, []);
    }
    const fault4 = step(peakState, 60, ['shortCycle']);
    // shortCycle affects CH2 staging (verified in separate test)
    
    const fault5 = step(plant, 60, ['setpointDrift']);
    expect(fault5.chws_t).toBe(5);
    
    const fault6 = step(nightState, 60, ['afterHoursAhu']);
    expect(fault6.ahus[2].fanSpeed).toBe(80);
  });
});

// Property-based tests

describe('Property 3: Simulator physical sanity', () => {
  /**
   * **Validates: Requirements 1.3, 3.2**
   * 
   * For any seed and any sequence of steps and faults, all powers SHALL be ≥ 0, 
   * speeds/valves within 0–100, temperatures within −10..60 °C, cumulative kWh non-decreasing.
   */
  it('should maintain physical sanity across any seed, steps, and faults', () => {
    fc.assert(
      fc.property(
        // Arbitrary seed
        fc.integer({ min: 0, max: 1000000 }),
        // Arbitrary sequence of time steps (1-100 steps, each 60-3600 seconds)
        fc.array(fc.integer({ min: 60, max: 3600 }), { minLength: 1, maxLength: 100 }),
        // Arbitrary sequence of fault combinations (can be empty or multiple faults)
        fc.array(
          fc.oneof(
            fc.constant<FaultId>('nightTowerFan'),
            fc.constant<FaultId>('simultaneousHeatCool'),
            fc.constant<FaultId>('lowDeltaT'),
            fc.constant<FaultId>('shortCycle'),
            fc.constant<FaultId>('setpointDrift'),
            fc.constant<FaultId>('afterHoursAhu')
          ),
          { maxLength: 6 }
        ),
        (seed, steps, faults) => {
          // Create plant with arbitrary seed
          let state = createPlant(seed);
          let previousKwh = state.meter.kWh;
          
          // Apply arbitrary sequence of steps with arbitrary faults
          for (const dtSeconds of steps) {
            state = step(state, dtSeconds, faults);
            
            // Verify all powers are non-negative
            state.chillers.forEach((ch, idx) => {
              expect(ch.kW).toBeGreaterThanOrEqual(0);
              expect(ch.kW).toBeLessThan(1000); // Sanity upper bound
            });
            
            // Verify tower fan speeds are within 0-100%
            state.towers.forEach((tower, idx) => {
              expect(tower.fanSpeed).toBeGreaterThanOrEqual(0);
              expect(tower.fanSpeed).toBeLessThanOrEqual(100);
            });
            
            // Verify pump speeds are within 0-100%
            state.pumps.forEach((pump, idx) => {
              expect(pump.speed).toBeGreaterThanOrEqual(0);
              expect(pump.speed).toBeLessThanOrEqual(100);
            });
            
            // Verify AHU fan speeds and valves are within 0-100%
            state.ahus.forEach((ahu, idx) => {
              expect(ahu.fanSpeed).toBeGreaterThanOrEqual(0);
              expect(ahu.fanSpeed).toBeLessThanOrEqual(100);
              expect(ahu.heatingValve).toBeGreaterThanOrEqual(0);
              expect(ahu.heatingValve).toBeLessThanOrEqual(100);
              expect(ahu.coolingValve).toBeGreaterThanOrEqual(0);
              expect(ahu.coolingValve).toBeLessThanOrEqual(100);
            });
            
            // Verify temperatures are within -10..60 °C
            expect(state.oat).toBeGreaterThan(-10);
            expect(state.oat).toBeLessThan(60);
            expect(state.chws_t).toBeGreaterThan(-10);
            expect(state.chws_t).toBeLessThan(60);
            expect(state.chwr_t).toBeGreaterThan(-10);
            expect(state.chwr_t).toBeLessThan(60);
            
            // Verify cumulative kWh is non-decreasing
            expect(state.meter.kWh).toBeGreaterThanOrEqual(previousKwh);
            previousKwh = state.meter.kWh;
          }
        }
      ),
      { numRuns: 100 } // Run 100 random test cases
    );
  });
});
