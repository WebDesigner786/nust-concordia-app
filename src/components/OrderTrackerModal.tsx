import React, { useState } from 'react';
import { AlertCircle, Check, CheckCircle2, ChevronDown, Receipt } from 'lucide-react';
import { Order, OrderStatus } from '../types';
import { CONCORDIA_ACCOUNTS } from '../data/defaultMenu';
import { Sheet } from './ui/Sheet';
import { CAFE_SHORT, PICKUP_LABEL, STUDENT_STATUS_LABEL, clockTime, formatRs } from './ui/labels';
import { btnPrimary, btnSecondary } from './ui/styles';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  /** Only this student's own orders. */
  orders: Order[];
  signedIn: boolean;
  highlightToken?: string;
  onSignIn: () => void;
  onBrowse: () => void;
}

const STEPS: OrderStatus[] = ['PENDING_ADMIN_VERIFY', 'PREPARING', 'READY_FOR_PICKUP', 'COMPLETED'];
const HINT = (cafe: string): Record<string, string> => ({
  PENDING_ADMIN_VERIFY: 'The cafe is matching your transaction ID. This can take a few minutes.',
  PREPARING: 'Your food is being made.',
  READY_FOR_PICKUP: `Show your token at the ${cafe} counter.`,
  COMPLETED: 'Enjoy your meal!',
});

const OrderCard: React.FC<{ order: Order }> = ({ order }) => {
  const cafe = CONCORDIA_ACCOUNTS[order.concordia].short;
  const rejected = order.status === 'REJECTED_FRAUD';
  const current = STEPS.indexOf(order.status);
  const ready = order.status === 'READY_FOR_PICKUP';
  const hints = HINT(cafe);
  return (
    <article className={`rounded-2xl bg-surface p-4 shadow-card ${ready ? 'border-2 border-ok' : 'border border-line'}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-mono text-xl font-bold tabular-nums">{order.token}</p>
        <p className="text-sm text-ink-2">
          {CAFE_SHORT[order.concordia]} · {clockTime(order.createdAt)} · {PICKUP_LABEL[order.pickupType]}
        </p>
      </div>

      {ready && (
        <p className="mt-3 rounded-xl bg-ok-soft p-3 text-sm font-bold text-ok">Ready! Collect at the {cafe} counter.</p>
      )}
      {rejected ? (
        <div role="alert" className="mt-3 flex items-start gap-2 rounded-xl bg-bad-soft p-3 text-sm text-bad">
          <AlertCircle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <p><strong>Payment not confirmed.</strong> The cafe couldn't match your transaction ID. Please show your payment SMS at the counter.</p>
        </div>
      ) : (
        <ol className="mt-4 space-y-3 sm:flex sm:space-y-0 sm:gap-2">
          {STEPS.map((s, i) => {
            const done = i < current || order.status === 'COMPLETED';
            const isCur = i === current && order.status !== 'COMPLETED';
            return (
              <li key={s} aria-current={isCur ? 'step' : undefined} className="relative flex gap-3 sm:flex-1 sm:flex-col sm:gap-2">
                <span
                  className={`grid size-7 shrink-0 place-items-center rounded-full text-sm font-bold ${
                    done ? 'bg-ok text-white' : isCur ? 'bg-brand text-on-brand' : 'bg-surface-2 text-ink-3'
                  }`}
                >
                  {done ? <Check className="size-4" aria-hidden="true" /> : i + 1}
                </span>
                <span>
                  <span className={`block text-[15px] font-semibold ${!done && !isCur ? 'text-ink-3' : ''}`}>
                    {STUDENT_STATUS_LABEL[s]}
                  </span>
                  {isCur && <span className="block text-[13px] text-ink-2">{hints[s]}</span>}
                </span>
              </li>
            );
          })}
        </ol>
      )}

      <div className="mt-4 space-y-1 border-t border-line pt-3 text-sm text-ink-2">
        <p>{order.items.map(i => `${i.quantity} × ${i.name}`).join(', ')}</p>
        <p className="font-semibold text-ink">Total {formatRs(order.subtotal)}</p>
        <p className="text-xs">Transaction ID <span className="font-mono tabular-nums">{order.trxId}</span></p>
      </div>
    </article>
  );
};

export const OrderTrackerModal: React.FC<Props> = ({ isOpen, onClose, orders, signedIn, highlightToken, onSignIn, onBrowse }) => {
  const [showEarlier, setShowEarlier] = useState(false);
  const active = signedIn ? orders.filter(o => o.status !== 'COMPLETED' && o.status !== 'REJECTED_FRAUD') : [];
  const earlier = signedIn ? orders.filter(o => o.status === 'COMPLETED' || o.status === 'REJECTED_FRAUD') : [];
  const just = signedIn && highlightToken ? orders.find(o => o.token === highlightToken) : undefined;

  return (
    <Sheet open={isOpen} onClose={onClose} title="My orders" widthClass="md:max-w-xl">
      {!signedIn ? (
        <div className="flex flex-col items-center gap-2 py-10 text-center">
          <Receipt className="size-10 text-ink-3" aria-hidden="true" />
          <p className="text-lg font-bold">Sign in to see your orders</p>
          <button type="button" className={`${btnPrimary} mt-3`} onClick={onSignIn}>Sign in</button>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="flex items-center gap-2 text-sm text-ink-2">
            <span className="size-2 rounded-full bg-ok" aria-hidden="true" />
            <span className="text-xs font-semibold">Live</span> Updates live as the cafe works on your order.
          </p>
          {just && (
            <div className="rounded-2xl bg-ok-soft p-5 text-center text-ok">
              <CheckCircle2 className="mx-auto size-8" aria-hidden="true" />
              <p className="mt-1 text-lg font-bold">Order placed!</p>
              <p className="text-xs font-semibold">Your token</p>
              <p className="font-mono text-[40px] font-extrabold leading-tight tabular-nums">{just.token}</p>
              <p className="text-sm font-semibold">Show this token at the {CONCORDIA_ACCOUNTS[just.concordia].short} counter when it says Ready.</p>
            </div>
          )}
          {orders.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-8 text-center">
              <Receipt className="size-10 text-ink-3" aria-hidden="true" />
              <p className="text-lg font-bold">No orders yet</p>
              <p className="text-sm text-ink-2">When you place an order, your token and its progress show here.</p>
              <button type="button" className={`${btnSecondary} mt-3`} onClick={onBrowse}>Browse menu</button>
            </div>
          ) : (
            <>
              {active.map(o => <OrderCard key={o.id} order={o} />)}
              {earlier.length > 0 && (
                <div>
                  <button
                    type="button"
                    aria-expanded={showEarlier}
                    onClick={() => setShowEarlier(s => !s)}
                    className="flex min-h-11 w-full items-center justify-between text-sm font-semibold text-ink-2"
                  >
                    Earlier orders ({earlier.length})
                    <ChevronDown className={`size-5 transition ${showEarlier ? 'rotate-180' : ''}`} aria-hidden="true" />
                  </button>
                  {showEarlier && <div className="space-y-4">{earlier.map(o => <OrderCard key={o.id} order={o} />)}</div>}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </Sheet>
  );
};
