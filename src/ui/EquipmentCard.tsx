import { PlantState } from '../types';
import { CardData } from './equipment';
import { Sparkline } from './Sparkline';
import { num } from './format';

type Props = { card: CardData; history: PlantState[]; alarm: boolean };

export function EquipmentCard({ card, history, alarm }: Props) {
  const status = alarm ? 'alarm' : card.running ? 'running' : 'off';
  const icon = alarm ? '⚠' : card.running ? '●' : '○';
  const color = alarm ? 'var(--blood)' : card.running ? 'var(--ghost)' : 'var(--muted)';
  return (
    <article className={`card card-${status}`}>
      <header>
        <h3>{card.name}</h3>
        <span className={`status status-${status}`}>
          <span aria-hidden>{icon}</span> {status}
        </span>
      </header>
      <dl>
        {card.values.map((v) => (
          <div key={v.point}>
            <dt title={v.point}>{v.label}</dt>
            <dd>
              {num(v.value, v.unit === 'kW' ? 0 : 0)} <small>{v.unit}</small>
            </dd>
          </div>
        ))}
      </dl>
      <Sparkline values={history.slice(-60).map(card.trend)} color={color} label={`${card.name} ${card.trendLabel}, last 60 samples`} />
      <code className="raw">{card.values.map((v) => v.point).join(' · ')}</code>
    </article>
  );
}
