import { useEffect, useRef, useState } from 'react';
import { EFFORTS, PROVIDERS, detectProvider, loadSettings, saveSettings } from '../lib/settings.js';
import { autoChoice, errorMessage, listModels, testKey } from '../lib/ai.js';
import { exportBackup, mergeImport, parseBackup, wordsOnly } from '../lib/mywords.js';
import Modal from './Modal.jsx';

function mask(key) {
  return key.length > 14 ? `${key.slice(0, 8)}…${key.slice(-4)}` : '••••';
}

export default function Settings({ myWords, onMyWordsChange }) {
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

      <MyWordsBackup words={myWords} onChange={onMyWordsChange} />
    </div>
  );
}

// "Sözlərim" üçün ixrac / idxal / təmizləmə.
function MyWordsBackup({ words, onChange }) {
  const [status, setStatus] = useState(null); // { type: 'ok' | 'err', text }
  const [incoming, setIncoming] = useState(null); // idxal ediləcək siyahı
  const [confirmClear, setConfirmClear] = useState(false);
  const fileRef = useRef(null);
  const clearTimer = useRef(null);
  const count = wordsOnly(words).length;

  useEffect(() => () => clearTimeout(clearTimer.current), []);

  function exportWords() {
    if (count === 0) {
      setStatus({ type: 'err', text: 'Sözlərim boşdur: ixrac ediləcək söz yoxdur.' });
      return;
    }
    const blob = new Blob([JSON.stringify(exportBackup(words), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lexa-sozlerim-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatus({ type: 'ok', text: `${count} söz ixrac edildi.` });
  }

  async function onFile(e) {
    const file = e.target.files?.[0];
    e.target.value = ''; // eyni faylı yenidən seçmək olsun
    if (!file) return;
    try {
      const list = parseBackup(await file.text());
      if (wordsOnly(list).length === 0) throw new Error('empty');
      setStatus(null);
      setIncoming(list);
    } catch {
      setStatus({ type: 'err', text: 'Faylda söz tapılmadı və ya format yanlışdır.' });
    }
  }

  function confirmImport(mode) {
    const next = mergeImport(words, incoming, mode);
    onChange(next);
    setIncoming(null);
    setStatus({ type: 'ok', text: `İdxal edildi. İndi Sözlərimdə ${wordsOnly(next).length} söz var.` });
  }

  function clear() {
    clearTimeout(clearTimer.current);
    if (!confirmClear) {
      setConfirmClear(true);
      clearTimer.current = setTimeout(() => setConfirmClear(false), 2500);
      return;
    }
    setConfirmClear(false);
    onChange([]);
    setStatus({ type: 'ok', text: 'Sözlərim təmizləndi.' });
  }

  return (
    <section className="settings-card mw-backup">
      <h2>Sözlərim</h2>
      <p className="toggle-sub">
        {count} söz. Yedək .json faylı kimi saxlanır. Köhnə Lexa tərcüməçisinin <code>dictionary.json</code> faylını da idxal etmək olar.
      </p>
      <div className="mw-backup-actions">
        <button type="button" className="btn-primary-sm" onClick={exportWords}>
          İxrac et
        </button>
        <button type="button" className="btn-ghost-sm" onClick={() => fileRef.current?.click()}>
          İdxal et
        </button>
        <button type="button" className={`btn-ghost-sm danger key-remove${confirmClear ? ' confirm' : ''}`} onClick={clear}>
          {confirmClear ? 'Əminsən? Yenidən bas' : 'Təmizlə'}
        </button>
        <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={onFile} />
      </div>
      {status && <div className={`settings-status ${status.type}`}>{status.text}</div>}

      {incoming && (
        <Modal title="Sözləri idxal et" onClose={() => setIncoming(null)}>
          <p className="modal-text">
            Faylda <strong>{wordsOnly(incoming).length}</strong> söz tapıldı. Mövcud sözlərlə nə edilsin?
          </p>
          <div className="import-choices">
            <button type="button" className="import-choice" onClick={() => confirmImport('merge')}>
              <strong>Birləşdir</strong>
              <span>Mövcud sözlər qalır, yalnız yenilər əlavə olunur</span>
            </button>
            <button type="button" className="import-choice danger" onClick={() => confirmImport('overwrite')}>
              <strong>Əvəz et</strong>
              <span>Mövcud sözlər silinir</span>
            </button>
          </div>
          <div className="modal-actions">
            <button type="button" className="btn-ghost-sm" onClick={() => setIncoming(null)}>
              Ləğv et
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}
