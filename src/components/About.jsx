import { useState } from 'react';

// Developer məlumatları: bir yerdən dəyişmək asan olsun deyə burada saxlanır.
const DEVELOPER = {
  name: 'Omar Karimov',
  github: 'https://github.com/ProgLinear',
  linkedin: 'https://www.linkedin.com/in/omar-karimov', // boşdursa göstərilmir
};
const REPO = 'https://github.com/ProgLinear/lexa';

const TEXT = {
  az: {
    title: 'Haqqında',
    lead: 'Lexa ingilis dilinin ən çox işlənən 2833 sözünü gündə 15 söz olmaqla, Azərbaycan dilində tərcümə ilə öyrənmək üçün pulsuz web tətbiqdir.',
    goalTitle: 'Məqsəd',
    goal: [
      'Söz siyahısı NGSL (New General Service List) əsasındadır: bu sözlər gündəlik ingilis mətninin təxminən 92%-ni əhatə edir.',
      'Məqsəd hər gün kiçik bir addım atmaqdır. Gün sadəcə hədəfdir: istədiyin qədər dərs keçə bilərsən.',
      'Study Friend ilə öyrəndiyin sözləri söhbətdə işlədir, səhvlərini dərhal görürsən.',
      'Sözlərim bölməsində istənilən sözü tərcümə edib öz şəxsi lüğətini yarada bilərsən.',
    ],
    devTitle: 'Developer',
    source: 'Mənbə kodu',
    license: 'Kod MIT, söz siyahısı CC BY-SA 4.0 lisenziyası ilədir.',
  },
  en: {
    title: 'About',
    lead: 'Lexa is a free web app for learning the 2,833 most common English words, 15 words a day, with Azerbaijani translations.',
    goalTitle: 'Purpose',
    goal: [
      'The word list is based on the NGSL (New General Service List), which covers about 92% of everyday English text.',
      'The idea is one small step every day. The "day" is only a target: you can complete as many lessons as you like.',
      'With Study Friend you use the words you have learned in conversation and see your mistakes right away.',
      'In My words (Sözlərim) you can translate any word and build your own personal dictionary.',
    ],
    devTitle: 'Developer',
    source: 'Source code',
    license: 'Code under MIT, word list under CC BY-SA 4.0.',
  },
};

function GitHubIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.9 1.52 2.34 1.08 2.91.83.09-.65.35-1.08.63-1.33-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.56 9.56 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.75c0 .27.18.58.69.48A10 10 0 0 0 12 2z"
      />
    </svg>
  );
}

function LinkedInIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        fill="currentColor"
        d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z"
      />
    </svg>
  );
}

export default function About() {
  const [lang, setLang] = useState('az');
  const t = TEXT[lang];

  return (
    <div className="about">
      <header className="page-head about-head">
        <h1>{t.title}</h1>
        <div className="segmented" role="tablist" aria-label="Dil / Language">
          <button type="button" role="tab" aria-selected={lang === 'az'} className={lang === 'az' ? 'on' : ''} onClick={() => setLang('az')}>
            AZ
          </button>
          <button type="button" role="tab" aria-selected={lang === 'en'} className={lang === 'en' ? 'on' : ''} onClick={() => setLang('en')}>
            EN
          </button>
        </div>
      </header>

      <section className="settings-card about-intro">
        <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="" width="56" height="56" />
        <p>{t.lead}</p>
      </section>

      <section className="settings-card">
        <h2>{t.goalTitle}</h2>
        <ul className="about-list">
          {t.goal.map((g) => (
            <li key={g}>{g}</li>
          ))}
        </ul>
      </section>

      <section className="settings-card">
        <h2>{t.devTitle}</h2>
        <div className="dev-name">{DEVELOPER.name}</div>
        <div className="about-links">
          <a href={DEVELOPER.github} target="_blank" rel="noreferrer">
            <GitHubIcon /> GitHub
          </a>
          {DEVELOPER.linkedin && (
            <a href={DEVELOPER.linkedin} target="_blank" rel="noreferrer">
              <LinkedInIcon /> LinkedIn
            </a>
          )}
          <a href={REPO} target="_blank" rel="noreferrer">
            <GitHubIcon /> {t.source}
          </a>
        </div>
        <p className="about-license">{t.license}</p>
      </section>
    </div>
  );
}
