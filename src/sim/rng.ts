// Mulberry32 seeded pseudo-random number generator
// A simple, fast, deterministic PRNG for reproducible simulations

/**
 * Mulberry32 PRNG - returns next state and a random number [0, 1)
 * @param state - Current RNG state (32-bit integer)
 * @returns Tuple of [newState, randomValue]
 */
export function mulberry32(state: number): [number, number] {
  let t = (state += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const result = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return [state, result];
}

/**
 * Generate a random number in range [min, max)
 * @param state - Current RNG state
 * @param min - Minimum value (inclusive)
 * @param max - Maximum value (exclusive)
 * @returns Tuple of [newState, randomValue]
 */
export function randomRange(
  state: number,
  min: number,
  max: number
): [number, number] {
  const [newState, rand] = mulberry32(state);
  return [newState, min + rand * (max - min)];
}

/**
 * Generate random Gaussian noise with given standard deviation
 * Uses Box-Muller transform for normal distribution
 * @param state - Current RNG state
 * @param stddev - Standard deviation
 * @returns Tuple of [newState, randomValue]
 */
export function randomGaussian(
  state: number,
  stddev: number
): [number, number] {
  const [state1, u1] = mulberry32(state);
  const [state2, u2] = mulberry32(state1);
  
  // Box-Muller transform
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return [state2, z * stddev];
}
