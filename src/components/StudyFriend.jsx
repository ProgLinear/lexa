import { useEffect, useRef, useState } from 'react';
import { sendToFriend, learnedInfo, loadChat, saveChat, clearChat, hasApiKey } from '../lib/friend.js';
import { speak } from '../lib/speak.js';

function greeting(completed) {
  const { count, recent } = learnedInfo(completed);
  if (count === 0) {
    return "Hi! I'm your Study Friend. Let's talk in simple English. What is your name?";
  }
  const word = recent[recent.length - 1];
  return `Hi! I'm your Study Friend. You know ${count} words now, great job! Let's use them. Today you learned "${word}". How are you today?`;
}

// Mətndə verilən hissələri vurğulayır: [{text, mark}] seqmentləri qaytarır.
function segments(text, parts) {
  const ranges = [];
  for (const part of parts) {
    if (!part) continue;
    // Əvvəlcə tam söz kimi axtar ("go" sözü "good" içində tapılmasın), sonra adi axtarış.
    const escaped = part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const candidates = [
      ...[...text.matchAll(new RegExp(`(?<![A-Za-z])${escaped}(?![A-Za-z])`, 'g'))].map((m) => m.index),
      ...[...text.matchAll(new RegExp(escaped, 'g'))].map((m) => m.index),
    ];
    for (const idx of candidates) {
      const end = idx + part.length;
      if (!ranges.some(([s, e]) => idx < e && end > s)) {
        ranges.push([idx, end]);
        break;
      }
    }
  }
  ranges.sort((a, b) => a[0] - b[0]);
  const out = [];
  let pos = 0;
  for (const [s, e] of ranges) {
    if (s > pos) out.push({ text: text.slice(pos, s) });
    out.push({ text: text.slice(s, e), mark: true });
    pos = e;
  }
  if (pos < text.length) out.push({ text: text.slice(pos) });
  return out;
}

function Highlighted({ text, parts, className }) {
  return segments(text, parts).map((seg, i) =>
    seg.mark ? (
      <mark key={i} className={className}>
        {seg.text}
      </mark>
    ) : (
      <span key={i}>{seg.text}</span>
    )
  );
}

export default function StudyFriend({ completed, onNavigate }) {
  const [messages, setMessages] = useState(() => loadChat() || [{ role: 'friend', text: greeting(completed) }]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const endRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    saveChat(messages);
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, busy]);

  async function send(e) {
    e.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    setInput('');
    setError(null);

    const history = messages.map((m) => ({ role: m.role, text: m.text }));
    const userMsg = { role: 'user', text };
    setMessages((m) => [...m, userMsg]);
    setBusy(true);
    try {
      const res = await sendToFriend({ history, message: text, completed });
      setMessages((m) => {
        const next = [...m];
        // Düzəlişləri istifadəçinin mesajına bağla
        next[next.length - 1] = { ...userMsg, corrections: res.corrections, corrected: res.corrected_sentence };
        return [...next, { role: 'friend', text: res.reply }];
      });
    } catch (err) {
      setError({ text: err.message, offline: err.offline, retry: text });
      setMessages((m) => m.slice(0, -1)); // göndərilməyən mesajı geri götür
      setInput(text);
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  }

  function reset() {
    clearChat();
    setError(null);
    setMessages([{ role: 'friend', text: greeting(completed) }]);
  }

  return (
    <div className="friend">
      <header className="page-head friend-head">
        <div>
          <h1>Study Friend</h1>
          <p>Öyrəndiyin sözlərlə ingiliscə danış. Səhvlərin qırmızı ilə göstərilir, düzgün variant altında yaşıl yazılır.</p>
        </div>
        <button type="button" className="btn-ghost-sm" onClick={reset} disabled={busy}>
          Yeni söhbət
        </button>
      </header>

      {!hasApiKey() && (
        <div className="friend-setup">
          <strong>Study Friend üçün API açarı lazımdır</strong>
          <p>Söhbət süni intellektlə işləyir. Tənzimləmələrdə öz API açarını əlavə et: Claude, ChatGPT, Gemini və ya OpenRouter.</p>
          <button type="button" className="btn-primary-sm" onClick={() => onNavigate('settings')}>
            Tənzimləmələrə keç
          </button>
        </div>
      )}

      <div className="chat">
        {messages.map((msg, i) => (
          <div key={i} className={`bubble-row from-${msg.role}`}>
            {msg.role === 'friend' && (
              <img className="bubble-avatar" src={`${import.meta.env.BASE_URL}logo.svg`} alt="" width="32" height="32" />
            )}
            <div className="bubble-col">
              <div className="bubble">
                {msg.role === 'user' && msg.corrections?.length ? (
                  <Highlighted text={msg.text} parts={msg.corrections.map((c) => c.wrong)} className="err" />
                ) : (
                  msg.text
                )}
                {msg.role === 'friend' && (
                  <button type="button" className="bubble-speak" onClick={() => speak(msg.text)} aria-label="Dinlə">
                    🔊
                  </button>
                )}
              </div>

              {msg.role === 'user' && msg.corrections?.length > 0 && (
                <div className="correction">
                  <div className="correction-line">
                    <span className="correction-label">Düzgün:</span>
                    <span>
                      <Highlighted
                        text={msg.corrected || msg.text}
                        parts={msg.corrections.map((c) => c.correct)}
                        className="ok"
                      />
                    </span>
                  </div>
                  <ul className="correction-list">
                    {msg.corrections.map((c, j) => (
                      <li key={j}>
                        <mark className="err">{c.wrong}</mark>
                        <span className="arrow">→</span>
                        <mark className="ok">{c.correct}</mark>
                        <span className="why">{c.why_az}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {msg.role === 'user' && msg.corrections && msg.corrections.length === 0 && (
                <div className="correction-none">✓ Səhv yoxdur</div>
              )}
            </div>
          </div>
        ))}

        {busy && (
          <div className="bubble-row from-friend">
            <img className="bubble-avatar" src={`${import.meta.env.BASE_URL}logo.svg`} alt="" width="32" height="32" />
            <div className="bubble">
              <div className="explain-loading"><span /><span /><span /></div>
            </div>
          </div>
        )}

        {error && (
          <div className="friend-error">
            {error.text}
            {!hasApiKey() && (
              <button type="button" className="btn-primary-sm" onClick={() => onNavigate('settings')}>
                Tənzimləmələrə keç
              </button>
            )}
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form className="composer composer-row" onSubmit={send}>
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="İngiliscə yaz…"
          aria-label="Mesaj"
          maxLength={500}
          autoFocus
        />
        <button type="submit" disabled={!input.trim() || busy || !hasApiKey()} aria-label="Göndər">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d="M4 12l16-8-6 16-2.5-6.5z" fill="currentColor" />
          </svg>
        </button>
      </form>
    </div>
  );
}
