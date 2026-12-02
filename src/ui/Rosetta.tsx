import { useState } from 'react';
import { Snapshot } from '../types';
import { num } from './format';

export function Rosetta({ snapshot }: { snapshot: Snapshot }) {
  const [filter, setFilter] = useState('all');
  const equipment = [...new Set(snapshot.decoded.map((d) => d.equipment))];
  const rows = snapshot.decoded
    .map((d, i) => ({ d, value: snapshot.points[i].value }))
    .filter((r) => filter === 'all' || r.d.equipment === filter);
  return (
    <section className="rosetta" aria-label="Rosetta table">
      <label>
        Equipment{' '}
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all">All ({snapshot.decoded.length} points)</option>
          {equipment.map((e) => (
            <option key={e}>{e}</option>
          ))}
        </select>
      </label>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Raw point</th><th>Equipment</th><th>Meaning</th><th>Live</th><th>Brick class</th><th>Confidence</th></tr>
          </thead>
          <tbody>
            {rows.map(({ d, value }) => (
              <tr key={d.name}>
                <td><code>{d.name}</code></td>
                <td>{d.equipment}</td>
                <td>{d.description}</td>
                <td className="num">{num(value, 1)} {d.unit ?? ''}</td>
                <td><code>{d.brick}</code></td>
                <td><span className={`conf conf-${d.confidence}`}>{d.confidence}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
