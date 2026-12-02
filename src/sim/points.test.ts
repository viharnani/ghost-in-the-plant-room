// Tests for points.ts - converting PlantState to raw BMS points

import { describe, it, expect } from 'vitest';
import { toRawPoints, legacyExtras } from './points';
import { createPlant } from './plant';
import { decode } from '../decoder/decode';
import type { PlantState } from '../types';

describe('toRawPoints', () => {
  it('converts a fresh plant state to raw points', () => {
    const state = createPlant(42);
    const points = toRawPoints(state);

    // Should have points for all equipment
    expect(points.length).toBeGreaterThan(0);

    // Find specific expected points
    const ch1kw = points.find((p) => p.name === 'CH1_KW');
    const ch1stat = points.find((p) => p.name === 'CH1_STAT');
    const ct1fan = points.find((p) => p.name === 'CT1_FAN_SPD');
    const chwp1stat = points.find((p) => p.name === 'CHWP1_STAT');
    const ahu1fan = points.find((p) => p.name === 'AHU1_FAN_SPD');
    const oat = points.find((p) => p.name === 'OAT');
    const chws = points.find((p) => p.name === 'CHWS_T');
    const meter = points.find((p) => p.name === 'MTR_KWH');

    expect(ch1kw).toBeDefined();
    expect(ch1stat).toBeDefined();
    expect(ct1fan).toBeDefined();
    expect(chwp1stat).toBeDefined();
    expect(ahu1fan).toBeDefined();
    expect(oat).toBeDefined();
    expect(chws).toBeDefined();
    expect(meter).toBeDefined();
  });

  it('includes all chiller points (kW and status)', () => {
    const state = createPlant(100);
    const points = toRawPoints(state);

    // Both chillers
    expect(points.find((p) => p.name === 'CH1_KW')).toBeDefined();
    expect(points.find((p) => p.name === 'CH1_STAT')).toBeDefined();
    expect(points.find((p) => p.name === 'CH2_KW')).toBeDefined();
    expect(points.find((p) => p.name === 'CH2_STAT')).toBeDefined();
  });

  it('includes all tower fan speeds', () => {
    const state = createPlant(100);
    const points = toRawPoints(state);

    expect(points.find((p) => p.name === 'CT1_FAN_SPD')).toBeDefined();
    expect(points.find((p) => p.name === 'CT2_FAN_SPD')).toBeDefined();
  });

  it('includes all pump points (status and VFD speed)', () => {
    const state = createPlant(100);
    const points = toRawPoints(state);

    // Chilled water pumps
    expect(points.find((p) => p.name === 'CHWP1_STAT')).toBeDefined();
    expect(points.find((p) => p.name === 'CHWP1_VFD_SPD')).toBeDefined();
    expect(points.find((p) => p.name === 'CHWP2_STAT')).toBeDefined();
    expect(points.find((p) => p.name === 'CHWP2_VFD_SPD')).toBeDefined();

    // Condenser water pump
    expect(points.find((p) => p.name === 'CDWP1_STAT')).toBeDefined();
    expect(points.find((p) => p.name === 'CDWP1_VFD_SPD')).toBeDefined();
  });

  it('includes all AHU points (fan, heating valve, cooling valve)', () => {
    const state = createPlant(100);
    const points = toRawPoints(state);

    // All 3 AHUs
    for (let i = 1; i <= 3; i++) {
      expect(points.find((p) => p.name === `AHU${i}_FAN_SPD`)).toBeDefined();
      expect(points.find((p) => p.name === `AHU${i}_HTG_VLV`)).toBeDefined();
      expect(points.find((p) => p.name === `AHU${i}_CLG_VLV`)).toBeDefined();
    }
  });

  it('includes temperature points', () => {
    const state = createPlant(100);
    const points = toRawPoints(state);

    expect(points.find((p) => p.name === 'OAT')).toBeDefined();
    expect(points.find((p) => p.name === 'CHWS_T')).toBeDefined();
    expect(points.find((p) => p.name === 'CHWR_T')).toBeDefined();
  });

  it('includes cumulative meter point', () => {
    const state = createPlant(100);
    const points = toRawPoints(state);

    const meter = points.find((p) => p.name === 'MTR_KWH');
    expect(meter).toBeDefined();
    expect(meter!.value).toBe(0); // Fresh plant
  });

  it('encodes running status as 1 and off as 0', () => {
    const state: PlantState = {
      ...createPlant(123),
      chillers: [
        { id: 'CH1', running: true, kW: 150 },
        { id: 'CH2', running: false, kW: 0 },
      ],
      pumps: [
        { id: 'CHWP1', running: true, speed: 75 },
        { id: 'CHWP2', running: false, speed: 0 },
        { id: 'CDWP1', running: true, speed: 80 },
      ],
    };

    const points = toRawPoints(state);

    expect(points.find((p) => p.name === 'CH1_STAT')!.value).toBe(1);
    expect(points.find((p) => p.name === 'CH2_STAT')!.value).toBe(0);
    expect(points.find((p) => p.name === 'CHWP1_STAT')!.value).toBe(1);
    expect(points.find((p) => p.name === 'CHWP2_STAT')!.value).toBe(0);
    expect(points.find((p) => p.name === 'CDWP1_STAT')!.value).toBe(1);
  });

  it('preserves numeric values from state', () => {
    const state: PlantState = {
      ...createPlant(999),
      chillers: [
        { id: 'CH1', running: true, kW: 213.4 },
        { id: 'CH2', running: false, kW: 0 },
      ],
      towers: [
        { id: 'CT1', fanSpeed: 87.5 },
        { id: 'CT2', fanSpeed: 0 },
      ],
      pumps: [
        { id: 'CHWP1', running: true, speed: 72.3 },
        { id: 'CHWP2', running: true, speed: 71.9 },
        { id: 'CDWP1', running: true, speed: 73.1 },
      ],
      ahus: [
        { id: 'AHU1', fanSpeed: 65.2, heatingValve: 0, coolingValve: 48.3 },
        { id: 'AHU2', fanSpeed: 64.8, heatingValve: 0, coolingValve: 47.9 },
        { id: 'AHU3', fanSpeed: 0, heatingValve: 0, coolingValve: 0 },
      ],
      meter: { kWh: 1234.56 },
      oat: 32.4,
      chws_t: 7.0,
      chwr_t: 12.0,
    };

    const points = toRawPoints(state);

    expect(points.find((p) => p.name === 'CH1_KW')!.value).toBe(213.4);
    expect(points.find((p) => p.name === 'CT1_FAN_SPD')!.value).toBe(87.5);
    expect(points.find((p) => p.name === 'CHWP1_VFD_SPD')!.value).toBe(72.3);
    expect(points.find((p) => p.name === 'AHU1_FAN_SPD')!.value).toBe(65.2);
    expect(points.find((p) => p.name === 'AHU1_CLG_VLV')!.value).toBe(48.3);
    expect(points.find((p) => p.name === 'MTR_KWH')!.value).toBe(1234.56);
    expect(points.find((p) => p.name === 'OAT')!.value).toBe(32.4);
    expect(points.find((p) => p.name === 'CHWS_T')!.value).toBe(7.0);
  });

  it('produces cryptic legacy BMS point names', () => {
    const state = createPlant(42);
    const points = toRawPoints(state);

    // Check that names follow legacy conventions
    const names = points.map((p) => p.name);

    // All names should be uppercase with underscores
    for (const name of names) {
      expect(name).toMatch(/^[A-Z0-9_]+$/);
    }

    // Should have cryptic abbreviations
    expect(names.some((n) => n.includes('KW'))).toBe(true); // Power
    expect(names.some((n) => n.includes('STAT'))).toBe(true); // Status
    expect(names.some((n) => n.includes('SPD'))).toBe(true); // Speed
    expect(names.some((n) => n.includes('VFD'))).toBe(true); // Variable frequency drive
    expect(names.some((n) => n.includes('VLV'))).toBe(true); // Valve
    expect(names.some((n) => n.includes('HTG'))).toBe(true); // Heating
    expect(names.some((n) => n.includes('CLG'))).toBe(true); // Cooling
    expect(names.some((n) => n.includes('_T'))).toBe(true); // Temperature
  });

  it('expected total point count matches equipment', () => {
    const state = createPlant(42);
    const points = toRawPoints(state);

    // 2 chillers × 2 points (kW, status) = 4
    // 2 towers × 1 point (fan speed) = 2
    // 3 pumps × 2 points (status, speed) = 6
    // 3 AHUs × 3 points (fan, heating, cooling) = 9
    // 1 meter = 1
    // 3 temperatures (OAT, CHWS_T, CHWR_T) = 3
    // Total = 25 points
    expect(points.length).toBe(25);
  });
});

  it('demonstrates cryptic point names for decoder showcase', () => {
    // This test shows the kind of cryptic names the decoder will need to decode
    const state = createPlant(42);
    const points = toRawPoints(state);

    const exampleNames = [
      'CH1_KW',      // Chiller 1 power
      'CH2_STAT',    // Chiller 2 status
      'CT1_FAN_SPD', // Cooling tower 1 fan speed
      'CHWP1_VFD_SPD', // Chilled water pump 1 VFD speed
      'CDWP1_STAT',   // Condenser water pump status
      'AHU1_HTG_VLV', // Air handler 1 heating valve
      'AHU2_CLG_VLV', // Air handler 2 cooling valve
      'CHWS_T',      // Chilled water supply temperature
      'CHWR_T',      // Chilled water return temperature
      'OAT',         // Outside air temperature
      'MTR_KWH',     // Meter cumulative kWh
    ];

    // All these cryptic names should exist
    for (const name of exampleNames) {
      expect(points.find((p) => p.name === name)).toBeDefined();
    }
  });

describe('legacyExtras', () => {
  it('includes undocumented registers that decode below high confidence without invented units', () => {
    const extras = legacyExtras(createPlant(1));
    const decoded = extras.map((p) => decode(p.name));
    expect(decoded.some((d) => d.confidence === 'low')).toBe(true);
    expect(decoded.some((d) => d.confidence === 'medium')).toBe(true);
    for (const d of decoded) if (d.confidence === 'low') expect(d.unit).toBeNull();
  });
});
