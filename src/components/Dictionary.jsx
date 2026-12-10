import { useEffect, useMemo, useState } from 'react';
import { ALL_WORDS, WORDS_PER_LESSON } from '../lib/lessons.js';

const FILTERS = [
  { id: 'all', label: 'Hamısı' },
  { id: 'read', label: 'Oxunmuş' },
  { id: 'learn', label: 'Öyrənilməli' },
];

export default function Dictionary({ marks, onMark, completed }) {
  // Öyrən bölməsində tamamlanmış dərslərin sözləri avtomatik "öyrənilmiş" sayılır.
  const learnedCount = completed * WORDS_PER_LESSON;
  // "Öyrənilməli" işarəsi üstündür: öyrənilmiş sözü də təkrar üçün işarələmək olar.
  const statusOf = (w) =>
    marks[w.en] === 'learn' ? 'learn' : w.n <= learnedCount ? 'done' : marks[w.en];

  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [menu, setMenu] = useState(null); // { x, y, word }

  // Menyu açıqdırsa, istənilən klik / scroll / Esc onu bağlayır.
  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(null);
    const onKey = (e) => e.key === 'Escape' && close();
    window.addEventListener('click', close);
    window.addEventListener('scroll', close, true);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('click', close);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('keydown', onKey);
    };
  }, [menu]);

  const numbered = useMemo(() => ALL_WORDS.map((w, i) => ({ ...w, n: i + 1 })), []);

  const counts = useMemo(() => {
    const c = { all: numbered.length, read: 0, learn: 0 };
    for (const w of numbered) {
      const st = statusOf(w);
      if (st === 'done' || st === 'read') c.read++;
      else if (st === 'learn') c.learn++;
    }
    return c;
  }, [marks, learnedCount]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return numbered.filter((w) => {
      const st = statusOf(w);
      const passes =
        filter === 'all' ||
        (filter === 'read' && (st === 'done' || st === 'read')) ||
        (filter === 'learn' && st === 'learn');
      return (
        passes &&
        (!q || w.en.toLowerCase().includes(q) || w.az.toLowerCase().includes(q))
      );
    });
  }, [filter, query, marks, learnedCount]);

  function toggleRead(word) {
    onMark(word, marks[word] === 'read' ? null : 'read');
  }

  function openMenu(e, word) {
    e.preventDefault();
    // Menyunun ekrandan çıxmaması üçün koordinatı məhdudlaşdır.
    const x = Math.min(e.clientX, window.innerWidth - 220);
    const y = Math.min(e.clientY, window.innerHeight - 120);
    setMenu({ x, y, word });
  }

  return (
    <div className="dictionary">
      <header className="page-head">
        <h1>Lüğət</h1>
        <p>
          Bütün {ALL_WORDS.length} söz. <kbd>2× klik</kbd> oxunmuş kimi işarələyir, <kbd>sağ klik</kbd>{' '}
          öyrənilməli siyahısına əlavə edir.
        </p>
      </header>

      <div className="dict-tools">
        <div className="segmented" role="tablist">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={filter === f.id}
              className={filter === f.id ? 'on' : ''}
              onClick={() => setFilter(f.id)}
            >
              {f.label} <span>{counts[f.id] || 0}</span>
            </button>
          ))}
        </div>
        <input
          className="search"
          type="search"
          placeholder="Axtar: söz və ya tərcümə"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {rows.length === 0 ? (
        <div className="empty">Bu siyahıda hələ söz yoxdur.</div>
      ) : (
        <ul className="word-list">
          {rows.map((w) => {
            const mark = statusOf(w);
            return (
              <li
                key={w.en}
                className={`word-row${mark ? ` mark-${mark === 'done' ? 'read' : mark}` : ''}`}
                onDoubleClick={() => toggleRead(w.en)}
                onContextMenu={(e) => openMenu(e, w.en)}
                title="2× klik: oxundu · sağ klik: öyrənilməli"
              >
                <span className="word-n">{w.n}</span>
                <span className="word-en">{w.en}</span>
                <span className="word-az">{w.az}</span>
                <span className="word-tag">
                  {mark === 'done' && 'Öyrənildi'}
                  {mark === 'read' && 'Oxundu'}
                  {mark === 'learn' && 'Öyrənilməli'}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      {menu && (
        <div
          className="ctx-menu"
          style={{ left: menu.x, top: menu.y }}
          onClick={(e) => e.stopPropagation()}
          onContextMenu={(e) => e.preventDefault()}
        >
          <div className="ctx-title">{menu.word}</div>
          <button
            type="button"
            className="ctx-primary"
            onClick={() => {
              onMark(menu.word, marks[menu.word] === 'learn' ? null : 'learn');
              setMenu(null);
            }}
          >
            {marks[menu.word] === 'learn' ? 'Öyrənilməlidən çıxar' : '★ Öyrənilməli'}
          </button>
        </div>
      )}
    </div>
  );
}
