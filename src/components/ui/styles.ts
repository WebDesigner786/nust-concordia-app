const focus =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface';

const base = `inline-flex items-center justify-center gap-2 rounded-xl font-semibold text-[15px] transition active:scale-[.98] ${focus}`;

export const focusRing = focus;
export const btnPrimary = `${base} h-12 px-5 bg-brand text-on-brand hover:bg-brand-hover disabled:bg-surface-2 disabled:text-ink-3 disabled:cursor-not-allowed disabled:active:scale-100`;
export const btnSecondary = `${base} h-12 px-5 bg-surface border border-line text-ink hover:bg-surface-2 disabled:text-ink-3 disabled:cursor-not-allowed`;
export const btnGhost = `${base} min-h-11 px-3 text-ink-2 hover:text-ink hover:bg-surface-2`;
export const btnDanger = `${base} h-12 px-5 bg-surface border border-bad text-bad hover:bg-bad-soft`;
export const btnOk = `${base} h-13 px-5 bg-ok text-white hover:opacity-90`;
export const btnInk = `${base} h-13 px-5 bg-ink text-canvas hover:opacity-90`;
export const inputCls = `w-full h-12 rounded-xl bg-surface border border-line px-4 text-base text-ink placeholder:text-ink-3 ${focus}`;
export const labelCls = 'block text-sm font-semibold text-ink mb-1.5';
export const iconBtn = `inline-flex items-center justify-center size-11 rounded-xl text-ink-2 hover:bg-surface-2 hover:text-ink ${focus}`;
