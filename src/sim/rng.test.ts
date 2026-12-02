// Unit tests for RNG module

import { describe, it, expect } from 'vitest';
import { mulberry32, randomRange, randomGaussian } from './rng';

describe('mulberry32', () => {
  it('should generate deterministic sequence', () => {
    const seed = 12345;
    const [state1, val1] = mulberry32(seed);
    const [state2, val2] = mulberry32(state1);
    const [state3, val3] = mulberry32(state2);
    
    // Same seed should produce same sequence
    const [state1b, val1b] = mulberry32(seed);
    const [state2b, val2b] = mulberry32(state1b);
    const [state3b, val3b] = mulberry32(state2b);
    
    expect(val1).toBe(val1b);
    expect(val2).toBe(val2b);
    expect(val3).toBe(val3b);
  });
  
  it('should generate values in range [0, 1)', () => {
    let state = 999;
    for (let i = 0; i < 100; i++) {
      const [newState, val] = mulberry32(state);
      expect(val).toBeGreaterThanOrEqual(0);
      expect(val).toBeLessThan(1);
      state = newState;
    }
  });
  
  it('should generate different values for different seeds', () => {
    const [, val1] = mulberry32(100);
    const [, val2] = mulberry32(200);
    const [, val3] = mulberry32(300);
    
    expect(val1).not.toBe(val2);
    expect(val2).not.toBe(val3);
    expect(val1).not.toBe(val3);
  });
});

describe('randomRange', () => {
  it('should generate values in specified range', () => {
    let state = 54321;
    for (let i = 0; i < 100; i++) {
      const [newState, val] = randomRange(state, 10, 20);
      expect(val).toBeGreaterThanOrEqual(10);
      expect(val).toBeLessThan(20);
      state = newState;
    }
  });
  
  it('should be deterministic', () => {
    const seed = 777;
    const [, val1] = randomRange(seed, 0, 100);
    const [, val2] = randomRange(seed, 0, 100);
    expect(val1).toBe(val2);
  });
  
  it('should handle negative ranges', () => {
    const [, val] = randomRange(888, -50, -10);
    expect(val).toBeGreaterThanOrEqual(-50);
    expect(val).toBeLessThan(-10);
  });
});

describe('randomGaussian', () => {
  it('should generate values around zero', () => {
    let state = 11111;
    const values: number[] = [];
    
    for (let i = 0; i < 1000; i++) {
      const [newState, val] = randomGaussian(state, 1);
      values.push(val);
      state = newState;
    }
    
    // Mean should be close to 0
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    expect(Math.abs(mean)).toBeLessThan(0.1);
    
    // Most values should be within 3 standard deviations
    const within3Sigma = values.filter((v) => Math.abs(v) <= 3).length;
    expect(within3Sigma / values.length).toBeGreaterThan(0.95);
  });
  
  it('should respect standard deviation', () => {
    let state = 22222;
    const stddev = 5;
    const values: number[] = [];
    
    for (let i = 0; i < 1000; i++) {
      const [newState, val] = randomGaussian(state, stddev);
      values.push(val);
      state = newState;
    }
    
    // Calculate sample standard deviation
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const variance =
      values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length;
    const sampleStddev = Math.sqrt(variance);
    
    // Should be close to requested stddev (within 10%)
    expect(Math.abs(sampleStddev - stddev) / stddev).toBeLessThan(0.1);
  });
  
  it('should be deterministic', () => {
    const seed = 33333;
    const [, val1] = randomGaussian(seed, 2);
    const [, val2] = randomGaussian(seed, 2);
    expect(val1).toBe(val2);
  });
});
