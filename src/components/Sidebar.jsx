import { lessons, TOTAL_WORDS, WORDS_PER_LESSON } from '../lib/lessons.js';

const ITEMS = [
  {
    id: 'learn',
    label: 'Öyrən',
    icon: (
      <path d="M4 19V6a2 2 0 0 1 2-2h9l5 5v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM14 4v5h5M8 13h8M8 17h5" />
    ),
  },
  {
    id: 'dictionary',
    label: 'Lüğət',
    icon: <path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5zM5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3M9 7h6M9 10.5h4" />,
  },
];

export default function Sidebar({ view, onNavigate, completed }) {
  const learned = Math.min(completed * WORDS_PER_LESSON, TOTAL_WORDS);
  const pct = Math.round((completed / lessons.length) * 100);

  return (
    <aside className="sidebar">
      <div className="brand">
        <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="" width="36" height="36" />
        <span>lexa</span>
      </div>

      <nav className="nav">
        {ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`nav-item${view === item.id ? ' active' : ''}`}
            onClick={() => onNavigate(item.id)}
          >
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                {item.icon}
              </g>
            </svg>
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="side-progress">
        <div className="side-progress-top">
          <span>İrəliləyiş</span>
          <span>{pct}%</span>
        </div>
        <div className="side-bar">
          <i style={{ width: `${pct}%` }} />
        </div>
        <div className="side-progress-sub">
          {learned} / {TOTAL_WORDS} söz
        </div>
      </div>
    </aside>
  );
}
