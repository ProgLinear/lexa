// İstifadəçi tənzimləmələri: API açarı və model/effort. Yalnız bu brauzerdə saxlanır.
const KEY = 'lexa-settings';

// Açarın prefiksinə görə provayder avtomatik tanınır.
export const PROVIDERS = {
  anthropic: { name: 'Anthropic (Claude)', hint: 'sk-ant-…', url: 'https://platform.claude.com/settings/keys' },
  openai: { name: 'OpenAI (ChatGPT)', hint: 'sk-… / sk-proj-…', url: 'https://platform.openai.com/api-keys' },
  gemini: { name: 'Google Gemini', hint: 'AIza…', url: 'https://aistudio.google.com/apikey' },
  openrouter: { name: 'OpenRouter', hint: 'sk-or-…', url: 'https://openrouter.ai/keys' },
};

export function detectProvider(key) {
  const k = (key || '').trim();
  if (k.startsWith('sk-ant-')) return 'anthropic';
  if (k.startsWith('sk-or-')) return 'openrouter';
  if (k.startsWith('AIza')) return 'gemini';
  if (k.startsWith('sk-')) return 'openai';
  return null;
}

export const EFFORTS = [
  { id: 'low', label: 'Aşağı' },
  { id: 'medium', label: 'Orta' },
  { id: 'high', label: 'Yüksək' },
];

const DEFAULTS = { apiKey: '', manual: false, choices: {} }; // choices: { [provider]: { model, effort } }

export function loadSettings() {
  try {
    const s = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY)) };
    return { apiKey: s.apiKey || '', manual: Boolean(s.manual), choices: s.choices || {} };
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    /* brauzer yaddaşı əlçatan deyil */
  }
}
