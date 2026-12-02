// Turns plant state into display cards: one per piece of equipment (Req 3.1).

import { PlantState } from '../types';

export type CardData = {
  id: string;
  name: string;
  running: boolean;
  values: { point: string; label: string; value: number; unit: string }[];
  trend: (s: PlantState) => number;
  trendLabel: string;
};

export function cards(s: PlantState): CardData[] {
  const out: CardData[] = [];
  s.chillers.forEach((c, i) =>
    out.push({
      id: c.id, name: `Chiller ${i + 1}`, running: c.running,
      values: [{ point: `${c.id}_KW`, label: 'Power', value: c.kW, unit: 'kW' }],
      trend: (x) => x.chillers[i].kW, trendLabel: 'kW',
    })
  );
  s.towers.forEach((t, i) =>
    out.push({
      id: t.id, name: `Cooling Tower ${i + 1}`, running: t.fanSpeed > 0,
      values: [{ point: `${t.id}_FAN_SPD`, label: 'Fan', value: t.fanSpeed, unit: '%' }],
      trend: (x) => x.towers[i].fanSpeed, trendLabel: 'fan %',
    })
  );
  s.pumps.forEach((p, i) =>
    out.push({
      id: p.id, name: p.id.startsWith('CDWP') ? 'Condenser Pump 1' : `CHW Pump ${i + 1}`, running: p.running,
      values: [{ point: `${p.id}_VFD_SPD`, label: 'Speed', value: p.speed, unit: '%' }],
      trend: (x) => x.pumps[i].speed, trendLabel: 'speed %',
    })
  );
  s.ahus.forEach((a, i) =>
    out.push({
      id: a.id, name: `AHU ${i + 1}`, running: a.fanSpeed > 0,
      values: [
        { point: `${a.id}_FAN_SPD`, label: 'Fan', value: a.fanSpeed, unit: '%' },
        { point: `${a.id}_CLG_VLV`, label: 'Cool vlv', value: a.coolingValve, unit: '%' },
        { point: `${a.id}_HTG_VLV`, label: 'Heat vlv', value: a.heatingValve, unit: '%' },
      ],
      trend: (x) => x.ahus[i].fanSpeed, trendLabel: 'fan %',
    })
  );
  return out;
}
