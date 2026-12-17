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
  {
    id: 'mywords',
    label: 'Sözlərim',
    icon: <path d="M4 5h8M8 3v2M5.5 5c.8 3.4 3 6 6 7.5M10.5 5c-.8 3.4-3 6-6 7.5M13 21l4-9 4 9M14.5 18h5" />,
  },
  {
    id: 'friend',
    label: 'Study Friend',
    icon: <path d="M3.5 6.5A1.5 1.5 0 0 1 5 5h9a1.5 1.5 0 0 1 1.5 1.5v6A1.5 1.5 0 0 1 14 14H8.5L5 17v-3a1.5 1.5 0 0 1-1.5-1.5zM15.5 9H19a1.5 1.5 0 0 1 1.5 1.5v6A1.5 1.5 0 0 1 19 18v2.5L16 18h-4.5A1.5 1.5 0 0 1 10 16.5V14" />,
  },
];

const SETTINGS = {
  id: 'settings',
  label: 'Tənzimləmələr',
  icon: <path d="M12 9.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6zM19 12a7 7 0 0 0-.1-1.2l2-1.5-2-3.4-2.3.9a7 7 0 0 0-2-1.2L14.2 3h-4l-.4 2.6a7 7 0 0 0-2 1.2l-2.4-.9-2 3.4 2 1.5a7 7 0 0 0 0 2.4l-2 1.5 2 3.4 2.4-.9a7 7 0 0 0 2 1.2l.4 2.6h4l.4-2.6a7 7 0 0 0 2-1.2l2.3.9 2-3.4-2-1.5c.1-.4.1-.8.1-1.2z" />,
};

function Icon({ children }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {children}
      </g>
    </svg>
  );
}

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

      <div className="side-bottom">
        <div className="side-row">
          <button
            type="button"
            className={`nav-item${view === 'settings' ? ' active' : ''}`}
            onClick={() => onNavigate('settings')}
          >
            <Icon>{SETTINGS.icon}</Icon>
            <span>{SETTINGS.label}</span>
          </button>
          <button
            type="button"
            className={`about-btn${view === 'about' ? ' active' : ''}`}
            onClick={() => onNavigate('about')}
            aria-label="Haqqında"
            title="Haqqında"
          >
            <Icon>
              <circle cx="12" cy="12" r="8.5" />
              <path d="M12 11v5.5M12 7.6v.4" />
            </Icon>
          </button>
        </div>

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
      </div>
    </aside>
  );
}
