import { useEffect, useRef } from 'react';
import { units } from '../lib/lessons.js';

function Check() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Lock() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
      <rect x="5" y="11" width="14" height="9.5" rx="2.5" fill="currentColor" />
      <path d="M8.5 11V8.5a3.5 3.5 0 0 1 7 0V11" fill="none" stroke="currentColor" strokeWidth="2.2" />
    </svg>
  );
}

// Zaman xətti: ortada şaquli xətt, hər gün bir "stansiya", yanında həmin günün ilk sözləri.
export default function Path({ completed, justDone, marks, onOpen }) {
  const currentRef = useRef(null);

  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: 'center', behavior: justDone === null ? 'auto' : 'smooth' });
  }, [completed, justDone]);

  return (
    <div className="path">
      <header className="page-head">
        <h1>Bugünkü yol</h1>
        <p>Hər dayanacaq 15 sözdür. Bitirdiyin günlər xəttin üzərində rənglənir.</p>
      </header>

      {units.map((unit) => (
        <section key={unit.number} className="chapter">
          <header className="chapter-head">
            <span className="chapter-no">{String(unit.number).padStart(2, '0')}</span>
            <div>
              <div className="chapter-title">Fəsil {unit.number}</div>
              <div className="chapter-sub">
                Sözlər {unit.from}–{unit.to}
              </div>
            </div>
          </header>

          <ol className="timeline">
            {unit.lessons.map((lesson) => {
              const state =
                lesson.index < completed ? 'done' : lesson.index === completed ? 'current' : 'locked';
              const side = lesson.index % 2 === 0 ? 'left' : 'right';

              return (
                <li
                  key={lesson.index}
                  className={`stop stop-${state} side-${side}${lesson.index === justDone ? ' just-done' : ''}`}
                  ref={state === 'current' ? currentRef : null}
                >
                  <span className="stop-dot" aria-hidden="true">
                    {state === 'done' ? <Check /> : state === 'locked' ? <Lock /> : lesson.index + 1}
                  </span>

                  <button
                    type="button"
                    className="stop-card"
                    disabled={state === 'locked'}
                    onClick={() => onOpen(lesson.index)}
                  >
                    <span className="stop-day">
                      Gün {lesson.index + 1}
                      {state === 'done' && <em>öyrənildi</em>}
                    </span>
                    <span className="stop-words">
                      {lesson.words.slice(0, 4).map((w, i) => (
                        <span
                          key={w.en}
                          className={state === 'done' || marks[w.en] === 'read' ? 'learned' : undefined}
                        >
                          {i > 0 && ', '}
                          {w.en}
                        </span>
                      ))}
                      …
                    </span>
                    {state === 'current' && <span className="stop-cta">Başla →</span>}
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
