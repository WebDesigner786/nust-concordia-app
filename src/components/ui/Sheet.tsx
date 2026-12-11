import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import { iconBtn } from './styles';

let lockCount = 0;
const lockScroll = () => {
  if (lockCount++ === 0) document.body.style.overflow = 'hidden';
};
const unlockScroll = () => {
  if (--lockCount <= 0) {
    lockCount = 0;
    document.body.style.overflow = '';
  }
};

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  kicker?: string;
  /** 'sheet' = bottom sheet on phones and centred dialog on desktop. 'drawer' = right drawer on desktop. */
  variant?: 'sheet' | 'drawer';
  /** Maximum width of the desktop dialog. */
  widthClass?: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export const Sheet: React.FC<SheetProps> = ({
  open, onClose, title, kicker, variant = 'sheet', widthClass = 'md:max-w-lg', footer, children,
}) => {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const trigger = document.activeElement as HTMLElement | null;
    lockScroll();
    titleRef.current?.focus();
    return () => {
      unlockScroll();
      trigger?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      closeRef.current();
      return;
    }
    if (e.key !== 'Tab' || !panelRef.current) return;
    const els = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
      el => el.offsetParent !== null,
    );
    if (els.length === 0) { e.preventDefault(); return; }
    const first = els[0];
    const last = els[els.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === titleRef.current)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
  };

  const isDrawer = variant === 'drawer';
  return (
    <div
      className={`fixed inset-0 z-50 flex items-end justify-center ${isDrawer ? 'md:items-stretch md:justify-end' : 'md:items-center md:p-4'}`}
      onKeyDown={onKeyDown}
    >
      <div className="absolute inset-0 bg-ink/50 animate-fade-in" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`relative flex w-full flex-col bg-surface text-ink shadow-sheet max-h-[92dvh] rounded-t-3xl animate-sheet-up ${
          isDrawer
            ? 'md:max-h-none md:h-full md:w-[420px] md:rounded-none md:rounded-l-3xl md:animate-drawer-in'
            : `md:rounded-3xl md:animate-fade-in ${widthClass}`
        }`}
      >
        <div className="mx-auto mt-2 h-1 w-9 shrink-0 rounded-full bg-line md:hidden" aria-hidden="true" />
        <div className="flex items-start justify-between gap-3 px-5 pt-3 pb-2 shrink-0">
          <div className="min-w-0">
            {kicker && <p className="text-xs font-semibold text-ink-3">{kicker}</p>}
            <h2 id={titleId} ref={titleRef} tabIndex={-1} className="text-xl font-bold leading-7 outline-none">
              {title}
            </h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className={`${iconBtn} -mr-2 -mt-1 shrink-0`}>
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-5">{children}</div>
        {footer && (
          <div className="shrink-0 border-t border-line p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</div>
        )}
      </div>
    </div>
  );
};
