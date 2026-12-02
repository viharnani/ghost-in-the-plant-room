// Drives the simulator in real time: speed, jumps, faults, history, alert book.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPlant, step } from '../sim/plant';
import { legacyExtras, toRawPoints } from '../sim/points';
import { decode } from '../decoder/decode';
import { checkWasteRules } from '../rules/rules';
import { AlertBook, EMPTY_BOOK, updateAlerts } from '../rules/tracker';
import { FaultId, PlantState, Snapshot } from '../types';

export const SPEEDS = [1, 60, 600] as const;
export type Speed = (typeof SPEEDS)[number];

const SEED = 1998;
const TICK_MS = 500;
const MAX_SUBSTEP = 60; // sim seconds; keeps short-cycle toggling visible at 600x
const HISTORY = 360;

type Sim = {
  state: PlantState;
  history: PlantState[];
  book: AlertBook;
  dayStartKwh: number;
};

function advance(sim: Sim, seconds: number, faults: FaultId[]): Sim {
  let { state, book, dayStartKwh } = sim;
  let left = seconds;
  while (left > 0) {
    const dt = Math.min(MAX_SUBSTEP, left);
    const prevDay = Math.floor(state.t / 86400);
    state = step(state, dt, faults);
    if (Math.floor(state.t / 86400) !== prevDay) dayStartKwh = state.meter.kWh;
    book = updateAlerts(book, checkWasteRules([], state), state.t);
    left -= dt;
  }
  const history = [...sim.history, state].slice(-HISTORY);
  return { state, history, book, dayStartKwh };
}

/** Seconds from t until the next given UTC hour; `nextDay` forces at least the following day. */
export function secondsUntil(t: number, hour: number, nextDay: boolean): number {
  const day = Math.floor(t / 86400) * 86400;
  let target = day + hour * 3600;
  if (nextDay) target += 86400;
  while (target <= t) target += 86400;
  return target - t;
}

export function useSimulation() {
  const [faults, setFaults] = useState<FaultId[]>([]);
  const [speed, setSpeed] = useState<Speed>(60);
  const [paused, setPaused] = useState(false);
  const [sim, setSim] = useState<Sim>(() => {
    const state = createPlant(SEED);
    return { state, history: [state], book: EMPTY_BOOK, dayStartKwh: 0 };
  });
  const faultsRef = useRef(faults);
  faultsRef.current = faults;

  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => {
      setSim((s) => advance(s, (speed * TICK_MS) / 1000, faultsRef.current));
    }, TICK_MS);
    return () => clearInterval(id);
  }, [speed, paused]);

  const jump = useCallback((hour: number, nextDay: boolean) => {
    setSim((s) => {
      const secs = secondsUntil(s.state.t, hour, nextDay);
      // Advance in 5-minute chunks, recording history so sparklines show the lead-up.
      let out = s;
      for (let left = secs; left > 0; left -= 300) out = advance(out, Math.min(300, left), faultsRef.current);
      return out;
    });
  }, []);

  const toggleFault = useCallback((f: FaultId) => {
    setFaults((cur) => (cur.includes(f) ? cur.filter((x) => x !== f) : [...cur, f]));
  }, []);

  const snapshot: Snapshot = useMemo(() => {
    const points = [...toRawPoints(sim.state), ...legacyExtras(sim.state)];
    return { state: sim.state, points, decoded: points.map((p) => decode(p.name)), alerts: sim.book.active };
  }, [sim]);

  return {
    ...sim,
    snapshot,
    todayKwh: sim.state.meter.kWh - sim.dayStartKwh,
    faults,
    toggleFault,
    speed,
    setSpeed,
    paused,
    setPaused,
    jump,
  };
}

export type SimApi = ReturnType<typeof useSimulation>;
