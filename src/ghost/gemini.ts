// Optional AI fallback (Req 5.3). Only called when a key is set; never required.

import { Answer, Snapshot } from '../types';
import { plantTotals } from '../sim/totals';

export const GEMINI_KEY_STORAGE = 'ghost.geminiKey';
export const GEMINI_MODEL = 'gemini-2.5-flash';

export function getKey(): string | null {
  try {
    return localStorage.getItem(GEMINI_KEY_STORAGE);
  } catch {
    return null;
  }
}

export function setKey(key: string | null): void {
  try {
    if (key) localStorage.setItem(GEMINI_KEY_STORAGE, key);
    else localStorage.removeItem(GEMINI_KEY_STORAGE);
  } catch {
    /* storage unavailable: key lives only for this session */
  }
}

/** Compact, text-only plant snapshot so the prompt stays small. */
export function compactSnapshot(s: Snapshot): string {
  const t = plantTotals(s.state);
  const pts = s.points.map((p) => `${p.name}=${Math.round(p.value * 10) / 10}`).join(', ');
  const alerts = s.alerts.map((a) => `${a.title} (₹${Math.round(a.wasteInr)}/${a.per})`).join('; ') || 'none';
  return `Total ${Math.round(t.totalKw)} kW, OAT ${t.oat.toFixed(1)} °C. Points: ${pts}. Active alerts: ${alerts}.`;
}

export async function askGemini(key: string, question: string, s: Snapshot, fetchFn: typeof fetch = fetch): Promise<Answer> {
  const prompt =
    'You are the ghost of a 1998 building controller, speaking to a facility manager. ' +
    'Answer in at most 3 short sentences, using only this live data, and name the points you used.\n' +
    `Data: ${compactSnapshot(s)}\nQuestion: ${question}`;
  const res = await fetchFn(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    }
  );
  if (!res.ok) throw new Error(`Gemini error ${res.status}`);
  const data = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('').trim();
  if (!text) throw new Error('Gemini returned no text');
  const cites = s.points.map((p) => p.name).filter((n) => text.includes(n));
  return { text, cites, source: 'ai' };
}
