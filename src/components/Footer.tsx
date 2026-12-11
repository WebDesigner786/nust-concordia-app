import React, { useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { focusRing } from './ui/styles';

interface Props {
  onOpenStaffSignIn: () => void;
  onOpenDemoStaff: () => void;
}

export const Footer: React.FC<Props> = ({ onOpenStaffSignIn, onOpenDemoStaff }) => {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  const toggle = () => {
    const next = !dark;
    document.documentElement.classList.toggle('dark', next);
    try { localStorage.setItem('theme', next ? 'dark' : 'light'); } catch { /* ignore */ }
    setDark(next);
  };
  const row = `inline-flex items-center gap-2 min-h-11 px-2 text-sm text-ink-2 hover:text-ink rounded-lg ${focusRing}`;
  return (
    <footer className="border-t border-line bg-surface py-10">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 flex flex-col items-center gap-6 text-center md:flex-row md:items-start md:justify-between md:text-left">
        <div className="space-y-1">
          <p className="text-base font-bold">NUST Concordia</p>
          <p className="text-sm text-ink-2 max-w-md">
            Order ahead at C1, C2 and C3. Student-built demo, not an official NUST service.
          </p>
          <p className="text-sm text-ink-2">
            Built by{' '}
            <a href="https://m-abdullah.me/projects/nust-concordia" target="_blank" rel="noopener" className={`font-semibold underline underline-offset-2 ${focusRing} rounded-sm`}>
              Muhammad Abdullah
            </a>
          </p>
          <p className="text-xs text-ink-3 pt-2">© 2026 Muhammad Abdullah</p>
        </div>
        <nav aria-label="More" className="flex flex-col items-center md:items-end">
          <button type="button" onClick={onOpenStaffSignIn} className={row}>Cafe staff sign-in</button>
          <button type="button" onClick={onOpenDemoStaff} className={row}>Preview the staff screen (demo)</button>
          <button type="button" onClick={toggle} className={row} aria-pressed={dark}>
            {dark ? <Sun className="size-4" aria-hidden="true" /> : <Moon className="size-4" aria-hidden="true" />}
            {dark ? 'Light mode' : 'Dark mode'}
          </button>
        </nav>
      </div>
    </footer>
  );
};
