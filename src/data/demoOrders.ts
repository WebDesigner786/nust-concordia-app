import type { Order } from '../types';

/** Local sample orders for the read-only demo staff view. Never sent anywhere. */
export const makeDemoOrders = (now: number = Date.now()): Order[] => {
  const base = {
    userId: 'demo',
    regId: '000000',
    studentEmail: 'sample@student.nust.edu.pk',
    paymentMethod: 'EasyPaisa' as const,
  };
  return [
    {
      ...base, id: 'demo-1', token: '#C1-482', concordia: 'C1', studentName: 'Sample Student', dept: 'SEECS',
      items: [
        { id: 'c1-zinger', name: 'Crispy Zinger Burger', price: 450, quantity: 2 },
        { id: 'c1-chai', name: 'Karak Doodh Patti Chai', price: 70, quantity: 1 },
      ],
      subtotal: 970, trxId: '29485718294', pickupType: 'Takeaway Counter', status: 'PENDING_ADMIN_VERIFY',
      createdAt: now - 4 * 60000,
    },
    {
      ...base, id: 'demo-2', token: '#C1-317', concordia: 'C1', studentName: 'Sample Student', dept: 'NBS',
      paymentMethod: 'JazzCash',
      items: [{ id: 'c1-biryani', name: 'Special Chicken Biryani', price: 380, quantity: 1 }],
      subtotal: 380, trxId: '73019482651', pickupType: 'Dine-In', status: 'PENDING_ADMIN_VERIFY',
      createdAt: now - 2 * 60000,
    },
    {
      ...base, id: 'demo-3', token: '#C1-205', concordia: 'C1', studentName: 'Sample Student', dept: 'SMME',
      items: [{ id: 'c1-loaded-fries', name: 'Cheesy Garlic Loaded Fries', price: 280, quantity: 1 }],
      subtotal: 280, trxId: '55120394817', pickupType: 'Takeaway Counter', status: 'PREPARING',
      createdAt: now - 11 * 60000,
    },
    {
      ...base, id: 'demo-4', token: '#C1-198', concordia: 'C1', studentName: 'Sample Student', dept: 'SEECS',
      items: [{ id: 'c1-samosa', name: 'Crispy Chicken Samosa (2 pcs)', price: 120, quantity: 2 }],
      subtotal: 240, trxId: '90817263540', pickupType: 'Takeaway Counter', status: 'READY_FOR_PICKUP',
      createdAt: now - 19 * 60000,
    },
  ];
};
