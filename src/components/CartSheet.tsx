import React, { useState } from 'react';
import { ArrowRight, ShoppingBag } from 'lucide-react';
import { CartItem, ConcordiaId, UserProfile } from '../types';
import { CONCORDIA_ACCOUNTS } from '../data/defaultMenu';
import { auth, sendEmailVerification } from '../firebase';
import { Sheet } from './ui/Sheet';
import { Stepper } from './MenuCard';
import { FoodImage } from './ui/FoodImage';
import { formatRs } from './ui/labels';
import { btnGhost, btnPrimary, btnSecondary } from './ui/styles';

interface Props {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  concordia: ConcordiaId;
  total: number;
  currentUser: UserProfile | null;
  onEmailVerified: () => void;
  onUpdateQty: (itemId: string, delta: number) => void;
  onSignIn: () => void;
  onContinue: () => void;
}

const maskEmail = (e: string) => {
  const [u, d] = e.split('@');
  return u && d ? `${u[0]}***@${d}` : e;
};

export const CartSheet: React.FC<Props> = ({
  open, onClose, cart, concordia, total, currentUser,
  onEmailVerified, onUpdateQty, onSignIn, onContinue,
}) => {
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const cafe = CONCORDIA_ACCOUNTS[concordia];
  const verified = !!currentUser && currentUser.emailVerified;

  const flash = (m: string) => { setNote(m); window.setTimeout(() => setNote(null), 4000); };

  const resend = async () => {
    if (!auth.currentUser) return;
    setBusy(true);
    try {
      await sendEmailVerification(auth.currentUser);
      flash('Sent. Check your NUST inbox (and spam).');
    } catch {
      flash('We sent one a moment ago. Check spam, or try again in a minute.');
    } finally { setBusy(false); }
  };

  const recheck = async () => {
    if (!auth.currentUser) return;
    setBusy(true);
    try {
      await auth.currentUser.reload();
      if (auth.currentUser.emailVerified) onEmailVerified();
      else flash('Not confirmed yet. Open the link in the email, then try again.');
    } catch {
      flash('Something went wrong. Check your internet and try again.');
    } finally { setBusy(false); }
  };

  const footer = cart.length === 0 ? null : (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between">
        <span className="text-lg font-bold">Total</span>
        <span className="text-lg font-extrabold tabular-nums">{formatRs(total)}</span>
      </div>
      <p className="text-sm text-ink-2">No service fee. You pay the cafe directly.</p>
      {!currentUser ? (
        <>
          <button type="button" className={`${btnPrimary} h-13 w-full`} onClick={onSignIn}>Sign in to order</button>
          <p className="text-center text-sm text-ink-2">Use your NUST student email.</p>
        </>
      ) : !verified ? (
        <>
          <div className="rounded-xl bg-info-soft p-3 text-sm text-info" role="status">
            <p className="font-bold">Confirm your NUST email to order</p>
            <p className="mt-1">We sent a link to {maskEmail(currentUser.email)}. Open it, then tap "I've confirmed".</p>
            {note && <p className="mt-2 font-semibold" aria-live="polite">{note}</p>}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <button type="button" className={`${btnSecondary} flex-1`} onClick={recheck} disabled={busy}>I've confirmed</button>
            <button type="button" className={`${btnGhost} flex-1`} onClick={resend} disabled={busy}>Send the link again</button>
          </div>
          <button type="button" className={`${btnPrimary} h-13 w-full`} disabled>Confirm your email to order</button>
        </>
      ) : (
        <button type="button" className={`${btnPrimary} h-13 w-full`} onClick={onContinue}>
          Continue to payment · {formatRs(total)} <ArrowRight className="size-5" aria-hidden="true" />
        </button>
      )}
    </div>
  );

  return (
    <Sheet open={open} onClose={onClose} title="Your order" kicker={cart.length ? `from ${cafe.short}` : undefined} variant="drawer" footer={footer}>
      {cart.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-10 text-center">
          <ShoppingBag className="size-10 text-ink-3" aria-hidden="true" />
          <p className="text-lg font-bold">Your cart is empty</p>
          <p className="text-sm text-ink-2">Add something from {cafe.short} to get started.</p>
          <button type="button" className={`${btnSecondary} mt-3`} onClick={onClose}>Browse menu</button>
        </div>
      ) : (
        <ul className="divide-y divide-line">
          {cart.map(({ item, quantity }) => (
            <li key={item.id} className="flex items-center gap-3 py-3">
              <FoodImage src={item.imageUrl} alt="" w={112} h={112} className="size-14 shrink-0 rounded-lg" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-semibold">{item.name}</p>
                <p className="text-xs font-semibold text-ink-3">{formatRs(item.price)} each</p>
                <p className="text-[15px] font-bold tabular-nums">{formatRs(item.price * quantity)}</p>
              </div>
              <Stepper name={item.name} quantity={quantity} onAdd={() => onUpdateQty(item.id, 1)} onRemove={() => onUpdateQty(item.id, -1)} />
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  );
};
