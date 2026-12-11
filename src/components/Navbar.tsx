import React, { useEffect, useRef, useState } from 'react';
import { Receipt, ShoppingBag, UtensilsCrossed } from 'lucide-react';
import { UserProfile } from '../types';
import { btnGhost, focusRing } from './ui/styles';
import { formatRs } from './ui/labels';

interface NavbarProps {
  isStaffView: boolean;
  demoStaff: boolean;
  currentUser: UserProfile | null;
  authReady: boolean;
  onOpenAuth: (mode?: 'login' | 'signup' | 'admin') => void;
  onSignOut: () => void;
  cartCount: number;
  cartTotal: number;
  onOpenCart: () => void;
  activeOrdersCount: number;
  onOpenOrders: () => void;
  onHome: () => void;
  onOpenStaff: () => void;
}

const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]?.toUpperCase()).join('') || 'U';

export const Navbar: React.FC<NavbarProps> = ({
  isStaffView, demoStaff, currentUser, authReady, onOpenAuth, onSignOut, cartCount, cartTotal,
  onOpenCart, activeOrdersCount, onOpenOrders, onHome, onOpenStaff,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenuOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const showStaffPill = isStaffView;
  const isAdmin = currentUser?.role === 'admin';

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/90 backdrop-blur">
      <div className="mx-auto flex h-14 md:h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <button type="button" onClick={onHome} className={`flex items-center gap-3 rounded-xl min-h-11 text-left ${focusRing}`} aria-label="NUST Concordia, back to the menu">
          <span className="grid size-9 place-items-center rounded-xl bg-brand text-on-brand">
            <UtensilsCrossed className="size-5" aria-hidden="true" />
          </span>
          <span>
            <span className="block whitespace-nowrap text-[17px] font-bold leading-5">NUST Concordia</span>
            <span className="hidden md:block text-[13px] leading-4 text-ink-2">Order ahead at C1, C2 &amp; C3</span>
          </span>
        </button>

        <div className="flex items-center gap-1 sm:gap-2">
          {showStaffPill && (
            <span className="rounded-full bg-warn-soft px-3 py-1 text-sm font-bold text-warn">
              {demoStaff ? 'Staff (demo)' : 'Staff'}
            </span>
          )}
          {isStaffView && (
            <button type="button" onClick={onHome} className={`${btnGhost} hidden sm:inline-flex`}>Student menu</button>
          )}

          {!isStaffView && (
            <>
              <button
                type="button"
                onClick={onOpenOrders}
                aria-label="My orders"
                className={`relative inline-flex items-center gap-2 min-h-11 min-w-11 justify-center rounded-xl px-2 sm:px-3 text-sm font-semibold text-ink-2 hover:bg-surface-2 hover:text-ink ${focusRing}`}
              >
                <Receipt className="size-5" aria-hidden="true" />
                <span className="hidden sm:inline">My orders</span>
                {activeOrdersCount > 0 && (
                  <span className="grid min-w-5 h-5 place-items-center rounded-full bg-brand px-1 text-xs font-bold text-on-brand">
                    {activeOrdersCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={onOpenCart}
                aria-label={cartCount > 0 ? `Cart, ${cartCount} items, ${formatRs(cartTotal)}` : 'Cart'}
                className={`hidden md:inline-flex items-center gap-2 h-11 rounded-xl border border-line bg-surface px-4 text-sm font-semibold hover:bg-surface-2 ${focusRing}`}
              >
                <ShoppingBag className="size-5" aria-hidden="true" />
                Cart{cartCount > 0 && <span className="tabular-nums"> · {cartCount} · {formatRs(cartTotal)}</span>}
              </button>
            </>
          )}

          {!currentUser && authReady && (
            <button type="button" onClick={() => onOpenAuth('login')} className={`${btnGhost} whitespace-nowrap font-semibold text-ink`}>Sign in</button>
          )}
          {currentUser && (
            <div className="relative" ref={wrapRef}>
              <button
                type="button"
                onClick={() => setMenuOpen(o => !o)}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                aria-label={`Account menu for ${currentUser.name}`}
                className={`grid size-11 place-items-center ${focusRing} rounded-full`}
              >
                <span className="grid size-10 place-items-center rounded-full bg-brand-soft text-sm font-bold text-brand-ink">
                  {initials(currentUser.name)}
                </span>
              </button>
              {menuOpen && (
                <div role="menu" className="absolute right-0 mt-2 w-64 rounded-2xl border border-line bg-surface p-2 shadow-raised animate-fade-in">
                  <div className="px-3 py-2">
                    <p className="truncate text-sm font-bold">{currentUser.name}</p>
                    <p className="truncate text-xs text-ink-3">{currentUser.email}</p>
                  </div>
                  {!isStaffView && (
                    <button role="menuitem" type="button" className={`${btnGhost} w-full justify-start`} onClick={() => { setMenuOpen(false); onOpenOrders(); }}>
                      My orders
                    </button>
                  )}
                  {isAdmin && !isStaffView && (
                    <button role="menuitem" type="button" className={`${btnGhost} w-full justify-start`} onClick={() => { setMenuOpen(false); onOpenStaff(); }}>
                      Staff screen
                    </button>
                  )}
                  <button role="menuitem" type="button" className={`${btnGhost} w-full justify-start text-bad`} onClick={() => { setMenuOpen(false); onSignOut(); }}>
                    Sign out
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
