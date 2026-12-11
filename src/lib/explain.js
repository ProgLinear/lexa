// Söz izahları: əvvəlcədən hazırlanmış statik fayllardan (src/data/explain/*.txt) gəlir.
// Fayllar yalnız lazım olanda yüklənir.
import { ALL_WORDS } from './lessons.js';

const files = import.meta.glob('../data/explain/*.txt', { query: '?raw', import: 'default' });

// Sətir formatı: söz | məna :: qeyd ;; ... | English => Azərbaycanca ;; ... | məsləhət
export function parseExplainFile(text) {
  const out = {};
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const [word, meanings = '', examples = '', tip = ''] = line.split('|').map((s) => s.trim());
    out[word] = {
      meanings: meanings
        .split(';;')
        .map((m) => m.split('::').map((s) => s.trim()))
        .filter(([az]) => az)
        .map(([az, note = '']) => ({ az, note })),
      examples: examples
        .split(';;')
        .map((e) => e.split('=>').map((s) => s.trim()))
        .filter(([en]) => en)
        .map(([en, az = '']) => ({ en, az })),
      tip,
    };
  }
  return out;
}

// Hansı fayl hansı sözdən başlayır: "0001.txt" → 1-ci söz.
const chunks = Object.keys(files)
  .map((path) => ({ path, start: parseInt(path.match(/(\d+)\.txt$/)[1], 10) }))
  .sort((a, b) => a.start - b.start);

const CHUNK_SIZE = 150;
const coveredUntil = chunks.length ? chunks[chunks.length - 1].start + CHUNK_SIZE - 1 : 0;

// Düymə yalnız izahı olan sözlərdə görünür.
export function hasExplanation(word) {
  const n = ALL_WORDS.findIndex((w) => w.en === word) + 1;
  return n > 0 && n <= coveredUntil;
}

const loaded = new Map(); // path → Promise<{word: data}>

async function fromStatic(word) {
  const n = ALL_WORDS.findIndex((w) => w.en === word) + 1;
  const chunk = [...chunks].reverse().find((c) => c.start <= n);
  if (!n || !chunk) return null;
  if (!loaded.has(chunk.path)) loaded.set(chunk.path, files[chunk.path]().then(parseExplainFile));
  const map = await loaded.get(chunk.path);
  return map[word] || null;
}

export async function explainWord(word) {
  const data = await fromStatic(word);
  if (data) return data;
  throw new Error('Bu söz üçün izah hələ hazırlanmayıb.');
}
