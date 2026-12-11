import { useState } from 'react';
import { explainWord, hasExplanation } from '../lib/explain.js';
import { speak } from '../lib/speak.js';

// Kartın sol üst küncündəki ✦ düyməsi və kartın altında açılan AI izahı.
export default function Explain({ word }) {
  const [state, setState] = useState({ status: 'idle' }); // idle | loading | done | error

  if (!hasExplanation(word.en)) return null;

  async function load() {
    if (state.status === 'loading') return;
    if (state.status === 'done') return setState({ status: 'idle' }); // ikinci klik bağlayır
    setState({ status: 'loading' });
    try {
      const data = await explainWord(word.en, word.az);
      setState({ status: 'done', data });
    } catch (err) {
      setState({ status: 'error', message: err.message });
    }
  }

  const open = state.status !== 'idle';

  return (
    <>
      <button
        type="button"
        className={`explain-btn${open ? ' on' : ''}`}
        onClick={load}
        aria-expanded={open}
        aria-label="Sözü izah et"
        title="Sözü izah et (AI)"
      >
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path d="M12 3.5l1.9 5.2 5.1 1.9-5.1 1.9L12 17.7l-1.9-5.2-5.1-1.9 5.1-1.9z" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M18.5 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" strokeWidth="1.3" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <div className="explain-panel" aria-live="polite">
          {state.status === 'loading' && (
            <div className="explain-loading">
              <span /><span /><span />
              <em>İzah hazırlanır…</em>
            </div>
          )}

          {state.status === 'error' && <div className="explain-error">{state.message}</div>}

          {state.status === 'done' && <ExplanationView data={state.data} />}
        </div>
      )}
    </>
  );
}

// İzahın özü: həm kartdakı paneldə, gələcəkdə başqa bölmələrdə istifadə olunur.
export function ExplanationView({ data }) {
  return (
    <>
      <ol className="explain-meanings">
        {data.meanings.map((m, i) => (
          <li key={i}>
            <strong>{m.az}</strong>
            {m.note && <span>{m.note}</span>}
          </li>
        ))}
      </ol>

      <div className="explain-examples">
        {data.examples.map((ex, i) => (
          <div key={i} className="explain-example">
            <button type="button" onClick={() => speak(ex.en)} aria-label="Cümləni dinlə">
              🔊
            </button>
            <div>
              <div className="ex-en">{ex.en}</div>
              <div className="ex-az">{ex.az}</div>
            </div>
          </div>
        ))}
      </div>

      {data.tip && <div className="explain-tip">💡 {data.tip}</div>}
      <div className="explain-foot">AI ilə hazırlanıb, səhv ola bilər.</div>
    </>
  );
}
