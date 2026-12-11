import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check, ChevronRight, Clock, MapPin, Search, SearchX, Smartphone, Ticket, UtensilsCrossed, X,
} from 'lucide-react';
import { Category, CartItem, ConcordiaId, MenuItem, Order, UserProfile } from '../types';
import { CONCORDIA_ACCOUNTS } from '../data/defaultMenu';
import { MenuCard } from './MenuCard';
import { CartSheet } from './CartSheet';
import { CheckoutSheet } from './CheckoutSheet';
import { Confirm } from './ui/Confirm';
import { useToast } from './ui/Toast';
import { CAFE_SHORT, CATEGORY_LABEL, formatRs } from './ui/labels';
import { btnSecondary, focusRing } from './ui/styles';

interface StudentPortalProps {
  concordia: ConcordiaId;
  setConcordia: (c: ConcordiaId) => void;
  menuItems: MenuItem[];
  currentUser: UserProfile | null;
  onOpenAuth: (mode?: 'login' | 'signup' | 'admin') => void;
  cart: CartItem[];
  setCart: React.Dispatch<React.SetStateAction<CartItem[]>>;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  onOrderPlaced: (order: Order) => void;
  onEmailVerified: () => void;
}

const CATEGORIES: Category[] = ['All', 'Fast Food', 'Desi Meals', 'Beverages', 'Snacks'];
const CAFES: ConcordiaId[] = ['C1', 'C2', 'C3'];

export const StudentPortal: React.FC<StudentPortalProps> = ({
  concordia, setConcordia, menuItems, currentUser, onOpenAuth, cart, setCart, isCartOpen, setIsCartOpen,
  onOrderPlaced, onEmailVerified,
}) => {
  const toast = useToast();
  const [selectedCategory, setSelectedCategory] = useState<Category>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [pendingCafe, setPendingCafe] = useState<ConcordiaId | null>(null);
  const radioRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const cafeItems = useMemo(() => menuItems.filter(i => i.concordia === concordia), [menuItems, concordia]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = cafeItems.filter(item => {
      const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
      const matchesSearch = !q || item.name.toLowerCase().includes(q) || item.description.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
    // Sold-out dishes go last; the sort is stable.
    return [...list].sort((a, b) => Number(!a.isAvailable) - Number(!b.isAvailable));
  }, [cafeItems, selectedCategory, searchQuery]);

  const cartTotal = cart.reduce((s, c) => s + c.item.price * c.quantity, 0);
  const cartCount = cart.reduce((s, c) => s + c.quantity, 0);
  const qtyOf = (id: string) => cart.find(c => c.item.id === id)?.quantity ?? 0;

  // Count bubble pops when the count changes (not on first render).
  const [pop, setPop] = useState(false);
  const prevCount = useRef(cartCount);
  useEffect(() => {
    if (prevCount.current !== cartCount) {
      setPop(true);
      const t = window.setTimeout(() => setPop(false), 260);
      prevCount.current = cartCount;
      return () => window.clearTimeout(t);
    }
  }, [cartCount]);

  const addToCart = (item: MenuItem) => {
    if (!item.isAvailable) return;
    const first = qtyOf(item.id) === 0;
    setCart(prev => {
      const existing = prev.find(i => i.item.id === item.id);
      if (existing) return prev.map(i => (i.item.id === item.id ? { ...i, quantity: i.quantity + 1 } : i));
      return [...prev, { item, quantity: 1 }];
    });
    if (first) toast(`Added ${item.name}`);
  };

  const updateCartQuantity = (itemId: string, delta: number) => {
    setCart(prev =>
      prev
        .map(i => (i.item.id === itemId ? { ...i, quantity: i.quantity + delta } : i))
        .filter(i => i.quantity > 0),
    );
  };

  const chooseCafe = (c: ConcordiaId) => {
    if (c === concordia) return;
    if (cart.length > 0) { setPendingCafe(c); return; }
    setConcordia(c);
  };

  const onPickerKey = (e: React.KeyboardEvent) => {
    const i = CAFES.indexOf(concordia);
    let next = -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (i + 1) % CAFES.length;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (i + CAFES.length - 1) % CAFES.length;
    if (next >= 0) {
      e.preventDefault();
      chooseCafe(CAFES[next]);
      radioRefs.current[CAFES[next]]?.focus();
    }
  };

  const handleContinue = () => { setIsCartOpen(false); setIsCheckoutOpen(true); };

  const info = CONCORDIA_ACCOUNTS[concordia];
  const preps = cafeItems.map(i => i.prepTimeMinutes).filter((n): n is number => typeof n === 'number');
  const prepRange = preps.length ? `${Math.min(...preps)}–${Math.max(...preps)}` : null;
  const cartCafe = CONCORDIA_ACCOUNTS[concordia].short;

  return (
    <div className="space-y-6">
      {/* Hero */}
      <section
        aria-labelledby="hero-title"
        className="grid gap-6 rounded-3xl bg-surface p-5 shadow-card md:p-8 lg:grid-cols-[3fr_2fr] lg:gap-10 bg-[radial-gradient(circle_at_top_right,var(--color-brand-soft),transparent_55%)]"
      >
        <div>
          <p className="text-xs font-semibold text-brand-ink">NUST H-12 · C1 · C2 · C3</p>
          <h1 id="hero-title" className="mt-1 text-[28px] font-extrabold leading-[34px] lg:text-[40px] lg:leading-[48px]">
            Order ahead. Skip the queue.
          </h1>
          <p className="mt-2 max-w-xl text-base text-ink-2">
            Pick your cafe, pay with EasyPaisa or JazzCash, and collect your food when your token is ready.
          </p>
          <ul className="mt-5 grid grid-cols-3 gap-2 text-center sm:max-w-lg">
            {[
              { icon: UtensilsCrossed, label: 'Choose food' },
              { icon: Smartphone, label: 'Pay by wallet' },
              { icon: Ticket, label: 'Collect with your token' },
            ].map(({ icon: Icon, label }) => (
              <li key={label} className="flex flex-col items-center gap-1.5 text-sm font-semibold text-ink-2">
                <Icon className="size-5 text-brand" aria-hidden="true" />
                {label}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 id="cafe-title" className="text-base font-semibold">Choose your cafe</h2>
          <div role="radiogroup" aria-labelledby="cafe-title" onKeyDown={onPickerKey} className="mt-2 grid grid-cols-3 gap-2">
            {CAFES.map(c => {
              const sel = c === concordia;
              return (
                <button
                  key={c}
                  ref={el => { radioRefs.current[c] = el; }}
                  type="button"
                  role="radio"
                  aria-checked={sel}
                  tabIndex={sel ? 0 : -1}
                  onClick={() => chooseCafe(c)}
                  className={`relative min-h-[72px] min-w-24 rounded-2xl p-3 text-left transition active:scale-[.98] ${focusRing} ${
                    sel ? 'border-2 border-brand bg-brand-soft' : 'border border-line bg-surface hover:bg-surface-2'
                  }`}
                >
                  {sel && <Check className="absolute right-2 top-2 size-4 text-brand-ink" aria-hidden="true" />}
                  <span className="block text-base font-bold">{c}</span>
                  <span className="block text-[13px] text-ink-2">{CAFE_SHORT[c]}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-3 flex items-start gap-2 text-sm text-ink-2">
            <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> {info.location}
          </p>
          {prepRange && (
            <p className="mt-1 flex items-center gap-2 text-sm text-ink-2">
              <Clock className="size-4 shrink-0" aria-hidden="true" /> Ready in about {prepRange} min
            </p>
          )}
        </div>
      </section>

      {/* Toolbar */}
      <div className="sticky top-14 z-30 -mx-4 space-y-3 bg-canvas/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 md:static md:mx-0 md:bg-transparent md:p-0 md:backdrop-blur-none lg:flex lg:items-center lg:justify-between lg:gap-6 lg:space-y-0">
        <div className="relative lg:order-2 lg:w-80">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-ink-3" aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            aria-label="Search the menu"
            placeholder="Search biryani, burgers, chai…"
            className={`h-12 w-full rounded-xl border border-line bg-surface pl-12 pr-12 text-base placeholder:text-ink-3 [&::-webkit-search-cancel-button]:hidden ${focusRing}`}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className={`absolute right-0.5 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-xl text-ink-2 ${focusRing}`}
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          )}
        </div>
        <nav aria-label="Menu categories" className="no-scrollbar -mx-4 flex snap-x gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0 lg:order-1">
          {CATEGORIES.map(cat => {
            const active = selectedCategory === cat;
            const count = cat === 'All' ? cafeItems.length : cafeItems.filter(i => i.category === cat).length;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedCategory(cat)}
                className={`my-0.5 inline-flex h-10 shrink-0 snap-start items-center gap-1.5 rounded-full px-4 text-[14px] font-semibold ${focusRing} ${
                  active ? 'bg-ink text-canvas' : 'border border-line bg-surface text-ink-2 hover:bg-surface-2'
                }`}
              >
                {CATEGORY_LABEL[cat]}
                <span className={active ? 'opacity-70' : 'text-ink-3'}>{count}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <p aria-live="polite" className="-mt-2 text-xs font-semibold text-ink-3">
        {searchQuery.trim()
          ? `${filteredItems.length} ${filteredItems.length === 1 ? 'result' : 'results'} for “${searchQuery.trim()}”`
          : `${filteredItems.length} ${filteredItems.length === 1 ? 'dish' : 'dishes'} at ${info.short}`}
      </p>

      {/* Menu */}
      {cafeItems.length === 0 ? (
        <div className="rounded-2xl bg-surface p-10 text-center shadow-card">
          <p className="text-lg font-bold">{info.short} has no dishes listed yet.</p>
          <p className="mt-2 text-sm text-ink-2">
            Try{' '}
            {CAFES.filter(c => c !== concordia).map((c, i) => (
              <React.Fragment key={c}>
                {i > 0 && ' or '}
                <button type="button" className={`font-semibold underline ${focusRing} rounded-sm`} onClick={() => chooseCafe(c)}>{c}</button>
              </React.Fragment>
            ))}
          </p>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl bg-surface p-10 text-center shadow-card">
          <SearchX className="size-10 text-ink-3" aria-hidden="true" />
          <p className="text-lg font-bold">Nothing found</p>
          <p className="text-sm text-ink-2">
            {searchQuery.trim() ? `No dishes match “${searchQuery.trim()}” at ${info.short}.` : `No dishes in this group at ${info.short}.`}
          </p>
          <button
            type="button"
            className={`${btnSecondary} mt-2`}
            onClick={() => { if (searchQuery) setSearchQuery(''); else setSelectedCategory('All'); }}
          >
            {searchQuery ? 'Clear search' : 'Show all dishes'}
          </button>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
          {filteredItems.map((item, idx) => (
            <MenuCard
              key={item.id}
              item={item}
              quantity={qtyOf(item.id)}
              priority={idx === 0}
              onAdd={() => addToCart(item)}
              onRemove={() => updateCartQuantity(item.id, -1)}
            />
          ))}
        </ul>
      )}

      {/* Sticky cart bar (phones) */}
      {cartCount > 0 && !isCartOpen && !isCheckoutOpen && (
        <button
          type="button"
          onClick={() => setIsCartOpen(true)}
          aria-label={`View cart, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}, ${formatRs(cartTotal)}`}
          className={`fixed inset-x-3 bottom-[calc(12px+env(safe-area-inset-bottom))] z-30 flex h-14 items-center justify-between rounded-2xl bg-brand px-4 text-on-brand shadow-raised md:hidden ${focusRing}`}
        >
          <span className="flex items-center gap-3">
            <span className={`grid size-7 place-items-center rounded-full bg-on-brand/20 text-sm font-extrabold tabular-nums ${pop ? 'animate-pop' : ''}`}>{cartCount}</span>
            <span className="text-[15px] font-bold">View cart</span>
          </span>
          <span className="flex items-center gap-1 text-base font-extrabold tabular-nums">
            {formatRs(cartTotal)} <ChevronRight className="size-5" aria-hidden="true" />
          </span>
        </button>
      )}

      <CartSheet
        open={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        concordia={concordia}
        total={cartTotal}
        currentUser={currentUser}
        onEmailVerified={onEmailVerified}
        onUpdateQty={updateCartQuantity}
        onSignIn={() => { setIsCartOpen(false); onOpenAuth('login'); }}
        onContinue={handleContinue}
      />

      <CheckoutSheet
        open={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        onEdit={() => { setIsCheckoutOpen(false); setIsCartOpen(true); }}
        cart={cart}
        concordia={concordia}
        total={cartTotal}
        currentUser={currentUser}
        onSignIn={() => { setIsCheckoutOpen(false); onOpenAuth('login'); }}
        onPlaced={order => {
          setCart([]);
          setIsCheckoutOpen(false);
          onOrderPlaced(order);
        }}
      />

      <Confirm
        open={pendingCafe !== null}
        title={pendingCafe ? `Start a new order at ${pendingCafe}?` : ''}
        body={`Your cart has ${cartCount} ${cartCount === 1 ? 'item' : 'items'} from ${cartCafe}. Switching cafe will empty it.`}
        confirmLabel="Switch and empty cart"
        cancelLabel={`Keep ${concordia}`}
        danger={false}
        onCancel={() => setPendingCafe(null)}
        onConfirm={() => {
          if (pendingCafe) { setCart([]); setConcordia(pendingCafe); }
          setPendingCafe(null);
        }}
      />
    </div>
  );
};
