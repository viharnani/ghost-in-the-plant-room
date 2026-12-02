import { describe, it, expect, vi } from 'vitest';
import * as fc from 'fast-check';
import { answer } from './answer';
import { matchIntent, findEquipment } from './intents';
import { askGemini, compactSnapshot } from './gemini';
import { createPlant, step } from '../sim/plant';
import { toRawPoints } from '../sim/points';
import { decode } from '../decoder/decode';
import { checkWasteRules } from '../rules/rules';
import { FaultId, Snapshot } from '../types';

/** Run the plant for `hours` (5-minute steps) and build a snapshot. */
function snapshotAfter(hours: number, faults: FaultId[] = [], seed = 7): Snapshot {
  let state = createPlant(seed);
  for (let i = 0; i < hours * 12; i++) state = step(state, 300, faults);
  const points = toRawPoints(state);
  return { state, points, decoded: points.map((p) => decode(p.name)), alerts: checkWasteRules([], state) };
}

const POINTS = snapshotAfter(0).points.map((p) => p.name);

describe('intent matching', () => {
  it.each([
    ['What is running right now?', 'running'],
    ['why is chiller 2 using more power', 'whyPower'],
    ['How much are we wasting?', 'waste'],
    ['What does CH2_KW mean?', 'meaning'],
    ['what is the chilled water temperature', 'chw'],
    ['Is anything wrong?', 'wrong'],
    ['tell me a joke', 'unknown'],
  ])('%s -> %s', (q, kind) => {
    expect(matchIntent(q, POINTS).kind).toBe(kind);
  });

  it('finds equipment in free text', () => {
    expect(findEquipment('why is Chiller 2 hungry')).toBe('CH2');
    expect(findEquipment('air handling unit 3')).toBe('AHU3');
    expect(findEquipment('tower 1 noise')).toBe('CT1');
  });
});

describe('answers (Req 5.1, 5.2)', () => {
  it('lists running equipment with citations', () => {
    const a = answer('What is running right now?', snapshotAfter(4));
    expect(a.source).toBe('rules');
    expect(a.text).toMatch(/CH1/);
    expect(a.cites.some((c) => c.startsWith('CH1_KW'))).toBe(true);
  });

  it('reports chilled water temperatures', () => {
    const a = answer('what is the chilled water temperature?', snapshotAfter(4));
    expect(a.text).toMatch(/7\.0 °C/);
    expect(a.cites).toEqual(expect.arrayContaining([expect.stringMatching(/^CHWS_T/), expect.stringMatching(/^CHWR_T/)]));
  });

  it('says the spirits are calm on a healthy plant', () => {
    expect(answer('Is anything wrong?', snapshotAfter(4)).text).toMatch(/calm/);
    expect(answer('How much are we wasting?', snapshotAfter(4)).text).toMatch(/No waste/);
  });

  it('quantifies waste in rupees when haunted', () => {
    const a = answer('How much are we wasting?', snapshotAfter(16, ['nightTowerFan']));
    expect(a.text).toMatch(/₹/);
    expect(a.cites.some((c) => c.startsWith('CT1_FAN_SPD'))).toBe(true);
  });

  it('explains what is wrong with the fix', () => {
    const a = answer('is anything wrong', snapshotAfter(4, ['simultaneousHeatCool']));
    expect(a.text).toMatch(/AHU2/);
    expect(a.text).toMatch(/Fix:/);
  });

  it('decodes a point and gives its live value', () => {
    const a = answer('What does CH2_KW mean?', snapshotAfter(4));
    expect(a.text).toMatch(/Chiller 2/);
    expect(a.text).toMatch(/kW/);
  });

  it('never invents a unit for an unknown point', () => {
    const a = answer('what does ZQX_FOO mean', snapshotAfter(1));
    expect(a.text).toMatch(/not sure/);
  });

  it('explains why a chiller uses more power, linking alerts', () => {
    const a = answer('why is chiller 1 using more power?', snapshotAfter(4, ['setpointDrift']));
    expect(a.text).toMatch(/CH1/);
    expect(a.text).toMatch(/7 °C/);
  });

  it('returns source "none" when no rule matches (Req 5.4)', () => {
    expect(answer('sing me a song', snapshotAfter(1)).source).toBe('none');
  });

  it('property: every rules answer only cites points that exist', () => {
    const qs = ['What is running right now?', 'Is anything wrong?', 'How much are we wasting?', 'what is the chilled water temperature'];
    const faults: FaultId[] = ['nightTowerFan', 'simultaneousHeatCool', 'lowDeltaT', 'shortCycle', 'setpointDrift', 'afterHoursAhu'];
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 40 }), fc.subarray(faults), fc.constantFrom(...qs), (h, f, q) => {
        const s = snapshotAfter(h, f, 3);
        const names = new Set(s.points.map((p) => p.name));
        for (const c of answer(q, s).cites) expect(names.has(c.split(' = ')[0])).toBe(true);
      }),
      { numRuns: 40 }
    );
  });
});

describe('gemini fallback (Req 5.3)', () => {
  it('sends a compact snapshot and labels the answer AI', async () => {
    const s = snapshotAfter(4);
    const fetchFn = vi.fn(async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'CH1_KW is fine.' }] } }] })));
    const a = await askGemini('k', 'is the building comfy?', s, fetchFn as unknown as typeof fetch);
    expect(a).toMatchObject({ source: 'ai', cites: ['CH1_KW'] });
    expect(compactSnapshot(s)).toMatch(/Points: CH1_KW=/);
  });

  it('throws on API errors so the UI can show a message', async () => {
    const fetchFn = vi.fn(async () => new Response('nope', { status: 403 }));
    await expect(askGemini('k', 'q', snapshotAfter(1), fetchFn as unknown as typeof fetch)).rejects.toThrow(/403/);
  });
});
