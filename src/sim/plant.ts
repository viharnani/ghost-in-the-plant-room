// Plant simulator - deterministic chiller plant simulation

import { PlantState, Chiller, Tower, Pump, Ahu, Meter, FaultId } from '../types';
import { CHILLER_TR } from '../config';
import { mulberry32, randomRange, randomGaussian } from './rng';

// Simulation constants
// Tuesday, Jan 9, 2024 10:00:00 UTC
const SIM_START_EPOCH = 1704794400;

/**
 * Calculate diurnal cooling load based on hour and outside air temperature
 * Load is highest 12:00-16:00, near zero at night
 * @param hour - Hour of day (0-23)
 * @param oat - Outside air temperature (°C)
 * @returns Load as percentage (0-100)
 */
function calculateLoad(hour: number, oat: number): number {
  // Scale by time of day: high 12:00-16:00, low at night
  let timeMultiplier: number;
  if (hour >= 12 && hour <= 16) {
    timeMultiplier = 1.0; // Peak hours - full load
  } else if (hour >= 7 && hour < 12) {
    timeMultiplier = 0.4 + ((hour - 7) / 5) * 0.6; // Morning ramp up 40% -> 100%
  } else if (hour > 16 && hour <= 19) {
    timeMultiplier = 1.0 - ((hour - 16) / 3) * 0.5; // Evening ramp down 100% -> 50%
  } else if (hour > 19 && hour <= 22) {
    timeMultiplier = 0.5 - ((hour - 19) / 3) * 0.4; // Night decrease 50% -> 10%
  } else {
    timeMultiplier = 0.05; // Deep night minimum
  }
  
  // OAT influence: higher temp = higher load
  const oatFactor = Math.max(0, Math.min(1, (oat - 20) / 15)); // Normalized 20-35°C
  
  // Combined load (0-100%)
  // During peak hours with normal OAT (28-34°C), should reach 70-80%
  const baseLoad = timeMultiplier * 60; // Up to 60% base from time
  const oatLoad = oatFactor * 30; // Up to 30% from OAT
  
  return Math.max(0, Math.min(100, baseLoad + oatLoad));
}

/**
 * Calculate outside air temperature with diurnal variation
 * @param hour - Hour of day (0-23)
 * @param rngState - RNG state for noise
 * @returns Tuple of [newRngState, temperature in °C]
 */
function calculateOAT(hour: number, rngState: number): [number, number] {
  // Diurnal temp curve: warmest at 15:00, coolest at 05:00  
  const hourRadians = ((hour - 15) / 24) * 2 * Math.PI;
  const baseTemp = 28 + 6 * Math.cos(hourRadians); // 22°C (at 5am) to 34°C (at 3pm)
  
  // Add small noise
  const [newState, noise] = randomGaussian(rngState, 0.5);
  return [newState, baseTemp + noise];
}

/**
 * Create initial plant state
 * @param seed - Random seed for deterministic simulation
 * @returns Initial PlantState
 */
export function createPlant(seed: number): PlantState {
  return {
    t: SIM_START_EPOCH,
    seed,
    rngState: seed,
    chillers: [
      { id: 'CH1', running: false, kW: 0 },
      { id: 'CH2', running: false, kW: 0 },
    ],
    towers: [
      { id: 'CT1', fanSpeed: 0 },
      { id: 'CT2', fanSpeed: 0 },
    ],
    pumps: [
      { id: 'CHWP1', running: false, speed: 0 },
      { id: 'CHWP2', running: false, speed: 0 },
      { id: 'CWP1', running: false, speed: 0 }, // Condenser water pump
    ],
    ahus: [
      { id: 'AHU1', fanSpeed: 0, heatingValve: 0, coolingValve: 0 },
      { id: 'AHU2', fanSpeed: 0, heatingValve: 0, coolingValve: 0 },
      { id: 'AHU3', fanSpeed: 0, heatingValve: 0, coolingValve: 0 },
    ],
    meter: { kWh: 0 },
    oat: 28,
    chws_t: 7, // Normal chilled water supply setpoint
    chwr_t: 12, // Normal chilled water return (5°C delta)
    starts: {},
  };
}

/**
 * Advance plant simulation by one time step
 * @param state - Current plant state
 * @param dtSeconds - Time step in seconds
 * @param faults - Array of active fault IDs
 * @returns New plant state
 */
export function step(
  state: PlantState,
  dtSeconds: number,
  faults: FaultId[]
): PlantState {
  const newT = state.t + dtSeconds;
  const date = new Date(newT * 1000);
  const hour = date.getUTCHours(); // Use UTC to match SIM_START_EPOCH
  const isNight = hour < 7 || hour >= 19;
  
  // Calculate OAT
  let rngState = state.rngState;
  const [rngState1, oat] = calculateOAT(hour, rngState);
  rngState = rngState1;
  
  // Calculate plant load
  const plantLoadPercent = calculateLoad(hour, oat);
  
  // Chiller staging logic
  const ch1ShouldRun = plantLoadPercent > 15;
  const ch2ShouldRun = plantLoadPercent > 55;
  
  // Handle short-cycle fault
  let ch2Running = ch2ShouldRun;
  if (faults.includes('shortCycle')) {
    // Toggle CH2 every 10 minutes (600 seconds)
    const cyclePhase = Math.floor((newT % 1200) / 600);
    ch2Running = cyclePhase === 0 && ch2ShouldRun;
  }
  
  // Track starts for short-cycle detection
  const starts = { ...state.starts };
  
  // CH1 logic
  const ch1WasRunning = state.chillers[0].running;
  const ch1Running = ch1ShouldRun;
  if (ch1Running && !ch1WasRunning) {
    starts['CH1'] = [...(starts['CH1'] || []), newT];
    // Keep only last 10 starts
    if (starts['CH1'].length > 10) starts['CH1'].shift();
  }
  
  // CH2 logic
  const ch2WasRunning = state.chillers[1].running;
  if (ch2Running && !ch2WasRunning) {
    starts['CH2'] = [...(starts['CH2'] || []), newT];
    if (starts['CH2'].length > 10) starts['CH2'].shift();
  }
  
  // Calculate chiller power: kW = load% × 350 × 0.65 / 100
  const baseKwPerChiller = (plantLoadPercent * CHILLER_TR * 0.65) / 100;
  
  let [rngState2, ch1Noise] = randomGaussian(rngState, 2);
  rngState = rngState2;
  let [rngState3, ch2Noise] = randomGaussian(rngState, 2);
  rngState = rngState3;
  
  const ch1kW = ch1Running ? Math.max(0, baseKwPerChiller + ch1Noise) : 0;
  const ch2kW = ch2Running ? Math.max(0, baseKwPerChiller + ch2Noise) : 0;
  
  // Tower staging: follow chillers
  const ct1Speed = ch1Running ? 60 + plantLoadPercent * 0.4 : 0;
  let ct2Speed = ch2Running ? 60 + plantLoadPercent * 0.4 : 0;
  
  // Night tower fan fault
  if (faults.includes('nightTowerFan') && isNight) {
    // Force CT1 to 100% at night
    const ct1SpeedFaulty = 100;
    const chillers = [
      { ...state.chillers[0], running: ch1Running, kW: ch1kW },
      { ...state.chillers[1], running: ch2Running, kW: ch2kW },
    ];
    const towers = [
      { id: 'CT1', fanSpeed: ct1SpeedFaulty },
      { id: 'CT2', fanSpeed: ct2Speed },
    ];
    
    return finishStep(
      state,
      newT,
      rngState,
      oat,
      chillers,
      towers,
      plantLoadPercent,
      dtSeconds,
      starts,
      faults
    );
  }
  
  const chillers = [
    { id: 'CH1', running: ch1Running, kW: ch1kW },
    { id: 'CH2', running: ch2Running, kW: ch2kW },
  ];
  
  const towers = [
    { id: 'CT1', fanSpeed: ct1Speed },
    { id: 'CT2', fanSpeed: ct2Speed },
  ];
  
  return finishStep(
    state,
    newT,
    rngState,
    oat,
    chillers,
    towers,
    plantLoadPercent,
    dtSeconds,
    starts,
    faults
  );
}

/**
 * Complete the simulation step with pumps, AHUs, and meter
 */
function finishStep(
  state: PlantState,
  newT: number,
  rngState: number,
  oat: number,
  chillers: Chiller[],
  towers: Tower[],
  plantLoadPercent: number,
  dtSeconds: number,
  starts: Record<string, number[]>,
  faults: FaultId[]
): PlantState {
  const date = new Date(newT * 1000);
  const hour = date.getUTCHours(); // Use UTC
  const isNight = hour < 7 || hour >= 19;
  
  // Pumps: run when any chiller runs
  const anyChillerRunning = chillers.some((ch) => ch.running);
  const pumpSpeed = anyChillerRunning ? 70 + plantLoadPercent * 0.3 : 0;
  
  const pumps = [
    { id: 'CHWP1', running: anyChillerRunning, speed: pumpSpeed },
    { id: 'CHWP2', running: anyChillerRunning, speed: pumpSpeed },
    { id: 'CDWP1', running: anyChillerRunning, speed: pumpSpeed },
  ];
  
  // AHUs: occupied hours have higher fan speed and cooling
  const isOccupied = !isNight;
  const baseFanSpeed = isOccupied ? 60 + plantLoadPercent * 0.3 : 0;
  const baseCoolingValve = isOccupied ? Math.min(80, plantLoadPercent * 0.8) : 0;
  
  const ahus: Ahu[] = [
    {
      id: 'AHU1',
      fanSpeed: baseFanSpeed,
      heatingValve: 0,
      coolingValve: baseCoolingValve,
    },
    {
      id: 'AHU2',
      fanSpeed: baseFanSpeed,
      heatingValve: 0,
      coolingValve: baseCoolingValve,
    },
    {
      id: 'AHU3',
      fanSpeed: baseFanSpeed,
      heatingValve: 0,
      coolingValve: baseCoolingValve,
    },
  ];
  
  // Simultaneous heat/cool fault on AHU2
  if (faults.includes('simultaneousHeatCool')) {
    ahus[1].heatingValve = 45;
  }
  
  // After-hours AHU fault on AHU3
  if (faults.includes('afterHoursAhu') && isNight) {
    ahus[2].fanSpeed = 80;
    ahus[2].coolingValve = 30;
  }
  
  // Calculate total kW and update meter
  const totalKw = chillers.reduce((sum, ch) => sum + ch.kW, 0);
  const pumpKw = pumps.reduce(
    (sum, p) => sum + (p.running ? (p.speed / 100) * 15 : 0),
    0
  );
  const towerKw = towers.reduce((sum, t) => sum + (t.fanSpeed / 100) * 7.5, 0);
  const ahuKw = ahus.reduce((sum, a) => sum + (a.fanSpeed / 100) * 5.5, 0);
  
  const plantTotalKw = totalKw + pumpKw + towerKw + ahuKw;
  const kWhAdded = (plantTotalKw * dtSeconds) / 3600;
  
  const meter: Meter = {
    kWh: state.meter.kWh + kWhAdded,
  };
  
  // Calculate chilled water temperatures
  let chws_t = 7; // Normal setpoint
  let chwr_t = 12; // Normal delta of 5°C
  
  // Setpoint drift fault
  if (faults.includes('setpointDrift')) {
    chws_t = 5; // Drifted to 5°C (too cold, wastes energy)
  }
  
  // Low delta-T fault
  if (faults.includes('lowDeltaT')) {
    chwr_t = chws_t + 2; // Poor delta-T (should be ~5°C, now only 2°C)
  }
  
  return {
    t: newT,
    seed: state.seed,
    rngState,
    chillers,
    towers,
    pumps,
    ahus,
    meter,
    oat,
    chws_t,
    chwr_t,
    starts,
  };
}
