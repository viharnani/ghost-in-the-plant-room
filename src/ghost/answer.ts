// Answer questions from live data with citations (Req 5.1, 5.2, 5.4)

import { Answer, Snapshot } from '../types';
import { decode } from '../decoder/decode';
import { matchIntent } from './intents';
import { plantTotals } from '../sim/totals';
import { monthlyWasteInr } from '../rules/tracker';

const fmt = (n: number, d = 1) => n.toLocaleString('en-IN', { maximumFractionDigits: d, minimumFractionDigits: d });
const inr = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');

function valueOf(s: Snapshot, name: string): number | undefined {
  return s.points.find((p) => p.name === name)?.value;
}

function cite(s: Snapshot, name: string): string {
  const v = valueOf(s, name);
  const d = decode(name);
  return v === undefined ? name : `${name} = ${fmt(v)}${d.unit ? ' ' + d.unit : ''}`;
}

export function answer(question: string, s: Snapshot): Answer {
  const intent = matchIntent(question, s.points.map((p) => p.name));
  switch (intent.kind) {
    case 'running':
      return running(s);
    case 'chw':
      return chw(s);
    case 'waste':
      return waste(s);
    case 'wrong':
      return wrong(s);
    case 'meaning':
      return meaning(s, intent.point);
    case 'whyPower':
      return whyPower(s, intent.equipmentId);
    default:
      return { text: '', cites: [], source: 'none' };
  }
}

function running(s: Snapshot): Answer {
  const st = s.state;
  const on: string[] = [];
  const cites: string[] = [];
  for (const c of st.chillers) if (c.running) { on.push(`${c.id} (${fmt(c.kW, 0)} kW)`); cites.push(`${c.id}_KW`); }
  for (const t of st.towers) if (t.fanSpeed > 0) { on.push(`${t.id} fan ${fmt(t.fanSpeed, 0)}%`); cites.push(`${t.id}_FAN_SPD`); }
  const pumps = st.pumps.filter((p) => p.running);
  if (pumps.length) { on.push(`${pumps.map((p) => p.id).join(', ')}`); cites.push(...pumps.map((p) => `${p.id}_STAT`)); }
  for (const a of st.ahus) if (a.fanSpeed > 0) { on.push(`${a.id} fan ${fmt(a.fanSpeed, 0)}%`); cites.push(`${a.id}_FAN_SPD`); }
  const total = plantTotals(st);
  const text = on.length
    ? `Running now: ${on.join('; ')}. Plant total ${fmt(total.totalKw, 0)} kW.`
    : 'Nothing is running. The plant is asleep.';
  return { text, cites: cites.map((c) => cite(s, c)), source: 'rules' };
}

function chw(s: Snapshot): Answer {
  const { chws_t, chwr_t } = s.state;
  const dt = chwr_t - chws_t;
  const health =
    chws_t < 6 ? 'Supply is colder than needed (setpoint 7 °C), which wastes chiller energy.'
    : dt < 3 ? 'ΔT is low (target about 5 °C), so pumps and chillers are overworking.'
    : 'That is healthy.';
  return {
    text: `Chilled water supply ${fmt(chws_t)} °C, return ${fmt(chwr_t)} °C, ΔT ${fmt(dt)} °C. ${health}`,
    cites: [cite(s, 'CHWS_T'), cite(s, 'CHWR_T')],
    source: 'rules',
  };
}

function waste(s: Snapshot): Answer {
  if (!s.alerts.length) {
    return { text: 'No waste detected right now. The spirits are calm.', cites: [], source: 'rules' };
  }
  const lines = s.alerts.map((a) => `${a.title}: ${inr(a.wasteInr)} per ${a.per}`);
  return {
    text: `About ${inr(monthlyWasteInr(s.alerts))} per month. ${lines.join('. ')}.`,
    cites: s.alerts.flatMap((a) => a.evidence.map((e) => cite(s, e.name))),
    source: 'rules',
  };
}

function wrong(s: Snapshot): Answer {
  if (!s.alerts.length) {
    return { text: 'Nothing is wrong. All six waste checks pass. The spirits are calm.', cites: [], source: 'rules' };
  }
  const text = `The plant is restless: ${s.alerts.length} issue${s.alerts.length > 1 ? 's' : ''}. ` +
    s.alerts.map((a) => `${a.title}. Fix: ${a.fix}`).join(' ');
  return { text, cites: s.alerts.flatMap((a) => a.evidence.map((e) => cite(s, e.name))), source: 'rules' };
}

function meaning(s: Snapshot, point: string): Answer {
  const d = decode(point);
  const v = valueOf(s, point);
  const conf = d.confidence === 'low' ? ' I am not sure about this one: some parts of the name are unknown, so I did not guess a unit.' : '';
  const live = v === undefined ? '' : ` Right now it reads ${fmt(v)}${d.unit ? ' ' + d.unit : ''}.`;
  return {
    text: `${point} is the ${d.description.toLowerCase()} of ${d.equipment}${d.unit ? ` in ${d.unit}` : ''} (Brick class ${d.brick}).${live}${conf}`,
    cites: [cite(s, point)],
    source: 'rules',
  };
}

function whyPower(s: Snapshot, equipmentId: string | null): Answer {
  const st = s.state;
  const id = equipmentId ?? st.chillers.reduce((a, b) => (b.kW > a.kW ? b : a)).id;
  const related = s.alerts.filter((a) => a.equipmentId === id || a.equipmentId === 'PLANT');
  const ch = st.chillers.find((c) => c.id === id);
  const reasons: string[] = [];
  const cites: string[] = [];

  if (ch) {
    cites.push(`${id}_KW`, 'OAT');
    reasons.push(`${id} is at ${fmt(ch.kW, 0)} kW with plant load ${fmt(st.loadPct ?? 0, 0)}% and outside air ${fmt(st.oat)} °C`);
  }
  for (const a of related) { reasons.push(`${a.title} (about ${inr(a.wasteInr)} per ${a.per})`); cites.push(...a.evidence.map((e) => e.name)); }
  if (!reasons.length) reasons.push(`${id} looks normal for this time of day`);
  return {
    text: `${reasons.join('. ')}.` + (related.length ? ` Fix: ${related[0].fix}` : ' No waste rule points at it.'),
    cites: [...new Set(cites)].map((c) => cite(s, c)),
    source: 'rules',
  };
}
