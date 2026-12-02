// Rule-based intent matching for "Ask the Ghost" (Req 5.1)

export type Intent =
  | { kind: 'meaning'; point: string }
  | { kind: 'whyPower'; equipmentId: string | null }
  | { kind: 'waste' }
  | { kind: 'wrong' }
  | { kind: 'chw' }
  | { kind: 'running' }
  | { kind: 'unknown' };

const EQUIPMENT_PATTERNS: [RegExp, string][] = [
  [/\b(ch|chiller)\s*-?\s*1\b/i, 'CH1'],
  [/\b(ch|chiller)\s*-?\s*2\b/i, 'CH2'],
  [/\b(ct|cooling tower|tower)\s*-?\s*1\b/i, 'CT1'],
  [/\b(ct|cooling tower|tower)\s*-?\s*2\b/i, 'CT2'],
  [/\b(chwp|chw pump|chilled water pump)\s*-?\s*1\b/i, 'CHWP1'],
  [/\b(chwp|chw pump|chilled water pump)\s*-?\s*2\b/i, 'CHWP2'],
  [/\b(cdwp|condenser (water )?pump)\s*-?\s*1?\b/i, 'CDWP1'],
  [/\b(ahu|air handl\w*( unit)?)\s*-?\s*([1-3])\b/i, 'AHU$3'],
];

/** Find an equipment id mentioned in free text, e.g. "chiller 2" -> "CH2". */
export function findEquipment(text: string): string | null {
  for (const [re, id] of EQUIPMENT_PATTERNS) {
    const m = text.match(re);
    if (m) return id.replace('$3', m[3] ?? '');
  }
  return null;
}

/** Find a raw point name in the question, matching known names case-insensitively. */
export function findPoint(text: string, knownPoints: string[]): string | null {
  const upper = text.toUpperCase();
  const sorted = [...knownPoints].sort((a, b) => b.length - a.length);
  for (const p of sorted) {
    if (new RegExp(`(^|[^A-Z0-9_])${p}([^A-Z0-9_]|$)`).test(upper)) return p;
  }
  // Something that looks like a BMS tag, even if unknown (e.g. "XYZ_FOO")
  const tag = upper.match(/\b[A-Z]{2,}[A-Z0-9]*_[A-Z0-9_]+\b/);
  return tag ? tag[0] : null;
}

export function matchIntent(question: string, knownPoints: string[]): Intent {
  const q = question.trim().toLowerCase();
  if (!q) return { kind: 'unknown' };

  const point = findPoint(question, knownPoints);
  if (point && /(mean|decode|what is|what's|stand for|explain)/.test(q)) return { kind: 'meaning', point };

  if (/\bwhy\b/.test(q) && /(power|kw|energy|using|consum|draw|high|more)/.test(q)) {
    return { kind: 'whyPower', equipmentId: findEquipment(question) };
  }
  if (/(wast|cost|money|rupee|₹|inr|bill|losing|lose|spend)/.test(q)) return { kind: 'waste' };
  if (/(wrong|problem|issue|alarm|fault|haunt|restless|broken|\bok\b|\bokay\b|healthy)/.test(q)) return { kind: 'wrong' };
  if (/(chilled water|chw|supply temp|water temp|chws|chwr|delta)/.test(q)) return { kind: 'chw' };
  if (/(running|on right now|status|what('s| is) on|which .* on|operating)/.test(q)) return { kind: 'running' };
  if (point) return { kind: 'meaning', point };
  return { kind: 'unknown' };
}

export const SUGGESTED_QUESTIONS = [
  'What is running right now?',
  'Is anything wrong?',
  'How much are we wasting?',
  'What does CH2_KW mean?',
];
