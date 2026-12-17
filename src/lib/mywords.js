// "Sözlərim": istifadəçinin öz lüğəti (tərcümə edib saxladığı sözlər və ayırıcılar).
// Bütün məlumat yalnız brauzerdə (localStorage) saxlanır.
//
// Element formatı (köhnə Flask versiyasının dictionary.json faylı ilə eynidir, idxal üçün):
//   { type: 'word', word, translation, favorite? }
//   { type: 'separator', tag: { type: 'date' | 'user', value }, style, color }
const KEY = 'lexa-mywords';

export const SEP_STYLES = ['simple', 'bold', 'dashed'];
export const SEP_COLORS = ['accent', 'muted', 'green', 'danger'];

const str = (v) => (typeof v === 'string' ? v.trim() : '');

// Kənardan gələn (localStorage, idxal faylı) məlumatı yoxlayır və təmiz siyahıya çevirir.
export function normalize(raw) {
  // Köhnə format: { söz: tərcümə }
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    raw = Object.entries(raw).map(([word, translation]) => ({ type: 'word', word, translation }));
  }
  if (!Array.isArray(raw)) return [];

  const out = [];
  for (const item of raw) {
    if (item?.type === 'word') {
      const word = str(item.word).toLowerCase();
      const translation = str(item.translation);
      if (word && translation) out.push({ type: 'word', word, translation, ...(item.favorite ? { favorite: true } : {}) });
    } else if (item?.type === 'separator') {
      const tagType = item.tag?.type === 'user' ? 'user' : 'date';
      const value = str(item.tag?.value);
      if (!value) continue;
      out.push({
        type: 'separator',
        tag: { type: tagType, value },
        style: SEP_STYLES.includes(item.style) ? item.style : 'simple',
        color: SEP_COLORS.includes(item.color) ? item.color : 'accent',
      });
    }
  }
  return out;
}

export function loadMyWords() {
  try {
    return normalize(JSON.parse(localStorage.getItem(KEY)));
  } catch {
    return [];
  }
}

export function saveMyWords(list) {
  localStorage.setItem(KEY, JSON.stringify(list));
}

export const wordsOnly = (list) => list.filter((i) => i.type === 'word');

export function findWord(list, text) {
  const q = str(text).toLowerCase();
  return list.find((i) => i.type === 'word' && i.word === q) || null;
}

// Söz artıq varsa tərcüməsi yenilənir, yoxdursa sona əlavə olunur.
export function addWord(list, word, translation) {
  const w = str(word).toLowerCase();
  const t = str(translation);
  if (!w || !t) return { list, updated: false };
  const i = list.findIndex((x) => x.type === 'word' && x.word === w);
  if (i >= 0) {
    const next = [...list];
    next[i] = { ...next[i], translation: t };
    return { list: next, updated: true };
  }
  return { list: [...list, { type: 'word', word: w, translation: t }], updated: false };
}

export function removeWord(list, word) {
  return list.filter((x) => !(x.type === 'word' && x.word === word));
}

export function toggleFavorite(list, word) {
  return list.map((x) => (x.type === 'word' && x.word === word ? { ...x, favorite: !x.favorite } : x));
}

export function addSeparator(list, { tagType, value, style, color }) {
  const [sep] = normalize([{ type: 'separator', tag: { type: tagType, value }, style, color }]);
  return sep ? [...list, sep] : list;
}

export function removeAt(list, index) {
  return list.filter((_, i) => i !== index);
}

// Yalnız ayırıcılar sürüklənir. `to` elementin yerləşəcəyi mövqedir (köhnə siyahıya görə).
export function moveItem(list, from, to) {
  if (list[from]?.type !== 'separator') return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  const at = Math.max(0, Math.min(to <= from ? to : to - 1, next.length));
  next.splice(at, 0, item);
  return next;
}

// İdxal: "merge" mövcud sözləri saxlayır və yalnız yeniləri əlavə edir; "overwrite" hamısını əvəz edir.
export function mergeImport(list, incoming, mode) {
  if (mode === 'overwrite') return incoming;
  const known = new Set(wordsOnly(list).map((w) => w.word));
  const next = [...list];
  for (const item of incoming) {
    if (item.type === 'separator') next.push(item);
    else if (!known.has(item.word)) {
      known.add(item.word);
      next.push(item);
    }
  }
  return next;
}

// İxrac faylı. Köhnə tətbiqin ixrac formatı ilə uyğundur (version 2).
export function exportBackup(list) {
  return { version: 2, exportedAt: new Date().toISOString(), dictionary: list };
}

// İdxal faylını oxuyur: { dictionary: [...] }, { dictionary: {...} }, köhnə dictionary.json ([...]) və ya { söz: tərcümə }.
export function parseBackup(text) {
  const data = JSON.parse(text);
  const raw = data && typeof data === 'object' && 'dictionary' in data ? data.dictionary : data;
  return normalize(raw);
}
