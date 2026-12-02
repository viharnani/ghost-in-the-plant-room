import { AlertBook, monthlyWasteInr } from '../rules/tracker';
import { decode } from '../decoder/decode';
import { clock, inr, num } from './format';

export function AlertList({ book }: { book: AlertBook }) {
  const { active, resolved } = book;
  return (
    <section className="panel alerts" aria-label="Haunting alerts">
      <h2>{active.length ? '☠ The plant is restless' : '✦ The spirits are calm'}</h2>
      {active.length > 0 && <p className="waste">Estimated waste: <strong>{inr(monthlyWasteInr(active))}</strong> / month</p>}
      <ul>
        {active.map((a) => (
          <li key={a.id} className="alert">
            <h3><span aria-hidden>⚠</span> {a.title}</h3>
            <p className="meta">
              {a.equipmentId} · since {clock(a.since)} · <strong>{inr(a.wasteInr)}</strong> ({num(a.wasteKwh)} kWh) per {a.per}
            </p>
            <ul className="evidence">
              {a.evidence.map((e) => (
                <li key={e.name}>
                  <code>{e.name}</code> {decode(e.name).description.toLowerCase()} = {num(e.value, 1)}{e.unit ? ` ${e.unit}` : ''}
                </li>
              ))}
            </ul>
            <p className="fix"><strong>Fix:</strong> {a.fix}</p>
          </li>
        ))}
      </ul>
      {resolved.length > 0 && (
        <details>
          <summary>Resolved ({resolved.length})</summary>
          <ul className="resolved">
            {resolved.map((a) => (
              <li key={a.id + a.resolvedAt}>
                <span aria-hidden>✓</span> {a.title} · {clock(a.since)} → {clock(a.resolvedAt ?? a.since)}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
