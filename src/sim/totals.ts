// Plant totals shown on the dashboard and used by the Ghost (Req 3.2)

import { PlantState } from '../types';
import { CHILLER_TR, TARIFF_INR_PER_KWH, towerFanKw } from '../config';

export type Totals = {
  totalKw: number;
  chillerKw: number;
  kwh: number;
  costInr: number;
  oat: number;
  coolingTr: number;
  kwPerTr: number | null; // null when no chiller runs
};

export function plantTotals(s: PlantState): Totals {
  const chillerKw = s.chillers.reduce((sum, c) => sum + c.kW, 0);
  const pumpKw = s.pumps.reduce((sum, p) => sum + (p.running ? (p.speed / 100) * 15 : 0), 0);
  const towerKw = s.towers.reduce((sum, t) => sum + towerFanKw(t.fanSpeed), 0);
  const ahuKw = s.ahus.reduce((sum, a) => sum + (a.fanSpeed / 100) * 5.5, 0);
  const running = s.chillers.filter((c) => c.running).length;
  const coolingTr = running * ((s.loadPct ?? 0) / 100) * CHILLER_TR;
  return {
    totalKw: chillerKw + pumpKw + towerKw + ahuKw,
    chillerKw,
    kwh: s.meter.kWh,
    costInr: s.meter.kWh * TARIFF_INR_PER_KWH,
    oat: s.oat,
    coolingTr,
    kwPerTr: running > 0 && coolingTr > 1 ? chillerKw / coolingTr : null,
  };
}
