import { useEffect, useState } from 'react';
import Sidebar from './components/Sidebar.jsx';
import Path from './components/Path.jsx';
import Lesson from './components/Lesson.jsx';
import Dictionary from './components/Dictionary.jsx';
import { lessons } from './lib/lessons.js';
import { loadProgress, saveProgress, loadMarks, saveMarks } from './lib/progress.js';

// Səhifə URL-in hash hissəsində saxlanır ki, yeniləyəndə itməsin (#/lugat).
const viewFromHash = () => (location.hash === '#/lugat' ? 'dictionary' : 'learn');

export default function App() {
  const [view, setView] = useState(viewFromHash);
  const [completed, setCompleted] = useState(loadProgress);
  const [marks, setMarks] = useState(loadMarks);
  const [openIndex, setOpenIndex] = useState(null);
  const [justDone, setJustDone] = useState(null);

  useEffect(() => {
    const onHash = () => setView(viewFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  function navigate(next) {
    location.hash = next === 'dictionary' ? '#/lugat' : '#/';
    setView(next);
  }

  function finishLesson(index) {
    // Yalnız növbəti dərs bitəndə irəliləyiş artır; köhnə dərsi təkrarlamaq heç nəyi dəyişmir.
    if (index === completed) {
      const next = completed + 1;
      setCompleted(next);
      saveProgress(next);
      setJustDone(index);
    }
    setOpenIndex(null);
  }

  function setMark(word, mark) {
    setMarks((prev) => {
      const next = { ...prev };
      if (mark) next[word] = mark;
      else delete next[word];
      saveMarks(next);
      return next;
    });
  }

  return (
    <div className="app">
      <Sidebar view={view} onNavigate={navigate} completed={completed} />
      <main className="main">
        {view === 'learn' ? (
          <Path completed={completed} justDone={justDone} marks={marks} onOpen={setOpenIndex} />
        ) : (
          <Dictionary marks={marks} onMark={setMark} completed={completed} />
        )}
      </main>
      {openIndex !== null && (
        <Lesson
          lesson={lessons[openIndex]}
          isReview={openIndex < completed}
          marks={marks}
          onMark={setMark}
          onClose={() => setOpenIndex(null)}
          onFinish={() => finishLesson(openIndex)}
        />
      )}
    </div>
  );
}
