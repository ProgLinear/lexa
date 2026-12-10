// Bütün məlumat yalnız brauzerdə (localStorage) saxlanır.
const PROGRESS_KEY = 'lexa-progress';
const MARKS_KEY = 'lexa-marks';

// Neçə dərs tamamlanıb
export function loadProgress() {
  try {
    const data = JSON.parse(localStorage.getItem(PROGRESS_KEY));
    return Number.isInteger(data?.completed) ? data.completed : 0;
  } catch {
    return 0;
  }
}

export function saveProgress(completed) {
  localStorage.setItem(PROGRESS_KEY, JSON.stringify({ completed }));
}

// Lüğətdəki söz işarələri: { [söz]: 'read' | 'learn' }
export function loadMarks() {
  try {
    const data = JSON.parse(localStorage.getItem(MARKS_KEY));
    return data && typeof data === 'object' ? data : {};
  } catch {
    return {};
  }
}

export function saveMarks(marks) {
  localStorage.setItem(MARKS_KEY, JSON.stringify(marks));
}
