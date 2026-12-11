import { useState } from 'react';
import { EFFORTS, MODELS, loadSettings, saveSettings } from '../lib/settings.js';
import { testApiKey } from '../lib/friend.js';

function mask(key) {
  return key.length > 14 ? `${key.slice(0, 10)}…${key.slice(-4)}` : '••••';
}

export default function Settings() {
  const [settings, setSettings] = useState(loadSettings);
  const [draft, setDraft] = useState('');
  const [show, setShow] = useState(false);
  const [status, setStatus] = useState(null); // { type: 'ok' | 'err' | 'busy', text }

  function update(patch) {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveSettings(next);
  }

  async function saveKey(e) {
    e.preventDefault();
    const key = draft.trim();
    if (!key) return;
    if (!key.startsWith('sk-ant-')) {
      setStatus({ type: 'err', text: 'Bu, Anthropic API açarına oxşamır. Açar "sk-ant-" ilə başlayır.' });
      return;
    }
    setStatus({ type: 'busy', text: 'Açar yoxlanılır…' });
    const res = await testApiKey(key, settings.model);
    if (!res.ok) {
      setStatus({ type: 'err', text: res.message });
      return;
    }
    update({ apiKey: key });
    setDraft('');
    setShow(false);
    setStatus({ type: 'ok', text: 'Açar işləyir və yadda saxlanıldı. Study Friend hazırdır.' });
  }

  async function retest() {
    setStatus({ type: 'busy', text: 'Açar yoxlanılır…' });
    const res = await testApiKey(settings.apiKey, settings.model);
    setStatus(res.ok ? { type: 'ok', text: 'Açar işləyir.' } : { type: 'err', text: res.message });
  }

  function removeKey() {
    update({ apiKey: '' });
    setStatus({ type: 'ok', text: 'Açar bu brauzerdən silindi.' });
  }

  return (
    <div className="settings">
      <header className="page-head">
        <h1>Tənzimləmələr</h1>
        <p>Study Friend Claude süni intellekti ilə işləyir. Bunun üçün öz Anthropic API açarını əlavə et.</p>
      </header>

      <section className="settings-card">
        <h2>Anthropic API açarı</h2>

        {settings.apiKey ? (
          <div className="key-row">
            <span className="key-badge">✓ Açar əlavə olunub</span>
            <code>{mask(settings.apiKey)}</code>
            <div className="key-actions">
              <button type="button" className="btn-ghost-sm" onClick={retest} disabled={status?.type === 'busy'}>
                Yoxla
              </button>
              <button type="button" className="btn-ghost-sm danger" onClick={removeKey}>
                Sil
              </button>
            </div>
          </div>
        ) : (
          <form className="key-form" onSubmit={saveKey}>
            <div className="key-input">
              <input
                type={show ? 'text' : 'password'}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="sk-ant-..."
                autoComplete="off"
                spellCheck="false"
                aria-label="API açarı"
              />
              <button type="button" className="key-toggle" onClick={() => setShow((s) => !s)}>
                {show ? 'Gizlət' : 'Göstər'}
              </button>
            </div>
            <button type="submit" className="btn-primary-sm" disabled={!draft.trim() || status?.type === 'busy'}>
              Yoxla və saxla
            </button>
          </form>
        )}

        {status && <div className={`settings-status ${status.type}`}>{status.text}</div>}

        <ol className="settings-help">
          <li>
            <a href="https://platform.claude.com/settings/keys" target="_blank" rel="noreferrer">
              platform.claude.com
            </a>{' '}
            saytına daxil ol (Claude.ai hesabından ayrıdır).
          </li>
          <li>"API Keys" bölməsində yeni açar yarat və hesabına balans əlavə et.</li>
          <li>Açarı kopyalayıb yuxarıdakı sahəyə yapışdır.</li>
        </ol>
      </section>

      <section className="settings-card">
        <h2>Model</h2>
        <div className="option-list">
          {MODELS.map((m) => (
            <label key={m.id} className={`option${settings.model === m.id ? ' on' : ''}`}>
              <input type="radio" name="model" checked={settings.model === m.id} onChange={() => update({ model: m.id })} />
              <span>
                <strong>{m.label}</strong>
                <em>{m.note}</em>
              </span>
            </label>
          ))}
        </div>

        <h2 className="settings-sub">Düşünmə səviyyəsi (effort)</h2>
        <div className="option-list two">
          {EFFORTS.map((ef) => (
            <label key={ef.id} className={`option${settings.effort === ef.id ? ' on' : ''}`}>
              <input type="radio" name="effort" checked={settings.effort === ef.id} onChange={() => update({ effort: ef.id })} />
              <span>
                <strong>{ef.label}</strong>
                <em>{ef.note}</em>
              </span>
            </label>
          ))}
        </div>
      </section>

      <section className="settings-card note">
        <h2>Təhlükəsizlik</h2>
        <ul>
          <li>Açar yalnız bu brauzerdə saxlanır və birbaşa Anthropic-ə (api.anthropic.com) göndərilir. Lexa-nın serveri yoxdur.</li>
          <li>Ödəniş sənin Anthropic hesabından çıxılır. Haiku ilə bir mesaj sentin kiçik bir hissəsinə başa gəlir.</li>
          <li>Ortaq və ya başqasının kompüterində açarı saxlama, işin bitəndə "Sil" düyməsini bas.</li>
        </ul>
      </section>
    </div>
  );
}
