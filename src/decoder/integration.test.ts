// Integration test: verify all simulator points decode correctly

import { describe, it, expect } from 'vitest';
import { decode } from './decode';
import { toRawPoints } from '../sim/points';
import { PlantState } from '../types';

describe('Decoder integration with simulator', () => {
  it('decodes all simulator points with high confidence', () => {
    // Create a minimal plant state to generate all point names
    const mockState: PlantState = {
      t: 0,
      seed: 42,
      rngState: 42,
      chillers: [
        { id: 'CH1', running: true, kW: 100 },
        { id: 'CH2', running: false, kW: 0 },
      ],
      towers: [
        { id: 'CT1', fanSpeed: 50 },
        { id: 'CT2', fanSpeed: 30 },
      ],
      pumps: [
        { id: 'CHWP1', running: true, speed: 80 },
        { id: 'CHWP2', running: true, speed: 70 },
      ],
      ahus: [
        { id: 'AHU1', fanSpeed: 60, heatingValve: 0, coolingValve: 50 },
        { id: 'AHU2', fanSpeed: 55, heatingValve: 10, coolingValve: 40 },
        { id: 'AHU3', fanSpeed: 45, heatingValve: 5, coolingValve: 35 },
      ],
      meter: { kWh: 1000 },
      oat: 25,
      chws_t: 7,
      chwr_t: 12,
      starts: {},
    };

    // Generate all raw points from the simulator
    const rawPoints = toRawPoints(mockState);

    // Verify every point decodes with high confidence
    const results = rawPoints.map((point) => ({
      name: point.name,
      decoded: decode(point.name),
    }));

    // Check that all points have high confidence
    for (const { name, decoded } of results) {
      expect(decoded.confidence, `Point ${name} should decode with high confidence`).toBe('high');
      expect(decoded.name).toBe(name);
      expect(decoded.equipment).not.toBe('');
      expect(decoded.equipmentId).not.toBe('');
    }

    // Verify we tested all expected points (23 total from the simulator)
    expect(results.length).toBeGreaterThanOrEqual(23);
  });

  it('provides meaningful descriptions for all simulator points', () => {
    const mockState: PlantState = {
      t: 0,
      seed: 42,
      rngState: 42,
      chillers: [
        { id: 'CH1', running: true, kW: 100 },
        { id: 'CH2', running: false, kW: 0 },
      ],
      towers: [
        { id: 'CT1', fanSpeed: 50 },
        { id: 'CT2', fanSpeed: 30 },
      ],
      pumps: [
        { id: 'CHWP1', running: true, speed: 80 },
        { id: 'CHWP2', running: true, speed: 70 },
      ],
      ahus: [
        { id: 'AHU1', fanSpeed: 60, heatingValve: 0, coolingValve: 50 },
        { id: 'AHU2', fanSpeed: 55, heatingValve: 10, coolingValve: 40 },
        { id: 'AHU3', fanSpeed: 45, heatingValve: 5, coolingValve: 35 },
      ],
      meter: { kWh: 1000 },
      oat: 25,
      chws_t: 7,
      chwr_t: 12,
      starts: {},
    };

    const rawPoints = toRawPoints(mockState);
    const results = rawPoints.map((point) => decode(point.name));

    // All points should have non-empty descriptions
    for (const result of results) {
      expect(result.description).not.toBe('');
      expect(result.brick).not.toBe('');
      expect(result.brick).not.toBe('Unknown');
    }
  });
});
