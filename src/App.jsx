import { useEffect, useState } from 'react';
import Sidebar from './components/Sidebar.jsx';
import Path from './components/Path.jsx';
import Lesson from './components/Lesson.jsx';
import Dictionary from './components/Dictionary.jsx';
import StudyFriend from './components/StudyFriend.jsx';
import Settings from './components/Settings.jsx';
import About from './components/About.jsx';
import { lessons } from './lib/lessons.js';
import { loadProgress, saveProgress, loadMarks, saveMarks } from './lib/progress.js';

// Səhifə URL-in hash hissəsində saxlanır ki, yeniləyəndə itməsin (#/lugat).
const ROUTES = { learn: '#/', dictionary: '#/lugat', friend: '#/study-friend', settings: '#/tenzimlemeler', about: '#/haqqinda' };
const viewFromHash = () =>
  Object.keys(ROUTES).find((v) => ROUTES[v] === location.hash && v !== 'learn') || 'learn';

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
    location.hash = ROUTES[next];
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
        {view === 'learn' && (
          <Path completed={completed} justDone={justDone} marks={marks} onOpen={setOpenIndex} />
        )}
        {view === 'dictionary' && <Dictionary marks={marks} onMark={setMark} completed={completed} />}
        {view === 'friend' && <StudyFriend completed={completed} onNavigate={navigate} />}
        {view === 'settings' && <Settings />}
        {view === 'about' && <About />}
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
