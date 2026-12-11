import { useEffect, useState } from 'react';
import { EFFORTS, PROVIDERS, detectProvider, loadSettings, saveSettings } from '../lib/settings.js';
import { autoChoice, errorMessage, listModels, testKey } from '../lib/ai.js';

function mask(key) {
  return key.length > 14 ? `${key.slice(0, 8)}…${key.slice(-4)}` : '••••';
}

export default function Settings() {
  const [settings, setSettings] = useState(loadSettings);
  const [draft, setDraft] = useState('');
  const [status, setStatus] = useState(null); // { type: 'ok' | 'err' | 'busy', text }
  const [auto, setAuto] = useState(null); // avtomatik seçim: { model, effort }
  const [models, setModels] = useState([]);

  const provider = detectProvider(settings.apiKey);
  const draftProvider = detectProvider(draft);
  const choice = (provider && settings.choices[provider]) || {};

  function update(patch) {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveSettings(next);
  }

  useEffect(() => {
    if (!provider) return;
    let alive = true;
    autoChoice(provider, settings.apiKey).then((a) => alive && setAuto(a));
    listModels(provider, settings.apiKey).then((ids) => alive && setModels(ids)).catch(() => {});
    return () => {
      alive = false;
    };
  }, [provider, settings.apiKey]);

  async function saveKey(e) {
    e.preventDefault();
    const key = draft.trim();
    if (!key) return;
    if (!detectProvider(key)) {
      setStatus({ type: 'err', text: errorMessage({ code: 'unknown_key' }) });
      return;
    }
    setStatus({ type: 'busy', text: 'Açar yoxlanılır…' });
    try {
      const p = await testKey(key);
      update({ apiKey: key });
      setDraft('');
      setStatus({ type: 'ok', text: `${PROVIDERS[p].name} açarı işləyir. Study Friend hazırdır.` });
    } catch (err) {
      setStatus({ type: 'err', text: errorMessage(err) });
    }
  }

  function setChoice(patch) {
    const current = { model: auto?.model || '', effort: auto?.effort || 'low', ...choice };
    update({ choices: { ...settings.choices, [provider]: { ...current, ...patch } } });
  }

  return (
    <div className="settings">
      <header className="page-head">
        <h1>Tənzimləmələr</h1>
      </header>

      <section className="settings-card">
        <h2>API açarı</h2>

        {provider ? (
          <div className="key-row">
            <span className="key-badge">✓ {PROVIDERS[provider].name}</span>
            <code>{mask(settings.apiKey)}</code>
            <button type="button" className="btn-ghost-sm danger key-remove" onClick={() => update({ apiKey: '' })}>
              Sil
            </button>
          </div>
        ) : (
          <form className="key-form" onSubmit={saveKey}>
            <input
              className="key-input"
              type="password"
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                setStatus(null);
              }}
              placeholder="API açarını yapışdır"
              autoComplete="off"
              spellCheck="false"
              aria-label="API açarı"
            />
            <button type="submit" className="btn-primary-sm" disabled={!draft.trim() || status?.type === 'busy'}>
              Saxla
            </button>
          </form>
        )}
        {!provider && draftProvider && <div className="key-detected">Tanındı: {PROVIDERS[draftProvider].name}</div>}

        {status && <div className={`settings-status ${status.type}`}>{status.text}</div>}

        <div className="key-types">
          <span>Uyğun açarlar:</span>
          <ul>
            {Object.entries(PROVIDERS).map(([id, p]) => (
              <li key={id} className={provider === id ? 'on' : ''}>
                <a href={p.url} target="_blank" rel="noreferrer">
                  {p.name}
                </a>
                <code>{p.hint}</code>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="settings-card">
        <div className="toggle-row">
          <div>
            <h2>Model / Effort</h2>
            <p className="toggle-sub">{settings.manual ? 'Manual: özün seçirsən' : 'Avtomatik: Lexa ən optimal seçimi edir'}</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.manual}
            aria-label="Manual rejim"
            className={`switch${settings.manual ? ' on' : ''}`}
            onClick={() => update({ manual: !settings.manual })}
          >
            <span />
          </button>
        </div>

        {!provider ? (
          <p className="muted-line">Əvvəlcə API açarı əlavə et.</p>
        ) : !settings.manual ? (
          <div className="auto-choice">
            <span>{PROVIDERS[provider].name}</span>
            <code>{auto?.model || '…'}</code>
            <span>effort: {EFFORTS.find((e) => e.id === (auto?.effort || 'low'))?.label}</span>
          </div>
        ) : (
          <div className="manual-grid">
            <label className="field">
              <span>Model</span>
              <input
                list="lexa-models"
                value={choice.model ?? auto?.model ?? ''}
                onChange={(e) => setChoice({ model: e.target.value })}
                placeholder={auto?.model}
                spellCheck="false"
              />
              <datalist id="lexa-models">
                {models.map((id) => (
                  <option key={id} value={id} />
                ))}
              </datalist>
            </label>
            <div className="field">
              <span>Effort</span>
              <div className="segmented">
                {EFFORTS.map((ef) => (
                  <button
                    key={ef.id}
                    type="button"
                    className={(choice.effort || auto?.effort || 'low') === ef.id ? 'on' : ''}
                    onClick={() => setChoice({ effort: ef.id })}
                  >
                    {ef.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      <p className="settings-foot">
        Açar yalnız bu brauzerdə saxlanır və birbaşa seçilmiş AI provayderinə göndərilir. Ödəniş sənin hesabından çıxılır.
      </p>
    </div>
  );
}
