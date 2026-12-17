import { useEffect, useMemo, useRef, useState } from 'react';
import Modal from './Modal.jsx';
import Toast, { useToast } from './Toast.jsx';
import { speak } from '../lib/speak.js';
import { hasAiKey, loadEngine, saveEngine, translate } from '../lib/translate.js';
import {
  SEP_COLORS,
  SEP_STYLES,
  addSeparator,
  addWord,
  moveItem,
  removeAt,
  removeWord,
  toggleFavorite,
  wordsOnly,
} from '../lib/mywords.js';

const SORTS = [
  { id: 'newest', label: 'Yeni' },
  { id: 'oldest', label: 'Köhnə' },
  { id: 'az', label: 'A–Z' },
  { id: 'fav', label: '★' },
  { id: 'longest', label: 'Uzun' },
];
const STYLE_LABELS = { simple: 'Sadə', bold: 'Qalın', dashed: 'Kəsik' };
const COLOR_LABELS = { accent: 'Vurğu', muted: 'Solğun', green: 'Yaşıl', danger: 'Qırmızı' };

// "a, b; c" → ["a", "b", "c"]: tərcümədəki ayrı-ayrı mənalar
const parts = (s) => s.split(/\s*[,;]\s*/).map((t) => t.trim()).filter(Boolean);

function today() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export default function MyWords({ words, onChange }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null); // translate() nəticəsi + { word }
  const [draft, setDraft] = useState(''); // saxlanacaq tərcümə (istifadəçi düzəldə bilər)
  const [engine, setEngine] = useState(loadEngine);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('newest');
  const [pending, setPending] = useState(null); // silinməsi təsdiq gözləyən sətir
  const [drag, setDrag] = useState(null); // { from, over }
  const [modal, setModal] = useState(null); // 'word' | 'separator'
  const [toast, showToast] = useToast();
  const inputRef = useRef(null);
  const draftRef = useRef(null);
  const rightShift = useRef(false);
  const pendingTimer = useRef(null);

  // Sağ Shift + Enter son tərcüməni dərhal saxlayır: hansı Shift-in basıldığını izləyirik.
  useEffect(() => {
    const down = (e) => e.code === 'ShiftRight' && (rightShift.current = true);
    const up = (e) => e.code === 'ShiftRight' && (rightShift.current = false);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      clearTimeout(pendingTimer.current);
    };
  }, []);

  const count = useMemo(() => wordsOnly(words).length, [words]);

  // Tərcümə sahəsinin hündürlüyü mətnə uyğun böyüyür.
  useEffect(() => {
    const el = draftRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [draft, result]);

  async function doTranslate({ skipMine = false, use = engine } = {}) {
    const q = text.trim();
    if (!q) return showToast('Mətn daxil et');
    setBusy(true);
    setResult(null);
    try {
      const r = await translate(q, { myWords: words, engine: use, skipMine });
      setResult({ word: q, ...r });
      setDraft(r.translation);
      if (r.warning) showToast(r.warning, true);
    } catch {
      showToast('Tərcümə alınmadı. İnternet bağlantısını yoxla.', true);
    } finally {
      setBusy(false);
    }
  }

  function chooseEngine(next) {
    if (next === engine) return;
    if (next === 'ai' && !hasAiKey()) {
      showToast('AI tərcümə üçün Tənzimləmələrdə API açarı əlavə et.', true);
      return;
    }
    setEngine(next);
    saveEngine(next);
    // Göstərilən nəticəni yeni mühərriklə yenilə
    if (result && result.source !== 'mywords' && text.trim() && !busy) doTranslate({ use: next });
  }

  // Alternativ olaraq ən çox işlənən 2 məna (əsas tərcümədə olanlar təkrarlanmır).
  const topAlternatives = useMemo(() => {
    if (!result) return [];
    const own = parts(result.translation);
    const byScore = result.meanings
      .flatMap((m) => m.terms)
      .map((t, i) => ({ ...t, i }))
      .sort((a, b) => (b.score || 0) - (a.score || 0) || a.i - b.i);
    const pool = [
      ...byScore,
      ...result.alternatives.map((az) => ({ az, hint: '' })),
      ...(result.ngsl ? result.ngsl.split(/\s*;\s*/).map((az) => ({ az, hint: '' })) : []),
    ];
    const seen = new Set(own);
    const out = [];
    for (const t of pool) {
      if (seen.has(t.az)) continue;
      seen.add(t.az);
      out.push(t);
      if (out.length === 2) break;
    }
    return out;
  }, [result]);

  // Mənaya klik: tərcüməyə əlavə edir və ya oradan çıxarır.
  const draftParts = parts(draft);
  const isPicked = (term) => parts(term).every((t) => draftParts.includes(t));
  function toggleTerm(term) {
    const own = parts(term);
    setDraft((isPicked(term) ? draftParts.filter((t) => !own.includes(t)) : [...draftParts, ...own.filter((t) => !draftParts.includes(t))]).join(', '));
  }

  function save(word, translation) {
    const { list, updated } = addWord(words, word, translation);
    onChange(list);
    showToast(updated ? `"${word}" yeniləndi ✓` : `"${word}" Sözlərimə əlavə edildi ✓`);
  }

  function onInputKey(e) {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    if (rightShift.current) {
      if (result && draft.trim()) save(result.word, draft);
    } else if (!busy) {
      doTranslate();
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(draft);
      showToast('Kopyalandı ✓');
    } catch {
      showToast('Kopyalana bilmədi', true);
    }
  }

  // Silmə iki kliklə: birinci klik düyməni qırmızı edir, 2.5 saniyə ərzində ikinci klik silir.
  function confirmDelete(key, action) {
    clearTimeout(pendingTimer.current);
    if (pending === key) {
      setPending(null);
      action();
      return;
    }
    setPending(key);
    pendingTimer.current = setTimeout(() => setPending(null), 2500);
  }

  // Görünən sətirlər; `index` elementin əsl siyahıdakı yeridir (silmə və sürükləmə üçün).
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = words.map((item, index) => ({ item, index }));
    if (q) {
      list = list.filter(({ item }) =>
        item.type === 'word'
          ? item.word.includes(q) || item.translation.toLowerCase().includes(q)
          : item.tag.value.toLowerCase().includes(q)
      );
    }
    if (sort === 'newest') return list.reverse();
    if (sort === 'oldest') return list;
    // Digər sıralamalar yalnız sözləri göstərir (ayırıcılar xronoloji görünüşə aiddir).
    const only = list.filter(({ item }) => item.type === 'word');
    if (sort === 'az') return only.sort((a, b) => a.item.word.localeCompare(b.item.word));
    if (sort === 'fav') return only.sort((a, b) => Number(Boolean(b.item.favorite)) - Number(Boolean(a.item.favorite)));
    return only.sort((a, b) => b.item.word.length - a.item.word.length);
  }, [words, query, sort]);

  // Ayırıcıları yalnız xronoloji görünüşdə və axtarış olmadan sürükləmək olar.
  const canDrag = (sort === 'newest' || sort === 'oldest') && !query.trim();

  function drop(target) {
    const from = drag?.from;
    setDrag(null);
    if (from == null) return;
    // "Yeni" görünüşü tərsinədir: hədəfin üstünə atmaq siyahıda ondan sonra gəlmək deməkdir.
    const to = sort === 'newest' ? target + 1 : target;
    if (from === target || from === to) return;
    onChange(moveItem(words, from, to));
  }

  const dropProps = (index) =>
    canDrag && drag
      ? {
          onDragOver: (e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
          },
          onDragEnter: () => index !== drag.from && setDrag((d) => d && { ...d, over: index }),
          onDrop: (e) => {
            e.preventDefault();
            drop(index);
          },
        }
      : {};

  return (
    <div className="mywords">
      <header className="page-head">
        <h1>Sözlərim</h1>
        <p>
          İngiliscə söz və ya ifadəni tərcümə et, saxla və öz lüğətini yarat. Lüğətində <strong>{count}</strong> söz var.
        </p>
      </header>

      <section className="tr-panel" aria-label="Tərcümə">
        <div className="tr-langs">
          <span className="tr-lang on">EN · English</span>
          <span aria-hidden="true">→</span>
          <span className="tr-lang">AZ · Azərbaycanca</span>
          <div className="segmented tr-engine" role="tablist" aria-label="Tərcümə mühərriki">
            <button
              type="button"
              role="tab"
              aria-selected={engine === 'google'}
              className={engine === 'google' ? 'on' : ''}
              onClick={() => chooseEngine('google')}
              title="Google Translate: pulsuz, bütün mənalar və variantlar"
            >
              Google
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={engine === 'ai'}
              className={engine === 'ai' ? 'on' : ''}
              onClick={() => chooseEngine('ai')}
              title={hasAiKey() ? 'AI: daha dəqiq və təbii tərcümə, nümunələrlə (API açarın ilə)' : 'AI üçün Tənzimləmələrdə API açarı əlavə et'}
            >
              ✦ AI
            </button>
          </div>
        </div>

        <div className="tr-body">
          <div className="composer-row tr-input">
            <input
              ref={inputRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={onInputKey}
              placeholder="Bir sözlə başla…"
              aria-label="İngiliscə söz və ya ifadə"
              maxLength={500}
              autoComplete="off"
              spellCheck="false"
              autoFocus
            />
            <button type="button" onClick={() => doTranslate()} disabled={busy || !text.trim()} aria-label="Tərcümə et">
              {busy ? (
                <span className="spinner" aria-hidden="true" />
              ) : (
                <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                  <path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </button>
          </div>
          <p className="tr-hint">
            <kbd>Enter</kbd> tərcümə et · <kbd>Sağ Shift</kbd> + <kbd>Enter</kbd> Sözlərimə əlavə et
          </p>
        </div>

        {result && (
          <div className="tr-output">
            <div className="tr-output-top">
              <button type="button" className="tr-speak" onClick={() => speak(result.word)} aria-label="Dinlə" title={`"${result.word}" səsləndir`}>
                <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                  <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
                  <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </button>
              <textarea
                ref={draftRef}
                className="tr-draft"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                rows={1}
                spellCheck="false"
                aria-label="Tərcümə (düzəldə bilərsən)"
                title="Tərcüməni düzəldə bilərsən"
              />
              <div className="tr-output-actions">
                <button type="button" className="btn-ghost-sm" onClick={copy} disabled={!draft.trim()}>
                  Kopyala
                </button>
                <button type="button" className="btn-primary-sm" onClick={() => save(result.word, draft)} disabled={!draft.trim()}>
                  + Sözlərimə əlavə et
                </button>
              </div>
            </div>


            {topAlternatives.length > 0 && (
              <div className="tr-chips">
                {topAlternatives.map((t) => (
                  <TermChip key={t.az} term={t.az} hint={t.hint} on={isPicked(t.az)} onClick={() => toggleTerm(t.az)} />
                ))}
              </div>
            )}

            {result.examples.length > 0 && (
              <ul className="tr-examples">
                {result.examples.map((ex) => (
                  <li key={ex.en}>
                    <button type="button" onClick={() => speak(ex.en)} aria-label="Dinlə">
                      🔊
                    </button>
                    <span>
                      <b>{ex.en}</b> — {ex.az}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {result.note && <p className="tr-note">💡 {result.note}</p>}

          </div>
        )}
      </section>

      <section className="mw-section">
        <h2 className="mw-title">
          Saxladığım sözlər <span>{count}</span>
        </h2>

        <div className="dict-tools">
          <input
            className="search"
            type="search"
            placeholder="Axtar…"
            aria-label="Sözlərimdə axtar"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="segmented" role="tablist" aria-label="Sırala">
            {SORTS.map((s) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={sort === s.id}
                className={sort === s.id ? 'on' : ''}
                onClick={() => setSort(s.id)}
              >
                {s.label}
              </button>
            ))}
          </div>
          <button type="button" className="btn-ghost-sm" onClick={() => setModal('separator')}>
            ― Ayırıcı
          </button>
          <button type="button" className="btn-primary-sm" onClick={() => setModal('word')}>
            + Söz
          </button>
        </div>

        {rows.length === 0 ? (
          <div className="empty">
            {words.length === 0 ? 'Hələ söz yoxdur. Tərcümə etdiyin sözləri saxladıqca lüğətin burada böyüyəcək.' : 'Heç nə tapılmadı.'}
          </div>
        ) : (
          <ul className="word-list">
            {rows.map(({ item, index }) => {
              const over = drag?.over === index ? ' drag-over' : '';
              if (item.type === 'separator') {
                const key = `s:${index}`;
                return (
                  <li
                    key={key}
                    className={`sep-row sep-color--${item.color}${drag?.from === index ? ' dragging' : ''}${over}`}
                    draggable={canDrag}
                    onDragStart={(e) => {
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData('text/plain', String(index));
                      setDrag({ from: index, over: null });
                    }}
                    onDragEnd={() => setDrag(null)}
                    title={canDrag ? 'Sürükləyib yerini dəyiş' : undefined}
                    {...dropProps(index)}
                  >
                    <span className="sep-label">{item.tag.value}</span>
                    <span className={`sep-rule sep-rule--${item.style}`} />
                    <DeleteButton
                      pending={pending === key}
                      onClick={() => confirmDelete(key, () => onChange(removeAt(words, index)))}
                    />
                  </li>
                );
              }
              const key = `w:${item.word}`;
              return (
                <li key={key} className={`word-row my-row${item.favorite ? ' is-fav' : ''}${over}`} {...dropProps(index)}>
                  <span className="word-en">{item.word}</span>
                  <span className="word-az">{item.translation}</span>
                  <button
                    type="button"
                    className={`row-btn fav-btn${item.favorite ? ' on' : ''}`}
                    onClick={() => onChange(toggleFavorite(words, item.word))}
                    aria-pressed={Boolean(item.favorite)}
                    aria-label="Sevimli"
                    title={item.favorite ? 'Sevimlilərdən çıxar' : 'Sevimlilərə əlavə et'}
                  >
                    {item.favorite ? '★' : '☆'}
                  </button>
                  <DeleteButton
                    pending={pending === key}
                    onClick={() =>
                      confirmDelete(key, () => {
                        onChange(removeWord(words, item.word));
                        showToast(`"${item.word}" silindi`);
                      })
                    }
                  />
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {modal === 'word' && (
        <WordModal
          onClose={() => setModal(null)}
          onSave={(w, t) => {
            save(w, t);
            setModal(null);
          }}
        />
      )}
      {modal === 'separator' && (
        <SeparatorModal
          onClose={() => setModal(null)}
          onSave={(sep) => {
            onChange(addSeparator(words, sep));
            setSort((s) => (s === 'newest' || s === 'oldest' ? s : 'newest'));
            showToast('Ayırıcı əlavə edildi ✓');
            setModal(null);
          }}
        />
      )}

      <Toast toast={toast} />
    </div>
  );
}

function TermChip({ term, hint, on, onClick }) {
  return (
    <button type="button" className={`tr-chip${on ? ' on' : ''}`} onClick={onClick} aria-pressed={on} title={hint ? `EN: ${hint}` : undefined}>
      {term}
    </button>
  );
}

function DeleteButton({ pending, onClick }) {
  return (
    <button
      type="button"
      className={`row-btn del-btn${pending ? ' pending' : ''}`}
      onClick={onClick}
      aria-label={pending ? 'Silməyi təsdiqlə' : 'Sil'}
      title={pending ? 'Silmək üçün yenidən bas' : '2× bas: sil'}
    >
      ✕
    </button>
  );
}

function WordModal({ onSave, onClose }) {
  const [word, setWord] = useState('');
  const [translation, setTranslation] = useState('');
  const ready = word.trim() && translation.trim();

  return (
    <Modal title="Yeni söz" onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (ready) onSave(word, translation);
        }}
      >
        <label className="field">
          <span>Söz (EN)</span>
          <input value={word} onChange={(e) => setWord(e.target.value)} placeholder="apple" autoFocus />
        </label>
        <label className="field">
          <span>Tərcümə (AZ)</span>
          <input value={translation} onChange={(e) => setTranslation(e.target.value)} placeholder="alma" />
        </label>
        <div className="modal-actions">
          <button type="button" className="btn-ghost-sm" onClick={onClose}>
            Ləğv et
          </button>
          <button type="submit" className="btn-primary-sm" disabled={!ready}>
            Əlavə et
          </button>
        </div>
      </form>
    </Modal>
  );
}

function SeparatorModal({ onSave, onClose }) {
  const [tagType, setTagType] = useState('date');
  const [title, setTitle] = useState('');
  const [style, setStyle] = useState('simple');
  const [color, setColor] = useState('accent');
  const value = tagType === 'date' ? today() : title.trim();

  return (
    <Modal title="Ayırıcı əlavə et" onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (value) onSave({ tagType, value, style, color });
        }}
      >
        <div className="field">
          <span>Növ</span>
          <div className="segmented">
            <button type="button" className={tagType === 'date' ? 'on' : ''} onClick={() => setTagType('date')}>
              Tarix · {today()}
            </button>
            <button type="button" className={tagType === 'user' ? 'on' : ''} onClick={() => setTagType('user')}>
              Başlıq
            </button>
          </div>
        </div>

        {tagType === 'user' && (
          <label className="field">
            <span>Başlıq mətni</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Məs: Dərs 1, Qeydlərim…" autoFocus />
          </label>
        )}

        <div className="field">
          <span>Stil</span>
          <div className="segmented">
            {SEP_STYLES.map((s) => (
              <button key={s} type="button" className={style === s ? 'on' : ''} onClick={() => setStyle(s)}>
                <i className={`sep-rule sep-preview sep-rule--${s}`} /> {STYLE_LABELS[s]}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <span>Rəng</span>
          <div className="sep-colors">
            {SEP_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                className={`sep-color sep-color--${c}${color === c ? ' on' : ''}`}
                onClick={() => setColor(c)}
                aria-label={COLOR_LABELS[c]}
                aria-pressed={color === c}
                title={COLOR_LABELS[c]}
              >
                <i />
              </button>
            ))}
          </div>
        </div>

        <div className="modal-actions">
          <button type="button" className="btn-ghost-sm" onClick={onClose}>
            Ləğv et
          </button>
          <button type="submit" className="btn-primary-sm" disabled={!value}>
            Əlavə et
          </button>
        </div>
      </form>
    </Modal>
  );
}
