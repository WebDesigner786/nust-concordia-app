import React, { useRef, useState } from 'react';
import { AlertCircle, Check, Copy, Info, Loader2, Lock } from 'lucide-react';
import { CartItem, ConcordiaId, Order, UserProfile } from '../types';
import { CONCORDIA_ACCOUNTS } from '../data/defaultMenu';
import { addDoc, collection, db, doc, getDoc, serverTimestamp, setDoc } from '../firebase';
import { Sheet } from './ui/Sheet';
import { useToast } from './ui/Toast';
import { PICKUP_LABEL, formatRs, groupDigits } from './ui/labels';
import { btnGhost, btnPrimary, btnSecondary, focusRing } from './ui/styles';

interface Props {
  open: boolean;
  onClose: () => void;
  onEdit: () => void;
  cart: CartItem[];
  concordia: ConcordiaId;
  total: number;
  currentUser: UserProfile | null;
  onSignIn: () => void;
  onPlaced: (order: Order) => void;
}

type Method = 'EasyPaisa' | 'JazzCash';
type Pickup = 'Dine-In' | 'Takeaway Counter';

const radioCard = (selected: boolean) =>
  `flex h-14 items-center gap-3 rounded-xl px-4 cursor-pointer border-2 ${selected ? 'border-brand bg-brand-soft' : 'border-line bg-surface'} peer-focus-visible:ring-2 peer-focus-visible:ring-brand`;

export const CheckoutSheet: React.FC<Props> = ({
  open, onClose, onEdit, cart, concordia, total, currentUser, onSignIn, onPlaced,
}) => {
  const toast = useToast();
  const [method, setMethod] = useState<Method>('EasyPaisa');
  const [pickup, setPickup] = useState<Pickup>('Takeaway Counter');
  const [trx, setTrx] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);
  // A transaction ID we locked whose order then failed to save. The same student may retry with it.
  const failedTrx = useRef<string | null>(null);

  const cafe = CONCORDIA_ACCOUNTS[concordia];
  const details = method === 'EasyPaisa' ? cafe.easypaisa : cafe.jazzcash;
  const itemCount = cart.reduce((n, c) => n + c.quantity, 0);
  const clean = trx.replace(/\D/g, '').slice(0, 11);

  const copyNumber = async () => {
    try {
      await navigator.clipboard.writeText(details.accountNumber.replace(/-/g, ''));
      setCopied(true);
      toast('Copied');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast("Couldn't copy. Select the number and copy it by hand.", 'error');
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!/^\d{11}$/.test(clean)) {
      setError(`The transaction ID should be exactly 11 digits. You'll find it in the SMS from ${method}.`);
      return;
    }
    if (!currentUser) { onSignIn(); return; }
    if (!currentUser.regId || currentUser.regId === 'N/A') {
      setError('Your profile has no CMS ID yet. Sign out and sign in again, or sign up with your CMS ID, before ordering.');
      return;
    }

    setSubmitting(true);
    const trxRef = doc(db, 'transactions', clean);
    try {
      let isDuplicate = false;
      try {
        const trxDoc = await getDoc(trxRef);
        if (trxDoc.exists()) {
          const retryOwn = failedTrx.current === clean && trxDoc.data()?.usedBy === currentUser.uid;
          isDuplicate = !retryOwn;
        }
      } catch (err: any) {
        if (err?.code === 'permission-denied') {
          // The rules only let you read your own transaction IDs, so this one belongs to someone else.
          isDuplicate = true;
        } else {
          throw err;
        }
      }
      if (isDuplicate) {
        setError('This transaction ID was already used for another order. Check the SMS and try again, or speak to the counter.');
        return;
      }

      if (failedTrx.current !== clean) {
        try {
          await setDoc(trxRef, {
            trxId: clean,
            usedBy: currentUser.uid,
            regId: currentUser.regId,
            studentName: currentUser.name,
            amount: total,
            concordia,
            timestamp: serverTimestamp(),
          });
        } catch (err: any) {
          console.warn('Saving transaction lock failed:', err);
          if (err?.code === 'permission-denied') {
            setError('This transaction ID was already used for another order. Check the SMS and try again, or speak to the counter.');
          } else {
            setError("We couldn't place your order. Check your internet and try again. Your cart is safe.");
          }
          return;
        }
      }
      try {
        const used = JSON.parse(localStorage.getItem('nust_concordia_used_trx') || '[]');
        if (!used.includes(clean)) used.push(clean);
        localStorage.setItem('nust_concordia_used_trx', JSON.stringify(used));
      } catch { /* ignore */ }

      const token = `#${concordia}-${Math.floor(100 + Math.random() * 900)}`;
      const newOrder: Order = {
        id: 'ord-' + Date.now(),
        token,
        concordia,
        userId: currentUser.uid,
        studentName: currentUser.name,
        regId: currentUser.regId,
        dept: currentUser.dept,
        studentEmail: currentUser.email,
        items: cart.map(c => ({ id: c.item.id, name: c.item.name, price: c.item.price, quantity: c.quantity })),
        subtotal: total,
        trxId: clean,
        paymentMethod: method,
        pickupType: pickup,
        status: 'PENDING_ADMIN_VERIFY',
        createdAt: Date.now(),
      };

      try {
        const ref = await addDoc(collection(db, 'orders'), { ...newOrder, serverCreatedTime: serverTimestamp() });
        newOrder.id = ref.id;
      } catch (err) {
        console.warn('Order write failed:', err);
        failedTrx.current = clean;
        setError("We couldn't place your order. Check your internet and try again. Your cart is safe.");
        return;
      }

      failedTrx.current = null;
      setTrx('');
      onPlaced(newOrder);
    } catch (err) {
      console.error('Order submit error:', err);
      setError("We couldn't place your order. Check your internet and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const footer = (
    <button type="submit" form="checkout-form" disabled={clean.length !== 11 || submitting} aria-busy={submitting} className={`${btnPrimary} h-13 w-full`}>
      {submitting ? (<><Loader2 className="size-5 animate-spin" aria-hidden="true" /> Placing your order…</>) : `Place order · ${formatRs(total)}`}
    </button>
  );

  return (
    <Sheet open={open} onClose={onClose} title="Pay and place your order" kicker="Last step" footer={footer} widthClass="md:max-w-[520px]">
      <form id="checkout-form" onSubmit={submit} className="space-y-6" noValidate>
        <div className="flex items-center justify-between gap-3 rounded-xl bg-surface-2 p-3 text-sm">
          <p>{itemCount} {itemCount === 1 ? 'item' : 'items'} · {cafe.short} · <strong className="tabular-nums">{formatRs(total)}</strong></p>
          <button type="button" onClick={onEdit} className={`${btnGhost} font-semibold underline`}>Edit</button>
        </div>

        <fieldset>
          <legend className="mb-2 flex items-center gap-2 text-base font-bold">
            <span className="grid size-6 place-items-center rounded-full bg-brand-soft text-xs text-brand-ink">1</span> How will you pay?
          </legend>
          <div className="grid grid-cols-2 gap-3">
            {(['EasyPaisa', 'JazzCash'] as Method[]).map(m => (
              <label key={m} className="relative block">
                <input type="radio" name="method" value={m} checked={method === m} onChange={() => setMethod(m)} className="peer sr-only" />
                <span className={radioCard(method === m)}>
                  <span className="flex flex-col leading-tight">
                    <span className="text-[15px] font-bold">{m}</span>
                    <span className="text-xs font-semibold text-ink-3">Mobile wallet</span>
                  </span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <section aria-labelledby="send-title">
          <h3 id="send-title" className="mb-2 flex items-center gap-2 text-xl font-bold">
            <span className="grid size-6 place-items-center rounded-full bg-brand-soft text-xs text-brand-ink">2</span> Send exactly {formatRs(total)}
          </h3>
          <div className="space-y-3 rounded-2xl bg-surface-2 p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-ink-3">{method} number</p>
                <p className="font-mono text-[22px] font-bold tabular-nums">{groupDigits(details.accountNumber, 4)}</p>
              </div>
              <button type="button" onClick={copyNumber} className={`${btnSecondary} h-11 px-3`}>
                {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <p className="text-sm text-ink-2">Account name: {details.accountTitle}</p>
            <p className="text-sm">Open your {method} app, send {formatRs(total)} to this number, then come back here. Keep the SMS.</p>
            <p className="flex items-start gap-2 rounded-lg bg-warn-soft p-2 text-[13px] font-semibold text-warn">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              Demo: this is a sample number. Don't send real money.
            </p>
          </div>
        </section>

        <div>
          <label htmlFor="trx" className="mb-1 flex items-center gap-2 text-base font-bold">
            <span className="grid size-6 place-items-center rounded-full bg-brand-soft text-xs text-brand-ink">3</span> Transaction ID from your SMS
          </label>
          <p id="trx-help" className="mb-2 text-sm text-ink-2">
            After paying you get an SMS with an 11-digit transaction ID (also called TID or Trx ID).
          </p>
          <input
            id="trx"
            value={clean}
            onChange={e => setTrx(e.target.value)}
            inputMode="numeric"
            autoComplete="off"
            pattern="\d{11}"
            maxLength={11}
            placeholder="e.g. 29485718294"
            aria-describedby={error ? 'trx-help trx-count trx-lock checkout-error' : 'trx-help trx-count trx-lock'}
            aria-invalid={!!error}
            className={`h-14 w-full rounded-xl border border-line bg-surface px-4 font-mono text-xl tracking-[0.15em] tabular-nums placeholder:text-ink-3 placeholder:tracking-normal placeholder:text-base ${focusRing}`}
          />
          <p id="trx-count" aria-live="polite" className={`mt-1 flex items-center justify-end gap-1 text-xs font-semibold ${clean.length === 11 ? 'text-ok' : 'text-ink-3'}`}>
            {clean.length === 11 && <Check className="size-3.5" aria-hidden="true" />}
            {clean.length} of 11 digits
          </p>
          <p id="trx-lock" className="mt-1 flex items-start gap-2 text-xs text-ink-2">
            <Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            Each transaction ID works for one order only, so no one else can use your payment.
          </p>
        </div>

        <fieldset>
          <legend className="mb-2 flex items-center gap-2 text-base font-bold">
            <span className="grid size-6 place-items-center rounded-full bg-brand-soft text-xs text-brand-ink">4</span> Takeaway or eat here?
          </legend>
          <div className="grid grid-cols-2 gap-3">
            {(['Takeaway Counter', 'Dine-In'] as Pickup[]).map(p => (
              <label key={p} className="relative block">
                <input type="radio" name="pickup" value={p} checked={pickup === p} onChange={() => setPickup(p)} className="peer sr-only" />
                <span className={`${radioCard(pickup === p)} h-11 justify-center text-[15px] font-semibold`}>{PICKUP_LABEL[p]}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {currentUser && (
          <p className="text-sm text-ink-2">Ordering as {currentUser.name}{currentUser.dept ? ` · ${currentUser.dept}` : ''}</p>
        )}

        {error && (
          <div id="checkout-error" role="alert" className="flex items-start gap-3 rounded-xl bg-bad-soft p-3 text-sm text-bad">
            <AlertCircle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-bold">Couldn't place the order</p>
              <p>{error}</p>
            </div>
          </div>
        )}
      </form>
    </Sheet>
  );
};
