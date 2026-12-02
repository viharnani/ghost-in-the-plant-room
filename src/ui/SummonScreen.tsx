import { useEffect, useState } from 'react';
import { createPlant } from '../sim/plant';
import { toRawPoints } from '../sim/points';
import { decode } from '../decoder/decode';

const POINTS = toRawPoints(createPlant(1998)).map((p) => p.name);

export function SummonScreen({ onDone }: { onDone: () => void }) {
  const [scanning, setScanning] = useState(false);
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (!scanning) return;
    if (shown >= POINTS.length) {
      const id = setTimeout(onDone, 900);
      return () => clearTimeout(id);
    }
    const id = setTimeout(() => setShown((n) => n + 1), 70);
    return () => clearTimeout(id);
  }, [scanning, shown, onDone]);

  return (
    <main className="summon">
      <div className="terminal" role="log" aria-live="polite">
        <p className="dim">GHOST-LINK v0.1 · serial bridge ready</p>
        <p>&gt; controller found: <strong>Tower B, 1998 Modbus RTU panel</strong></p>
        <p className="dim">&gt; no documentation. vendor out of business since 2009.</p>
        {!scanning ? (
          <button className="summon-btn" onClick={() => setScanning(true)} autoFocus>
            Summon the controller
          </button>
        ) : (
          <>
            <p>&gt; scanning registers… {shown}/{POINTS.length} points discovered</p>
            <ul>
              {POINTS.slice(0, shown).map((p) => (
                <li key={p}>
                  <code>{p.padEnd(14, ' ')}</code> <span className="dim">→ {decode(p).equipment}: {decode(p).description}</span>
                </li>
              ))}
            </ul>
            {shown >= POINTS.length && <p className="ok">&gt; the ghost is awake.</p>}
          </>
        )}
      </div>
      {!scanning && (
        <button className="link" onClick={onDone}>Skip intro</button>
      )}
    </main>
  );
}
