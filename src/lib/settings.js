// İstifadəçi tənzimləmələri (API açarı, model). Yalnız bu brauzerdə saxlanır.
const KEY = 'lexa-settings';

export const MODELS = [
  { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5', note: 'Sürətli və ən ucuz (tövsiyə olunur)' },
  { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5', note: 'Daha dəqiq düzəlişlər, bir qədər bahalı' },
  { id: 'claude-opus-5-5', label: 'Claude Opus 5.5', note: 'Ən güclü, ən bahalı' },
];

export const EFFORTS = [
  { id: 'low', label: 'Aşağı', note: 'Ən sürətli, ən az token' },
  { id: 'medium', label: 'Orta', note: 'Daha diqqətli izahlar' },
];

const DEFAULTS = { apiKey: '', model: MODELS[0].id, effort: 'low' };

export function loadSettings() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY)) };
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
