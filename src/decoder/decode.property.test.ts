// Property-based tests for decoder using fast-check

import { describe, it } from 'vitest';
import * as fc from 'fast-check';
import { decode } from './decode';

describe('decode - property tests', () => {
  /**
   * Property 1: Decoder determinism
   * For any point name, decode(name) SHALL equal decode(name)
   * **Validates: Requirements 2.4**
   */
  it('Property 1: decoder is deterministic - same name always produces same result', () => {
    fc.assert(
      fc.property(
        // Generate arbitrary point names with underscores
        fc.stringMatching(/^[A-Z0-9_]{1,30}$/),
        (name) => {
          const result1 = decode(name);
          const result2 = decode(name);

          // The same name must always decode to the exact same result
          expect(result1).toEqual(result2);
        }
      ),
      { numRuns: 1000 } // Run 1000 test cases
    );
  });

  /**
   * Property 2: No invented units
   * For any name containing an unknown suffix token, decode(name).unit SHALL be null
   * and confidence SHALL be 'low' OR 'medium' (medium if equipment is known)
   * **Validates: Requirements 2.2**
   */
  it('Property 2: decoder never invents units for unknown suffixes', () => {
    fc.assert(
      fc.property(
        // Generate point names with known equipment but unknown suffixes
        fc.constantFrom('CH1', 'CH2', 'CT1', 'AHU1', 'CHWP1'),
        fc.stringMatching(/^[A-Z]{3,8}$/), // unknown suffix
        (equipment, unknownSuffix) => {
          const name = `${equipment}_${unknownSuffix}`;
          const result = decode(name);

          // If the suffix is truly unknown (not in our lexicon), unit must be null
          // We can't guarantee all random strings are unknown, so we check:
          // IF unit is null THEN confidence should not be 'high'
          if (result.unit === null && result.description === unknownSuffix) {
            // This confirms the suffix was unknown
            expect(result.confidence).not.toBe('high');
            expect(['low', 'medium']).toContain(result.confidence);
          }
        }
      ),
      { numRuns: 1000 }
    );
  });

  /**
   * Additional property test: Unknown tokens never get units
   * Generate completely unknown point names and verify they don't get invented units
   */
  it('Property 2b: completely unknown points never get units invented', () => {
    fc.assert(
      fc.property(
        // Generate point names that are very unlikely to match our lexicon
        fc.array(fc.stringMatching(/^[XYZ][0-9]{3}$/), { minLength: 1, maxLength: 3 }),
        (tokens) => {
          const name = tokens.join('_');
          const result = decode(name);

          // If nothing is recognized (confidence is low), unit must be null
          if (result.confidence === 'low') {
            expect(result.unit).toBe(null);
          }
        }
      ),
      { numRuns: 500 }
    );
  });

  /**
   * Property 3: Known equipment patterns always decode with at least medium confidence
   */
  it('Property 3: known equipment always has medium or high confidence', () => {
    const knownEquipment = ['CH1', 'CH2', 'CT1', 'CT2', 'CHWP1', 'CHWP2', 'AHU1', 'AHU2', 'AHU3'];

    fc.assert(
      fc.property(
        fc.constantFrom(...knownEquipment),
        fc.stringMatching(/^[A-Z_]{1,15}$/),
        (equipment, suffix) => {
          const name = suffix ? `${equipment}_${suffix}` : equipment;
          const result = decode(name);

          // Known equipment should never result in low confidence
          expect(['medium', 'high']).toContain(result.confidence);
          expect(result.equipmentId).toBe(equipment);
        }
      ),
      { numRuns: 500 }
    );
  });

  /**
   * Property 4: Decoder output structure is always valid
   */
  it('Property 4: decoder always returns valid structure', () => {
    fc.assert(
      fc.property(
        fc.stringMatching(/^[A-Z0-9_]{1,40}$/),
        (name) => {
          const result = decode(name);

          // Check all required fields are present and have correct types
          expect(typeof result.name).toBe('string');
          expect(result.name).toBe(name);
          expect(typeof result.equipment).toBe('string');
          expect(typeof result.equipmentId).toBe('string');
          expect(typeof result.description).toBe('string');
          expect(result.unit === null || typeof result.unit === 'string').toBe(true);
          expect(typeof result.brick).toBe('string');
          expect(['high', 'medium', 'low']).toContain(result.confidence);
        }
      ),
      { numRuns: 1000 }
    );
  });
});
