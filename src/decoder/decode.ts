// Decoder: cryptic BMS point names → human-readable metadata
// Algorithm: Tokenize on _, match longest equipment prefix, then longest suffix sequence

import { EQUIPMENT, SUFFIXES, SuffixMetadata } from './lexicon.ts';
import { Decoded } from '../types.ts';

/**
 * Decode a BMS point name into human-readable metadata
 * @param name - Raw BMS point name (e.g., "CH2_KW", "AHU2_SAT", "CHWS_T")
 * @returns Decoded metadata with equipment, description, unit, Brick class, and confidence
 */
export function decode(name: string): Decoded {
  // Tokenize on underscores
  const tokens = name.split('_');
  
  // Check if the entire name is a standalone sensor in EQUIPMENT
  // These are sensors like OAT, CHWS_T, CHWR_T that have no equipment prefix
  if (EQUIPMENT[name] && tokens.length === 1) {
    // Single-token standalone sensor like OAT
    return {
      name,
      equipment: EQUIPMENT[name],
      equipmentId: name,
      description: EQUIPMENT[name],
      unit: '°C',
      brick: 'Temperature_Sensor',
      confidence: 'high',
    };
  }
  
  // Check if the entire name is both equipment and suffix (like CHWS_T, CHWR_T)
  if (EQUIPMENT[name] && SUFFIXES[name]) {
    return {
      name,
      equipment: EQUIPMENT[name],
      equipmentId: name,
      description: EQUIPMENT[name],
      unit: '°C',
      brick: 'Temperature_Sensor',
      confidence: 'high',
    };
  }
  
  // Try to match the longest equipment prefix
  let equipmentId = '';
  let equipment = '';
  let equipmentTokenCount = 0;
  
  // Try prefixes from longest to shortest
  for (let i = tokens.length; i > 0; i--) {
    const candidatePrefix = tokens.slice(0, i).join('_');
    if (EQUIPMENT[candidatePrefix]) {
      equipmentId = candidatePrefix;
      equipment = EQUIPMENT[candidatePrefix];
      equipmentTokenCount = i;
      break;
    }
  }
  
  // Get remaining tokens for suffix matching
  const suffixTokens = tokens.slice(equipmentTokenCount);
  
  // Try to match the longest suffix sequence
  let suffixMatch: SuffixMetadata | null = null;
  let suffixKey = '';
  let suffixTokenCount = 0;
  
  if (suffixTokens.length > 0) {
    if (equipmentTokenCount > 0) {
      // Equipment was found, so suffixTokens are what's left after equipment
      // Try suffix combinations from longest to shortest
      for (let i = suffixTokens.length; i > 0; i--) {
        const candidateSuffix = suffixTokens.slice(0, i).join('_');
        if (SUFFIXES[candidateSuffix]) {
          suffixKey = candidateSuffix;
          suffixMatch = SUFFIXES[candidateSuffix];
          suffixTokenCount = i;
          break;
        }
      }
    } else {
      // No equipment found, so try to match suffix from the END of all tokens
      // This handles cases like UNKNOWN_KW where UNKNOWN is unknown equipment but KW is a known suffix
      for (let i = tokens.length; i > 0; i--) {
        const candidateSuffix = tokens.slice(i - 1).join('_');
        if (SUFFIXES[candidateSuffix]) {
          suffixKey = candidateSuffix;
          suffixMatch = SUFFIXES[candidateSuffix];
          suffixTokenCount = tokens.length - (i - 1);
          break;
        }
      }
    }
  }
  
  // Build the result based on what we found
  let description: string;
  let unit: string | null;
  let brick: string;
  let confidence: 'high' | 'medium' | 'low';
  
  if (suffixMatch) {
    // Suffix was matched
    description = suffixMatch.description;
    unit = suffixMatch.unit;
    brick = suffixMatch.brick;
    
    if (equipment) {
      // Both equipment and suffix known
      confidence = 'high';
    } else {
      // Only suffix known, equipment unknown
      confidence = 'medium';
      // Use the tokens before the suffix as the equipment name
      const equipmentTokens = tokens.slice(0, tokens.length - suffixTokenCount);
      equipment = equipmentTokens.join('_') || suffixKey;
      equipmentId = equipmentTokens.join('_') || suffixKey;
    }
  } else {
    // Suffix unknown
    if (equipment) {
      // Equipment known but suffix unknown
      confidence = 'medium';
      description = suffixTokens.join('_') || 'Unknown Measurement';
      unit = null; // SHALL NOT invent a unit
      brick = 'Point'; // Generic Brick class
    } else {
      // Neither equipment nor suffix known
      confidence = 'low';
      equipment = tokens[0] || name; // Use first token or full name
      equipmentId = tokens[0] || name;
      description = tokens.slice(1).join('_') || 'Unknown Measurement';
      unit = null; // SHALL NOT invent a unit
      brick = 'Point'; // Generic Brick class
    }
  }
  
  return {
    name,
    equipment,
    equipmentId,
    description,
    unit,
    brick,
    confidence,
  };
}
