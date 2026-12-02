import { useState } from 'react';
import { useSimulation } from './useSimulation';
import { cards } from './equipment';
import { EquipmentCard } from './EquipmentCard';
import { TotalsBar } from './TotalsBar';
import { TimeControls } from './TimeControls';
import { AlertList } from './AlertList';
import { HauntPanel } from './HauntPanel';
import { GhostChat } from './GhostChat';
import { Rosetta } from './Rosetta';

export function Dashboard() {
  const sim = useSimulation();
  const [tab, setTab] = useState<'seance' | 'rosetta'>('seance');
  const alarmed = new Set(sim.book.active.map((a) => a.equipmentId));

  return (
    <div className="dash">
      <header className="top">
        <div>
          <h1>Ghost in the Plant Room</h1>
          <p className="muted">Tower B · 1998 Modbus RTU panel · 2 × 350 TR chillers</p>
        </div>
        <TimeControls sim={sim} />
      </header>
      <TotalsBar state={sim.state} todayKwh={sim.todayKwh} />
      <div className="body">
        <main>
          <nav className="tabs" role="tablist">
            <button role="tab" aria-selected={tab === 'seance'} onClick={() => setTab('seance')}>Séance</button>
            <button role="tab" aria-selected={tab === 'rosetta'} onClick={() => setTab('rosetta')}>Rosetta ({sim.snapshot.points.length})</button>
          </nav>
          {tab === 'seance' ? (
            <div className="grid">
              {cards(sim.state).map((c) => (
                <EquipmentCard key={c.id} card={c} history={sim.history} alarm={alarmed.has(c.id)} />
              ))}
            </div>
          ) : (
            <Rosetta snapshot={sim.snapshot} />
          )}
        </main>
        <aside>
          <AlertList book={sim.book} />
          <GhostChat snapshot={sim.snapshot} />
          <HauntPanel faults={sim.faults} toggle={sim.toggleFault} />
        </aside>
      </div>
      <footer className="muted">
        Simulated plant · tariff ₹9/kWh · built with Kiro (specs, steering, hooks) ·{' '}
        <a href="https://github.com/viharnani/ghost-in-the-plant-room">source</a>
      </footer>
    </div>
  );
}
