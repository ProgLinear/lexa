import { useCallback, useEffect, useRef, useState } from 'react';

// Qısa bildiriş: const [toast, showToast] = useToast(); ... <Toast toast={toast} />
export function useToast() {
  const [toast, setToast] = useState(null); // { text, error, visible }
  const timer = useRef(null);

  const show = useCallback((text, error = false) => {
    clearTimeout(timer.current);
    setToast({ text, error, visible: true });
    // Gizlənərkən mətn qalır ki, sönmə animasiyası boş qutu göstərməsin.
    timer.current = setTimeout(() => setToast((t) => t && { ...t, visible: false }), 2600);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);
  return [toast, show];
}

export default function Toast({ toast }) {
  return (
    <div className={`toast${toast?.visible ? ' show' : ''}${toast?.error ? ' error' : ''}`} role="status" aria-live="polite">
      {toast?.text}
    </div>
  );
}
