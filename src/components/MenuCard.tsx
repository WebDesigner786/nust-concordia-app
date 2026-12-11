import React from 'react';
import { Minus, Plus } from 'lucide-react';
import { MenuItem } from '../types';
import { FoodImage } from './ui/FoodImage';
import { formatRs } from './ui/labels';
import { focusRing } from './ui/styles';

interface Props {
  item: MenuItem;
  quantity: number;
  priority?: boolean;
  onAdd: () => void;
  onRemove: () => void;
}

export const Stepper: React.FC<{ name: string; quantity: number; onAdd: () => void; onRemove: () => void }> = ({
  name, quantity, onAdd, onRemove,
}) => (
  <div className="inline-flex h-11 items-center gap-1">
    <button
      type="button"
      onClick={onRemove}
      aria-label={`Remove one ${name}`}
      className={`grid size-11 place-items-center rounded-xl bg-surface-2 text-ink active:scale-[.98] ${focusRing}`}
    >
      <Minus className="size-4" aria-hidden="true" />
    </button>
    <span className="min-w-6 text-center text-base font-bold tabular-nums" aria-live="polite">{quantity}</span>
    <button
      type="button"
      onClick={onAdd}
      aria-label={`Add one more ${name}`}
      className={`grid size-11 place-items-center rounded-xl bg-brand text-on-brand active:scale-[.98] ${focusRing}`}
    >
      <Plus className="size-4" aria-hidden="true" />
    </button>
  </div>
);

export const MenuCard: React.FC<Props> = ({ item, quantity, priority, onAdd, onRemove }) => {
  const soldOut = !item.isAvailable;
  return (
    <li className="flex gap-3 rounded-2xl bg-surface p-3 shadow-card transition duration-150 sm:flex-col sm:gap-0 sm:p-0 sm:hover:-translate-y-0.5 sm:hover:shadow-raised">
      <div className="relative shrink-0 sm:w-full">
        <FoodImage
          src={item.imageUrl}
          alt=""
          w={400}
          h={300}
          priority={priority}
          grayscale={soldOut}
          className={`size-24 rounded-xl sm:size-auto sm:aspect-[4/3] sm:w-full sm:rounded-b-none sm:rounded-t-2xl ${soldOut ? 'opacity-60' : ''}`}
        />
        {soldOut && (
          <span className="absolute left-1.5 top-1.5 rounded-lg bg-bad-soft px-2 py-0.5 text-xs font-bold text-bad">Sold out</span>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col sm:p-4">
        <h3 className="line-clamp-2 text-base font-semibold leading-snug">{item.name}</h3>
        <p className="mt-1 line-clamp-2 text-sm text-ink-2">{item.description}</p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <div>
            <p className="text-base font-bold tabular-nums">{formatRs(item.price)}</p>
            {item.prepTimeMinutes ? <p className="text-xs font-semibold text-ink-3">~{item.prepTimeMinutes} min</p> : null}
          </div>
          {soldOut ? (
            <span className="text-sm font-semibold text-ink-3">Sold out</span>
          ) : quantity > 0 ? (
            <Stepper name={item.name} quantity={quantity} onAdd={onAdd} onRemove={onRemove} />
          ) : (
            <button
              type="button"
              onClick={onAdd}
              aria-label={`Add ${item.name} to cart`}
              className={`inline-flex h-11 min-w-[76px] items-center justify-center gap-1 rounded-xl border-2 border-brand bg-surface px-4 text-[15px] font-semibold text-brand active:scale-[.98] ${focusRing}`}
            >
              <Plus className="size-4" aria-hidden="true" /> Add
            </button>
          )}
        </div>
      </div>
    </li>
  );
};
