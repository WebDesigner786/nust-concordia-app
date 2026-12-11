import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Check, ChefHat, Copy, Info, Lock, Pencil, Trash2 } from 'lucide-react';
import { Category, ConcordiaId, MenuItem, Order, OrderStatus, UserProfile } from '../types';
import { CONCORDIA_ACCOUNTS } from '../data/defaultMenu';
import { Sheet } from './ui/Sheet';
import { Confirm } from './ui/Confirm';
import { FoodImage } from './ui/FoodImage';
import { useToast } from './ui/Toast';
import { CATEGORY_LABEL, PICKUP_LABEL, STAFF_STATUS_LABEL, formatRs, groupDigits, timeAgo } from './ui/labels';
import { btnGhost, btnInk, btnOk, btnPrimary, btnSecondary, btnDanger, focusRing, iconBtn, inputCls, labelCls } from './ui/styles';

interface Props {
  currentUser: UserProfile | null;
  demo: boolean;
  onOpenAuth: (mode?: 'login' | 'signup' | 'admin') => void;
  onOpenDemo: () => void;
  onBackToStudent: () => void;
  onSignOut: () => void;
  orders: Order[];
  ordersLoaded: boolean;
  menuItems: MenuItem[];
  onUpdateOrderStatus: (orderId: string, newStatus: OrderStatus) => Promise<boolean>;
  onAddMenuItem: (item: Omit<MenuItem, 'id'>) => Promise<boolean>;
  onUpdateMenuItem: (id: string, updates: Partial<MenuItem>) => Promise<boolean>;
  onDeleteMenuItem: (id: string) => Promise<boolean>;
  onSeedDefaultMenu: () => Promise<boolean>;
}

type Filter = 'ACTIVE' | 'PENDING' | 'PREPARING' | 'READY' | 'COMPLETED' | 'ALL';
type Dish = Omit<MenuItem, 'id'>;
const MENU_CATS: Exclude<Category, 'All'>[] = ['Fast Food', 'Desi Meals', 'Beverages', 'Snacks'];
const CAFES: ConcordiaId[] = ['C1', 'C2', 'C3'];
const STATUS_STYLE: Record<OrderStatus, { border: string; pill: string }> = {
  PENDING_ADMIN_VERIFY: { border: 'border-l-warn', pill: 'bg-warn-soft text-warn' },
  PREPARING: { border: 'border-l-info', pill: 'bg-info-soft text-info' },
  READY_FOR_PICKUP: { border: 'border-l-ok', pill: 'bg-ok-soft text-ok' },
  COMPLETED: { border: 'border-l-line', pill: 'bg-surface-2 text-ink-2' },
  REJECTED_FRAUD: { border: 'border-l-bad', pill: 'bg-bad-soft text-bad' },
};
const ph = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c';

const OrderCard: React.FC<{
  order: Order;
  now: number;
  onAdvance: (o: Order, s: OrderStatus) => void;
  onReject: (o: Order) => void;
  onCopy: (trx: string) => void;
}> = ({ order, now, onAdvance, onReject, onCopy }) => {
  const st = STATUS_STYLE[order.status];
  return (
    <article className={`rounded-2xl border-l-4 bg-surface p-4 shadow-card ${st.border}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <p className="font-mono text-[28px] font-extrabold leading-8 tabular-nums">{order.token}</p>
          <span className={`rounded-full px-3 py-1 text-[13px] font-bold ${st.pill}`}>{STAFF_STATUS_LABEL[order.status]}</span>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold text-ink-3">
          <span>{timeAgo(order.createdAt, now)}</span>
          <span className="rounded-full bg-surface-2 px-2 py-0.5 text-ink-2">{PICKUP_LABEL[order.pickupType]}</span>
        </div>
      </div>
      <ul className="mt-3 space-y-0.5 text-[17px] font-semibold">
        {order.items.map(i => <li key={i.id}>{i.quantity} × {i.name}</li>)}
      </ul>
      <p className="mt-2 text-base font-bold tabular-nums">Total {formatRs(order.subtotal)}</p>
      <p className="mt-1 text-sm text-ink-2">
        {order.studentName}{order.dept ? ` · ${order.dept}` : ''}{order.regId && order.regId !== 'N/A' ? ` · CMS ${order.regId}` : ''}
      </p>

      {order.status === 'PENDING_ADMIN_VERIFY' && (
        <div className="mt-3 rounded-xl bg-warn-soft p-3">
          <p className="text-xs font-semibold text-warn">Check payment · {order.paymentMethod}</p>
          <div className="mt-1 flex items-center justify-between gap-3">
            <p className="font-mono text-xl font-bold tabular-nums text-ink">{groupDigits(order.trxId, 4)}</p>
            <button type="button" onClick={() => onCopy(order.trxId)} aria-label={`Copy transaction ID for ${order.token}`} className={`${btnSecondary} h-11 px-3`}>
              <Copy className="size-4" aria-hidden="true" /> Copy
            </button>
          </div>
          <p className="mt-1 text-[13px] text-ink-2">
            Find this ID in the cafe phone's {order.paymentMethod} SMS and check the amount is {formatRs(order.subtotal)}.
          </p>
        </div>
      )}

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        {order.status === 'PENDING_ADMIN_VERIFY' && (
          <>
            <button type="button" className={`${btnOk} flex-1`} onClick={() => onAdvance(order, 'PREPARING')}>Payment found · Start cooking</button>
            <button type="button" className={`${btnDanger} h-13 sm:w-auto`} onClick={() => onReject(order)}>Payment not found</button>
          </>
        )}
        {order.status === 'PREPARING' && (
          <button type="button" className={`${btnPrimary} h-13 flex-1`} onClick={() => onAdvance(order, 'READY_FOR_PICKUP')}>Mark ready</button>
        )}
        {order.status === 'READY_FOR_PICKUP' && (
          <button type="button" className={`${btnInk} flex-1`} onClick={() => onAdvance(order, 'COMPLETED')}>Collected</button>
        )}
        {order.status === 'COMPLETED' && (
          <p className="flex items-center gap-1 text-sm font-semibold text-ink-3"><Check className="size-4" aria-hidden="true" /> Collected</p>
        )}
        {order.status === 'REJECTED_FRAUD' && <p className="text-sm font-semibold text-bad">Payment not found</p>}
      </div>
    </article>
  );
};

export const AdminPortal: React.FC<Props> = ({
  currentUser, demo, onOpenAuth, onOpenDemo, onBackToStudent, onSignOut, orders, ordersLoaded, menuItems,
  onUpdateOrderStatus, onAddMenuItem, onUpdateMenuItem, onDeleteMenuItem, onSeedDefaultMenu,
}) => {
  const toast = useToast();
  const [cafe, setCafe] = useState<ConcordiaId | 'ALL'>('C1');
  const [tab, setTab] = useState<'ORDERS' | 'MENU'>('ORDERS');
  const [filter, setFilter] = useState<Filter>('ACTIVE');
  const [now, setNow] = useState(() => Date.now());
  const [rejecting, setRejecting] = useState<Order | null>(null);
  const [deleting, setDeleting] = useState<MenuItem | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [tempPrice, setTempPrice] = useState('');
  const [draft, setDraft] = useState<Dish & { priceText: string }>({
    name: '', description: '', price: 0, priceText: '250', category: 'Fast Food', concordia: 'C1', imageUrl: '', isAvailable: true, prepTimeMinutes: 10,
  });

  const isStaff = demo || currentUser?.role === 'admin';

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(t);
  }, []);

  const inCafe = useMemo(() => orders.filter(o => cafe === 'ALL' || o.concordia === cafe), [orders, cafe]);
  const count = (f: (o: Order) => boolean) => inCafe.filter(f).length;
  const isOpen = (o: Order) => o.status !== 'COMPLETED' && o.status !== 'REJECTED_FRAUD';
  const newCount = count(o => o.status === 'PENDING_ADMIN_VERIFY');
  const allNew = orders.filter(o => o.status === 'PENDING_ADMIN_VERIFY').length;

  const filtered = useMemo(() => {
    const byFilter: Record<Filter, (o: Order) => boolean> = {
      ACTIVE: isOpen,
      PENDING: o => o.status === 'PENDING_ADMIN_VERIFY',
      PREPARING: o => o.status === 'PREPARING',
      READY: o => o.status === 'READY_FOR_PICKUP',
      COMPLETED: o => o.status === 'COMPLETED',
      ALL: () => true,
    };
    return inCafe.filter(byFilter[filter]);
  }, [inCafe, filter]);

  const menuInCafe = useMemo(() => menuItems.filter(i => cafe === 'ALL' || i.concordia === cafe), [menuItems, cafe]);

  if (!isStaff) {
    return (
      <div className="mx-auto my-8 max-w-xl space-y-5 rounded-3xl bg-surface p-8 text-center shadow-card">
        <div className="mx-auto grid size-14 place-items-center rounded-full bg-warn-soft text-warn"><Lock className="size-7" aria-hidden="true" /></div>
        <h1 className="text-2xl font-bold">Staff only</h1>
        <p className="text-ink-2">This screen is for Concordia cafe staff to confirm payments and manage orders.</p>
        {currentUser && (
          <p className="rounded-xl bg-info-soft p-3 text-sm text-info">
            You're signed in as a student ({currentUser.name}). Sign out and use a staff account.
          </p>
        )}
        <div className="flex flex-col justify-center gap-2 sm:flex-row">
          <button type="button" className={btnPrimary} onClick={() => onOpenAuth('admin')}>Staff sign-in</button>
          <button type="button" className={btnSecondary} onClick={onBackToStudent}>Back to the menu</button>
        </div>
        <button type="button" className={`${btnGhost} text-sm underline`} onClick={onOpenDemo}>Preview the staff screen (demo)</button>
      </div>
    );
  }

  const advance = async (o: Order, s: OrderStatus) => {
    const ok = await onUpdateOrderStatus(o.id, s);
    if (ok) toast(`${o.token} moved to ${STAFF_STATUS_LABEL[s]}`);
  };
  const copyTrx = async (trx: string) => {
    try { await navigator.clipboard.writeText(trx); toast('Copied'); }
    catch { toast("Couldn't copy. Select the ID and copy it by hand.", 'error'); }
  };

  const saveDish = async (e: React.FormEvent) => {
    e.preventDefault();
    const price = Number(draft.priceText);
    if (!draft.name.trim() || !(price > 0)) return;
    const { priceText: _p, ...rest } = draft;
    const ok = await onAddMenuItem({
      ...rest,
      name: draft.name.trim(),
      price,
      description: draft.description.trim() || 'Prepared fresh at Concordia cafe.',
      imageUrl: draft.imageUrl.trim() || ph,
    });
    if (ok) {
      setAddOpen(false);
      setDraft(d => ({ ...d, name: '', description: '', imageUrl: '' }));
      toast('Dish added');
    }
  };

  const savePrice = async (item: MenuItem) => {
    const price = Number(tempPrice);
    if (!(price > 0)) return;
    if (await onUpdateMenuItem(item.id, { price })) { setEditingId(null); toast('Price saved'); }
  };

  const showColumns = tab === 'ORDERS' && filter === 'ACTIVE';
  const cols: { id: OrderStatus; label: string }[] = [
    { id: 'PENDING_ADMIN_VERIFY', label: 'New' },
    { id: 'PREPARING', label: 'Cooking' },
    { id: 'READY_FOR_PICKUP', label: 'Ready' },
  ];
  const card = (o: Order) => (
    <OrderCard key={o.id} order={o} now={now} onAdvance={advance} onReject={setRejecting} onCopy={copyTrx} />
  );
  const filters: [Filter, string][] = [
    ['ACTIVE', `All open (${count(isOpen)})`],
    ['PENDING', `New (${newCount})`],
    ['PREPARING', `Cooking (${count(o => o.status === 'PREPARING')})`],
    ['READY', `Ready (${count(o => o.status === 'READY_FOR_PICKUP')})`],
    ['COMPLETED', 'Collected'],
    ['ALL', 'All'],
  ];

  return (
    <div className="space-y-5">
      {demo && (
        <p role="status" className="flex items-center gap-2 rounded-xl bg-warn-soft p-3 text-sm font-semibold text-warn">
          <Info className="size-4 shrink-0" aria-hidden="true" /> Demo: nothing is saved. These are sample orders on your device only.
        </p>
      )}
      <div className="flex flex-col gap-4 rounded-2xl bg-surface p-4 shadow-card lg:flex-row lg:items-center lg:justify-between">
        <h1 className="text-2xl font-bold">
          {tab === 'ORDERS' ? 'Orders' : 'Menu'} · {cafe === 'ALL' ? 'All cafes' : CONCORDIA_ACCOUNTS[cafe].short}
        </h1>
        <div role="group" aria-label="Cafe" className="flex flex-wrap gap-1 rounded-xl bg-surface-2 p-1">
          {([...CAFES, 'ALL'] as (ConcordiaId | 'ALL')[]).map(c => (
            <button key={c} type="button" aria-pressed={cafe === c} onClick={() => setCafe(c)}
              className={`h-11 min-w-14 flex-1 rounded-lg px-3 text-[15px] font-semibold ${focusRing} ${cafe === c ? 'bg-surface text-ink shadow-card' : 'text-ink-2'}`}>
              {c === 'ALL' ? 'All cafes' : c}
            </button>
          ))}
        </div>
      </div>

      <div role="tablist" aria-label="Staff sections" className="flex gap-2">
        {(['ORDERS', 'MENU'] as const).map(t => (
          <button key={t} role="tab" aria-selected={tab === t} type="button" onClick={() => setTab(t)}
            className={`inline-flex h-11 items-center gap-2 rounded-full px-5 text-[15px] font-semibold ${focusRing} ${tab === t ? 'bg-ink text-canvas' : 'border border-line bg-surface text-ink-2'}`}>
            {t === 'ORDERS' ? 'Orders' : 'Menu'}
            {t === 'ORDERS' && allNew > 0 && <span aria-live="polite" className="grid min-w-5 place-items-center rounded-full bg-warn px-1 text-xs font-bold text-white">{allNew}</span>}
          </button>
        ))}
      </div>

      {tab === 'ORDERS' ? (
        <section aria-label="Orders" className="space-y-4">
          <p className="text-sm text-ink-2">Check the payment, start cooking, mark ready. New orders appear live.</p>
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            {filters.map(([id, label]) => (
              <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}
                className={`h-11 shrink-0 rounded-full px-4 text-[14px] font-semibold ${focusRing} ${filter === id ? 'bg-ink text-canvas' : 'border border-line bg-surface text-ink-2'}`}>
                {label}
              </button>
            ))}
          </div>

          {!ordersLoaded ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3" aria-busy="true">
              {[0, 1, 2].map(i => <div key={i} className="h-56 rounded-2xl bg-surface-2 shimmer" />)}
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-2xl bg-surface p-10 text-center shadow-card">
              <ChefHat className="size-10 text-ink-3" aria-hidden="true" />
              <p className="text-lg font-bold">No orders here right now</p>
              <p className="text-sm text-ink-2">New orders appear here by themselves.</p>
            </div>
          ) : showColumns ? (
            <>
              <ul className="hidden gap-4 lg:grid lg:grid-cols-3">
                {cols.map(c => {
                  const list = filtered.filter(o => o.status === c.id);
                  return (
                    <li key={c.id} className="space-y-3">
                      <h2 className="text-base font-bold">{c.label} <span className="text-ink-3">{list.length}</span></h2>
                      {list.map(card)}
                    </li>
                  );
                })}
              </ul>
              <div className="grid gap-4 md:grid-cols-2 lg:hidden">{filtered.map(card)}</div>
            </>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{filtered.map(card)}</div>
          )}
        </section>
      ) : (
        <section aria-label="Menu" className="space-y-4">
          <div className="flex flex-col gap-3 rounded-2xl bg-surface p-4 shadow-card sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-ink-2">Mark dishes sold out, change prices or add new ones. Students see changes straight away.</p>
            <div className="flex gap-2">
              <button type="button" className={btnPrimary} onClick={() => setAddOpen(true)}>Add dish</button>
              <button type="button" className={btnGhost} onClick={() => setRestoring(true)}>Restore sample menu</button>
            </div>
          </div>
          <div className="hidden grid-cols-[3fr_1fr_1fr_1fr_1.2fr_auto] gap-3 px-4 text-xs font-semibold text-ink-3 lg:grid">
            <span>Dish</span><span>Cafe</span><span>Category</span><span>Price</span><span>Available</span><span className="sr-only">Actions</span>
          </div>
          <ul className="space-y-3 lg:space-y-2">
            {menuInCafe.map(item => (
              <li key={item.id} className="flex flex-wrap items-center gap-3 rounded-2xl bg-surface p-3 shadow-card lg:grid lg:grid-cols-[3fr_1fr_1fr_1fr_1.2fr_auto] lg:py-2">
                <div className="flex min-w-0 flex-1 items-center gap-3 lg:flex-none">
                  <FoodImage src={item.imageUrl} alt="" w={96} h={96} className="size-12 shrink-0 rounded-lg" />
                  <span className="truncate text-[15px] font-semibold">{item.name}</span>
                </div>
                <span className="text-sm text-ink-2">{item.concordia}</span>
                <span className="text-sm text-ink-2">{CATEGORY_LABEL[item.category]}</span>
                <div>
                  {editingId === item.id ? (
                    <div className="flex items-center gap-2">
                      <input type="number" inputMode="numeric" min={1} value={tempPrice} onChange={e => setTempPrice(e.target.value)} aria-label={`New price of ${item.name}`} className={`${inputCls} w-24 !h-11`} />
                      <button type="button" className={`${btnPrimary} !h-11 px-3`} onClick={() => savePrice(item)}>Save</button>
                      <button type="button" className={`${btnGhost}`} onClick={() => setEditingId(null)}>Cancel</button>
                    </div>
                  ) : (
                    <button type="button" aria-label={`Edit price of ${item.name}`} onClick={() => { setEditingId(item.id); setTempPrice(String(item.price)); }}
                      className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-[15px] font-bold tabular-nums hover:bg-surface-2 ${focusRing}`}>
                      {formatRs(item.price)} <Pencil className="size-3.5 text-ink-3" aria-hidden="true" />
                    </button>
                  )}
                </div>
                <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold">
                  <button type="button" role="switch" aria-checked={item.isAvailable}
                    onClick={async () => { if (await onUpdateMenuItem(item.id, { isAvailable: !item.isAvailable })) toast(item.isAvailable ? `${item.name} marked sold out` : `${item.name} available again`); }}
                    className={`relative h-7 w-11 shrink-0 rounded-full transition ${focusRing} ${item.isAvailable ? 'bg-ok' : 'bg-ink-3'}`}>
                    <span className={`absolute top-0.5 size-6 rounded-full bg-white transition-all ${item.isAvailable ? 'left-[18px]' : 'left-0.5'}`} />
                    <span className="sr-only">{item.name} available</span>
                  </button>
                  {item.isAvailable ? 'Available' : 'Sold out'}
                </label>
                <button type="button" aria-label={`Delete ${item.name}`} className={`${iconBtn} ml-auto text-bad`} onClick={() => setDeleting(item)}>
                  <Trash2 className="size-5" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Confirm
        open={!!rejecting}
        title={rejecting ? `Reject order ${rejecting.token}?` : ''}
        body="The student will see that their payment couldn't be confirmed."
        confirmLabel="Reject order"
        onCancel={() => setRejecting(null)}
        onConfirm={() => { const o = rejecting; setRejecting(null); if (o) advance(o, 'REJECTED_FRAUD'); }}
      />
      <Confirm
        open={!!deleting}
        title={deleting ? `Delete ${deleting.name}?` : ''}
        body={deleting ? `It disappears from the ${deleting.concordia} menu for students.` : ''}
        confirmLabel="Delete"
        onCancel={() => setDeleting(null)}
        onConfirm={async () => { const d = deleting; setDeleting(null); if (d && await onDeleteMenuItem(d.id)) toast(`${d.name} deleted`); }}
      />
      <Confirm
        open={restoring}
        title="Replace the menu with the sample dishes?"
        body="Your changes to C1, C2 and C3 menus will be overwritten."
        confirmLabel="Restore"
        onCancel={() => setRestoring(false)}
        onConfirm={async () => { setRestoring(false); if (await onSeedDefaultMenu()) toast('Sample menu restored'); }}
      />

      <Sheet open={addOpen} onClose={() => setAddOpen(false)} title="Add a dish" widthClass="md:max-w-[480px]">
        <form onSubmit={saveDish} className="space-y-4" noValidate>
          <div>
            <label htmlFor="d-name" className={labelCls}>Dish name</label>
            <input id="d-name" required value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} className={inputCls} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="d-cafe" className={labelCls}>Cafe</label>
              <select id="d-cafe" value={draft.concordia} onChange={e => setDraft({ ...draft, concordia: e.target.value as ConcordiaId })} className={inputCls}>
                {CAFES.map(c => <option key={c} value={c}>{CONCORDIA_ACCOUNTS[c].short.replace(/^(C\d) /, '$1 ')}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="d-price" className={labelCls}>Price (Rs)</label>
              <input id="d-price" type="number" inputMode="numeric" min={1} required value={draft.priceText} onChange={e => setDraft({ ...draft, priceText: e.target.value })} className={inputCls} />
            </div>
          </div>
          <div>
            <label htmlFor="d-cat" className={labelCls}>Category</label>
            <select id="d-cat" value={draft.category} onChange={e => setDraft({ ...draft, category: e.target.value as Dish['category'] })} className={inputCls}>
              {MENU_CATS.map(c => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="d-desc" className={labelCls}>Description (optional)</label>
            <textarea id="d-desc" rows={2} value={draft.description} onChange={e => setDraft({ ...draft, description: e.target.value })} className={`${inputCls} h-auto py-3`} />
          </div>
          <div>
            <label htmlFor="d-img" className={labelCls}>Photo link (optional)</label>
            <input id="d-img" type="url" value={draft.imageUrl} onChange={e => setDraft({ ...draft, imageUrl: e.target.value })} className={inputCls} />
            <FoodImage key={draft.imageUrl} src={draft.imageUrl || ph} alt="Photo preview" w={400} h={300} className="mt-2 aspect-[4/3] w-full max-w-60 rounded-xl" />
          </div>
          {demo && <p className="flex items-center gap-2 text-sm text-warn"><AlertCircle className="size-4" aria-hidden="true" /> Demo: nothing is saved.</p>}
          <button type="submit" className={`${btnPrimary} h-13 w-full`}>Add to menu</button>
        </form>
      </Sheet>

      {!demo && (
        <p className="text-center text-sm text-ink-3">
          Signed in as {currentUser?.name}. <button type="button" onClick={onSignOut} className="font-semibold underline">Sign out</button>
        </p>
      )}
    </div>
  );
};
