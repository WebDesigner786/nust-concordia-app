import React, { useEffect, useId, useRef } from 'react';
import { btnDanger, btnPrimary, btnSecondary } from './styles';

interface ConfirmProps {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const Confirm: React.FC<ConfirmProps> = ({
  open, title, body, confirmLabel, cancelLabel = 'Cancel', danger = true, onConfirm, onCancel,
}) => {
  const id = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const trigger = document.activeElement as HTMLElement | null;
    cancelRef.current?.focus();
    return () => trigger?.focus?.();
  }, [open]);
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      onKeyDown={e => {
        if (e.key === 'Escape') { e.stopPropagation(); onCancel(); }
        if (e.key === 'Tab') {
          const btns = e.currentTarget.querySelectorAll('button');
          const first = btns[0], last = btns[btns.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); (last as HTMLElement).focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); (first as HTMLElement).focus(); }
        }
      }}
    >
      <div className="absolute inset-0 bg-ink/60 animate-fade-in" onClick={onCancel} aria-hidden="true" />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={id}
        className="relative w-full max-w-sm rounded-3xl bg-surface p-6 text-ink shadow-sheet animate-fade-in"
      >
        <h2 id={id} className="text-lg font-bold">{title}</h2>
        <p className="mt-2 text-sm text-ink-2">{body}</p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button ref={cancelRef} type="button" className={btnSecondary} onClick={onCancel}>{cancelLabel}</button>
          <button type="button" className={danger ? btnDanger : btnPrimary} onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
};
