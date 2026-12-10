import words from '../data/words.json';

export const WORDS_PER_LESSON = 15;
export const LESSONS_PER_UNIT = 30;
export const ALL_WORDS = words;
export const TOTAL_WORDS = words.length;

// Siyahını 15-lik dərslərə bölür: [{ index, start, words: [{en, az, level}] }]
export const lessons = [];
for (let i = 0; i < words.length; i += WORDS_PER_LESSON) {
  lessons.push({ index: lessons.length, start: i, words: words.slice(i, i + WORDS_PER_LESSON) });
}

// Dərsləri fəsillərə qruplaşdırır (hər fəsil 30 dərs).
export const units = [];
for (let i = 0; i < lessons.length; i += LESSONS_PER_UNIT) {
  const list = lessons.slice(i, i + LESSONS_PER_UNIT);
  const last = list[list.length - 1];
  units.push({
    number: units.length + 1,
    lessons: list,
    from: list[0].start + 1,
    to: last.start + last.words.length,
  });
}
