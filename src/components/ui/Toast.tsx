import React, { createContext, useCallback, useContext, useRef, useState } from 'react';

type Kind = 'info' | 'error';
interface ToastMsg { id: number; text: string; kind: Kind }
const Ctx = createContext<(text: string, kind?: Kind) => void>(() => {});

export const useToast = () => useContext(Ctx);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [msgs, setMsgs] = useState<ToastMsg[]>([]);
  const n = useRef(0);
  const push = useCallback((text: string, kind: Kind = 'info') => {
    const id = ++n.current;
    setMsgs(m => [...m.slice(-2), { id, text, kind }]);
    window.setTimeout(() => setMsgs(m => m.filter(x => x.id !== id)), 3000);
  }, []);
  return (
    <Ctx.Provider value={push}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-24 md:bottom-6 z-[70] flex flex-col items-center gap-2 px-4"
      >
        {msgs.map(m => (
          <div
            key={m.id}
            role={m.kind === 'error' ? 'alert' : undefined}
            className={`animate-fade-in rounded-xl px-4 py-3 text-sm font-semibold shadow-raised max-w-sm text-center ${
              m.kind === 'error' ? 'bg-bad text-white' : 'bg-ink text-canvas'
            }`}
          >
            {m.text}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
};
