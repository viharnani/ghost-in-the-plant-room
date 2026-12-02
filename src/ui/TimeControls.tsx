import { SimApi, SPEEDS } from './useSimulation';
import { clock } from './format';

export function TimeControls({ sim }: { sim: SimApi }) {
  return (
    <div className="time" role="group" aria-label="Simulated time">
      <span className="clock" aria-live="polite">{clock(sim.state.t)}</span>
      <button onClick={() => sim.setPaused(!sim.paused)} aria-pressed={sim.paused}>
        {sim.paused ? '▶ Play' : '❚❚ Pause'}
      </button>
      {SPEEDS.map((s) => (
        <button key={s} onClick={() => sim.setSpeed(s)} aria-pressed={sim.speed === s} className={sim.speed === s ? 'on' : ''}>
          {s}×
        </button>
      ))}
      <button onClick={() => sim.jump(2, false)}>☾ Tonight 02:00</button>
      <button onClick={() => sim.jump(14, true)}>☀ Tomorrow 14:00</button>
    </div>
  );
}
