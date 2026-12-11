import React from 'react';
import { focusRing } from './ui/styles';

interface Props {
  demoStaff: boolean;
  onOpenDemoStaff: () => void;
  onBackToStudent: () => void;
}

export const DemoStrip: React.FC<Props> = ({ demoStaff, onOpenDemoStaff, onBackToStudent }) => {
  const link = `underline underline-offset-2 font-semibold ${focusRing} rounded-sm`;
  return (
    <div className="bg-ink text-canvas text-[13px] leading-5 px-4 py-2 text-center">
      {demoStaff ? (
        <>
          You're viewing the staff screen (demo). Nothing here is saved. ·{' '}
          <button type="button" onClick={onBackToStudent} className={link}>Back to the student menu →</button>
        </>
      ) : (
        <>
          Demo project by{' '}
          <a href="https://m-abdullah.me/projects/nust-concordia" target="_blank" rel="noopener" className={link}>
            Muhammad Abdullah
          </a>
          . Not run by NUST; payment numbers are samples, don't send money. ·{' '}
          <button type="button" onClick={onOpenDemoStaff} className={link}>See the staff screen →</button>
        </>
      )}
    </div>
  );
};
