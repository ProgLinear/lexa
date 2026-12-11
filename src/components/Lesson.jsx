import { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { speak } from '../lib/speak.js';
import Explain from './Explain.jsx';

export default function Lesson({ lesson, isReview, marks, onMark, onClose, onFinish }) {
  const total = lesson.words.length;
  const [step, setStep] = useState(0); // 0..total-1 kartlar, total = bitirmə ekranı
  const [revealed, setRevealed] = useState(false);

  const finished = step === total;
  const word = lesson.words[step];

  function next() {
    if (!revealed) return setRevealed(true); // əvvəlcə tərcüməni göstər
    setStep((s) => s + 1);
    setRevealed(false);
  }

  function back() {
    if (step === 0) return;
    setStep((s) => s - 1);
    setRevealed(false);
  }

  // Bitirmə ekranında konfeti
  useEffect(() => {
    if (!finished) return;
    const fire = (x) =>
      confetti({
        particleCount: 80,
        spread: 70,
        startVelocity: 42,
        origin: { x, y: 0.7 },
        colors: ['#e0663f', '#2e7d6b', '#f2c14e', '#1d2433'],
      });
    fire(0.25);
    fire(0.75);
    const t = setTimeout(() => fire(0.5), 300);
    return () => clearTimeout(t);
  }, [finished]);

  // Klaviatura: Space / Enter / → irəli, ← geri, Esc bağla
  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') return onClose();
      if (finished) {
        if (e.key === 'Enter') {
          e.preventDefault();
          onFinish();
        }
        return;
      }
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') {
        e.preventDefault();
        next();
      } else if (e.key === 'ArrowLeft') back();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="lesson" role="dialog" aria-modal="true" aria-label={`Gün ${lesson.index + 1}`}>
      <div className="lesson-top">
        <button type="button" className="close" onClick={onClose} aria-label="Bağla">
          ✕
        </button>
        <div className="progress" aria-hidden="true">
          <div className="progress-fill" style={{ width: `${(step / total) * 100}%` }} />
        </div>
      </div>

      {!finished ? (
        <div className="lesson-body">
          <div className="lesson-meta">
            Gün {lesson.index + 1} · {step + 1} / {total}
            {isReview && <span className="review-tag">Təkrar</span>}
          </div>

          <div className="card" key={step}>
            <button
              type="button"
              className={`bookmark${marks[word.en] === 'learn' ? ' on' : ''}`}
              onClick={() => onMark(word.en, marks[word.en] === 'learn' ? null : 'learn')}
              aria-pressed={marks[word.en] === 'learn'}
              aria-label="Öyrənilməli"
              title={marks[word.en] === 'learn' ? 'Öyrənilməlidən çıxar' : 'Öyrənilməli kimi işarələ'}
            >
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                <path d="M6.5 3.5h11a1 1 0 0 1 1 1v16l-6.5-4.2-6.5 4.2v-16a1 1 0 0 1 1-1z" strokeWidth="1.8" strokeLinejoin="round" />
              </svg>
            </button>
            <div className={`card-word${isReview ? ' learned' : ''}`}>{word.en}</div>
            <button type="button" className="speak" onClick={() => speak(word.en)} aria-label="Dinlə">
              <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
                <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
                <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
            <button
              type="button"
              className={`card-translation${revealed ? ' shown' : ''}`}
              onClick={() => setRevealed(true)}
            >
              {revealed ? word.az : 'Tərcüməni görmək üçün bas'}
            </button>
            <Explain word={word} />
          </div>
        </div>
      ) : (
        <div className="lesson-body done-screen">
          <div className="done-badge">
            <svg viewBox="0 0 24 24" width="64" height="64" aria-hidden="true">
              <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <h2>{isReview ? 'Təkrar tamamlandı!' : 'Dərs tamamlandı!'}</h2>
          <p>
            {isReview
              ? `Gün ${lesson.index + 1}-in sözlərini yenidən keçdin.`
              : `${total} yeni söz öyrəndin. Gün ${lesson.index + 1} yolda yaşıl rəngə boyandı.`}
          </p>
        </div>
      )}

      <div className="lesson-footer">
        {!finished ? (
          <>
            <button type="button" className="btn btn-ghost" onClick={back} disabled={step === 0}>
              Geri
            </button>
            <button type="button" className="btn btn-primary" onClick={next}>
              {!revealed ? 'Tərcüməni göstər' : step === total - 1 ? 'Bitir' : 'Növbəti'}
            </button>
          </>
        ) : (
          <button type="button" className="btn btn-primary wide" onClick={onFinish}>
            Davam et
          </button>
        )}
      </div>
    </div>
  );
}
