import { plantTotals } from '../sim/totals';
import { TARIFF_INR_PER_KWH } from '../config';
import { PlantState } from '../types';
import { inr, num } from './format';

export function TotalsBar({ state, todayKwh }: { state: PlantState; todayKwh: number }) {
  const t = plantTotals(state);
  const items = [
    { label: 'Plant power', value: `${num(t.totalKw)} kW` },
    { label: "Today's energy", value: `${num(todayKwh)} kWh` },
    { label: "Today's cost", value: inr(todayKwh * TARIFF_INR_PER_KWH) },
    { label: 'Outside air', value: `${num(t.oat, 1)} °C` },
    { label: 'Efficiency', value: t.kwPerTr === null ? 'chillers off' : `${num(t.kwPerTr, 2)} kW/TR` },
    { label: 'CHW supply / return', value: `${num(state.chws_t, 1)} / ${num(state.chwr_t, 1)} °C` },
  ];
  return (
    <section className="totals" aria-label="Plant totals">
      {items.map((i) => (
        <div key={i.label}>
          <span>{i.label}</span>
          <strong>{i.value}</strong>
        </div>
      ))}
    </section>
  );
}
