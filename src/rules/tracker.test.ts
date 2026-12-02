import { describe, it, expect } from 'vitest';
import { updateAlerts, EMPTY_BOOK, monthlyWasteInr } from './tracker';
import { Alert } from '../types';

const alert = (id: string, t: number, per: Alert['per'] = 'month', wasteInr = 100): Alert => ({
  id, rule: 'lowDeltaT', title: id, equipmentId: 'PLANT', evidence: [],
  wasteKwh: wasteInr / 9, wasteInr, per, fix: 'fix', since: t,
});

describe('alert tracker', () => {
  it('keeps the original start time while an alert stays active', () => {
    let book = updateAlerts(EMPTY_BOOK, [alert('a', 100)], 100);
    book = updateAlerts(book, [alert('a', 200)], 200);
    expect(book.active).toHaveLength(1);
    expect(book.active[0].since).toBe(100);
  });

  it('moves cleared alerts to resolved with resolvedAt', () => {
    let book = updateAlerts(EMPTY_BOOK, [alert('a', 100)], 100);
    book = updateAlerts(book, [], 400);
    expect(book.active).toHaveLength(0);
    expect(book.resolved[0]).toMatchObject({ id: 'a', since: 100, resolvedAt: 400 });
  });

  it('normalises per-night waste to a month', () => {
    expect(monthlyWasteInr([alert('a', 0, 'night', 10), alert('b', 0, 'month', 50)])).toBe(350);
  });
});
