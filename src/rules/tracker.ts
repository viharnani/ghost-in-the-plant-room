// Alert lifecycle: keep active alerts open, mark cleared ones resolved, keep history (Req 4.2).

import { Alert } from '../types';

export type AlertBook = { active: Alert[]; resolved: Alert[] };

export const EMPTY_BOOK: AlertBook = { active: [], resolved: [] };

const MAX_RESOLVED = 50;

/**
 * Merge freshly detected alerts into the book.
 * - An alert already active keeps its original `since`, with evidence and estimates refreshed.
 * - An active alert no longer detected moves to `resolved` with `resolvedAt = t`.
 */
export function updateAlerts(book: AlertBook, detected: Alert[], t: number): AlertBook {
  const prev = new Map(book.active.map((a) => [a.id, a]));
  const now = new Map(detected.map((a) => [a.id, a]));

  const active = detected.map((a) => {
    const old = prev.get(a.id);
    return old ? { ...a, since: old.since } : a;
  });

  const cleared = book.active
    .filter((a) => !now.has(a.id))
    .map((a) => ({ ...a, resolvedAt: t }));

  return {
    active,
    resolved: [...cleared, ...book.resolved].slice(0, MAX_RESOLVED),
  };
}

/** Total estimated waste of the active alerts, normalised to INR per month. */
export function monthlyWasteInr(alerts: Alert[]): number {
  return alerts.reduce((sum, a) => sum + (a.per === 'night' ? a.wasteInr * 30 : a.wasteInr), 0);
}
