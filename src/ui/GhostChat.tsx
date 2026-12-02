import { FormEvent, useEffect, useRef, useState } from 'react';
import { Answer, Snapshot } from '../types';
import { answer } from '../ghost/answer';
import { askGemini, getKey, setKey } from '../ghost/gemini';
import { SUGGESTED_QUESTIONS } from '../ghost/intents';

type Msg = { q: string; a: Answer | { text: string; cites: string[]; source: 'none'; note: string } };

export function GhostChat({ snapshot }: { snapshot: Snapshot }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [key, setKeyState] = useState(getKey() ?? '');
  const box = useRef<HTMLDivElement>(null);

  // Keep the newest answer in view
  useEffect(() => {
    const el = box.current;
    const last = el?.lastElementChild as HTMLElement | null;
    if (el && last) el.scrollTop = last.offsetTop;
  }, [msgs, busy]);

  async function ask(question: string) {
    if (!question.trim()) return;
    setQ('');
    const ruled = answer(question, snapshot);
    if (ruled.source !== 'none') return setMsgs((m) => [...m, { q: question, a: ruled }]);
    const k = getKey();
    if (!k) {
      return setMsgs((m) => [...m, { q: question, a: { text: 'I only know the plant. Try one of these questions.', cites: [], source: 'none', note: 'AI key not set' } }]);
    }
    setBusy(true);
    try {
      const ai = await askGemini(k, question, snapshot);
      setMsgs((m) => [...m, { q: question, a: ai }]);
    } catch (e) {
      setMsgs((m) => [...m, { q: question, a: { text: `The AI spirit did not answer (${(e as Error).message}).`, cites: [], source: 'none', note: 'AI error' } }]);
    } finally {
      setBusy(false);
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void ask(q);
  };

  return (
    <section className="panel ghost" aria-label="Ask the Ghost">
      <h2>👻 Ask the Ghost</h2>
      <div className="msgs" aria-live="polite" ref={box}>
        {msgs.slice(-8).map((m, i) => (
          <div key={i} className="msg">
            <p className="q">{m.q}</p>
            <p className="a">
              {m.a.source === 'ai' && <span className="badge">AI</span>}
              {'note' in m.a && <span className="badge warn">{m.a.note}</span>} {m.a.text}
            </p>
            {m.a.cites.length > 0 && <p className="cites">Cited: {m.a.cites.map((c) => <code key={c}>{c}</code>)}</p>}
          </div>
        ))}
        {busy && <p className="muted">The ghost is thinking…</p>}
      </div>
      <div className="chips">
        {SUGGESTED_QUESTIONS.map((s) => (
          <button key={s} onClick={() => void ask(s)}>{s}</button>
        ))}
      </div>
      <form onSubmit={submit}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask about the plant…" aria-label="Question" />
        <button type="submit" disabled={busy}>Ask</button>
      </form>
      <button className="link" onClick={() => setShowKey(!showKey)}>⚙ Settings (optional AI key)</button>
      {showKey && (
        <form
          className="key"
          onSubmit={(e) => {
            e.preventDefault();
            setKey(key.trim() || null);
            setShowKey(false);
          }}
        >
          <input type="password" value={key} onChange={(e) => setKeyState(e.target.value)} placeholder="Gemini API key (stored only in this browser)" aria-label="Gemini API key" />
          <button type="submit">Save</button>
        </form>
      )}
    </section>
  );
}
