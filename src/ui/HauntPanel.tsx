import { FaultId } from '../types';

const FAULTS: { id: FaultId; label: string; when: string }[] = [
  { id: 'nightTowerFan', label: 'Cooling tower fan stuck on at night', when: 'night' },
  { id: 'simultaneousHeatCool', label: 'AHU2 heats and cools at once', when: 'day' },
  { id: 'lowDeltaT', label: 'Low chilled-water ΔT', when: 'day' },
  { id: 'shortCycle', label: 'Chiller 2 short-cycling', when: 'afternoon' },
  { id: 'setpointDrift', label: 'CHW setpoint drifted to 5 °C', when: 'day' },
  { id: 'afterHoursAhu', label: 'AHU3 left running after hours', when: 'night' },
];

type Props = { faults: FaultId[]; toggle: (f: FaultId) => void };

export function HauntPanel({ faults, toggle }: Props) {
  return (
    <section className="panel haunt" aria-label="Haunt the plant">
      <h2>🕯 Haunt the plant</h2>
      <p className="muted">Inject a fault, then jump to the time it shows up.</p>
      <ul>
        {FAULTS.map((f) => (
          <li key={f.id}>
            <label>
              <input type="checkbox" checked={faults.includes(f.id)} onChange={() => toggle(f.id)} />
              <span>{f.label}</span> <small>({f.when})</small>
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}
