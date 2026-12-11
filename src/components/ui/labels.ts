import type { Category, ConcordiaId, OrderStatus } from '../../types';

export const CATEGORY_LABEL: Record<Category, string> = {
  All: 'All',
  'Fast Food': 'Fast food',
  'Desi Meals': 'Desi',
  Beverages: 'Drinks',
  Snacks: 'Snacks',
};

export const PICKUP_LABEL: Record<'Dine-In' | 'Takeaway Counter', string> = {
  'Takeaway Counter': 'Takeaway',
  'Dine-In': 'Eat at the cafe',
};

export const STUDENT_STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING_ADMIN_VERIFY: 'Checking payment',
  PREPARING: 'Being prepared',
  READY_FOR_PICKUP: 'Ready to collect',
  COMPLETED: 'Collected',
  REJECTED_FRAUD: 'Payment not confirmed',
};

export const STAFF_STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING_ADMIN_VERIFY: 'New, check payment',
  PREPARING: 'Cooking',
  READY_FOR_PICKUP: 'Ready',
  COMPLETED: 'Collected',
  REJECTED_FRAUD: 'Payment not found',
};

export const CAFE_SHORT: Record<ConcordiaId, string> = {
  C1: 'Central',
  C2: 'Food Court',
  C3: 'Retro Cafe',
};

export const formatRs = (n: number): string => `Rs ${n.toLocaleString('en-PK')}`;

export const groupDigits = (s: string, size = 4): string =>
  s.replace(/\D/g, '').replace(new RegExp(`(.{${size}})(?=.)`, 'g'), '$1 ');

export const timeAgo = (ms: number, now = Date.now()): string => {
  const m = Math.max(0, Math.floor((now - ms) / 60000));
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} h ago`;
  return `${Math.floor(h / 24)} d ago`;
};

export const clockTime = (ms: number): string =>
  new Date(ms).toLocaleTimeString('en-PK', { hour: 'numeric', minute: '2-digit' });

/** Rewrite an Unsplash URL to request just the size we need. Other URLs pass through. */
export const imgUrl = (url: string, w: number, h: number): string => {
  try {
    const u = new URL(url);
    if (u.hostname !== 'images.unsplash.com') return url;
    u.searchParams.set('w', String(w));
    u.searchParams.set('h', String(h));
    u.searchParams.set('fit', 'crop');
    u.searchParams.set('auto', 'format');
    u.searchParams.set('q', '70');
    return u.toString();
  } catch {
    return url;
  }
};
