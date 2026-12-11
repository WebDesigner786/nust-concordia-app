/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import {
  auth,
  db,
  onAuthStateChanged,
  signOut,
  doc,
  getDoc,
  collection,
  onSnapshot,
  query,
  where,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from './firebase';
import { ConcordiaId, MenuItem, CartItem, Order, UserProfile, OrderStatus } from './types';
import { DEFAULT_MENU_ITEMS } from './data/defaultMenu';
import { makeDemoOrders } from './data/demoOrders';
import { Navbar } from './components/Navbar';
import { StudentPortal } from './components/StudentPortal';
import { OrderTrackerModal } from './components/OrderTrackerModal';
import { Footer } from './components/Footer';
import { DemoStrip } from './components/DemoStrip';
import { ToastProvider, useToast } from './components/ui/Toast';
import { WifiOff } from 'lucide-react';

// Staff and sign-in code is only downloaded when someone opens it.
const AdminPortal = lazy(() => import('./components/AdminPortal').then(m => ({ default: m.AdminPortal })));
const AuthModal = lazy(() => import('./components/AuthModal').then(m => ({ default: m.AuthModal })));

const SAVE_FAIL = "Couldn't save. Check the internet and try again.";

export type AuthMode = 'login' | 'signup' | 'admin';

function readMenuCache(): MenuItem[] {
  try {
    const saved = localStorage.getItem('nust_concordia_menu');
    return saved ? JSON.parse(saved) : DEFAULT_MENU_ITEMS;
  } catch {
    return DEFAULT_MENU_ITEMS;
  }
}

function AppInner() {
  const toast = useToast();
  const [portal, setPortal] = useState<'student' | 'staff'>('student');
  const [demoStaff, setDemoStaff] = useState(false);
  const [concordia, setConcordia] = useState<ConcordiaId>('C1');
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isOrderTrackerOpen, setIsOrderTrackerOpen] = useState(false);
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthMode>('login');

  const [menuItems, setMenuItems] = useState<MenuItem[]>(readMenuCache);
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoaded, setOrdersLoaded] = useState(false);
  const [justPlacedOrder, setJustPlacedOrder] = useState<Order | null>(null);

  // Local-only state for the read-only demo staff view. Never written to Firestore.
  const [demoOrders, setDemoOrders] = useState<Order[]>([]);
  const [demoMenu, setDemoMenu] = useState<MenuItem[]>([]);

  useEffect(() => {
    // Old builds stored a fake admin profile here. Remove it so nothing can restore it.
    try {
      localStorage.removeItem('nust_concordia_demo_user');
      localStorage.removeItem('nust_concordia_orders');
    } catch { /* storage unavailable */ }
  }, []);

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  // 1. Firebase Auth. The role comes only from the users/{uid} document, never from the email.
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async firebaseUser => {
      if (!firebaseUser) {
        setCurrentUser(null);
        setAuthReady(true);
        return;
      }
      try {
        const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
        if (userDoc.exists()) {
          const data = userDoc.data() as UserProfile;
          setCurrentUser({
            ...data,
            uid: firebaseUser.uid,
            role: data.role === 'admin' ? 'admin' : 'student',
            emailVerified: firebaseUser.emailVerified,
          });
        } else {
          setCurrentUser({
            uid: firebaseUser.uid,
            name: firebaseUser.email?.split('@')[0] || 'NUSTian',
            dept: '',
            regId: '',
            email: firebaseUser.email || '',
            role: 'student',
            emailVerified: firebaseUser.emailVerified,
          });
        }
      } catch (err) {
        console.warn('Error fetching user profile from Firestore:', err);
        setCurrentUser({
          uid: firebaseUser.uid,
          name: firebaseUser.email?.split('@')[0] || 'NUSTian',
          dept: '',
          regId: '',
          email: firebaseUser.email || '',
          role: 'student',
          emailVerified: firebaseUser.emailVerified,
        });
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // 2. Menu is public.
  useEffect(() => {
    const unsubMenu = onSnapshot(
      collection(db, 'menu'),
      snapshot => {
        if (!snapshot.empty) {
          const items: MenuItem[] = [];
          snapshot.forEach(docSnap => items.push({ id: docSnap.id, ...docSnap.data() } as MenuItem));
          setMenuItems(items);
          try { localStorage.setItem('nust_concordia_menu', JSON.stringify(items)); } catch { /* ignore */ }
        }
      },
      err => console.warn('Firestore menu onSnapshot notice:', err.message),
    );
    return () => unsubMenu();
  }, []);

  // 3. Orders: only when signed in. Staff see all orders, students only their own.
  const uid = currentUser?.uid;
  const role = currentUser?.role;
  useEffect(() => {
    setOrders([]);
    setOrdersLoaded(false);
    if (!uid || !role) return;
    const source = role === 'admin' ? collection(db, 'orders') : query(collection(db, 'orders'), where('userId', '==', uid));
    const unsub = onSnapshot(
      source,
      snapshot => {
        const list: Order[] = [];
        snapshot.forEach(docSnap => {
          const data = docSnap.data();
          list.push({
            id: docSnap.id,
            token: data.token || '#C1-000',
            concordia: data.concordia || 'C1',
            userId: data.userId || '',
            studentName: data.studentName || 'Student',
            regId: data.regId || 'N/A',
            dept: data.dept || '',
            studentEmail: data.studentEmail || '',
            items: data.items || [],
            subtotal: data.subtotal || 0,
            trxId: data.trxId || '',
            paymentMethod: data.paymentMethod || 'EasyPaisa',
            pickupType: data.pickupType || 'Takeaway Counter',
            status: data.status || 'PENDING_ADMIN_VERIFY',
            createdAt: data.createdAt || Date.now(),
            notes: data.notes,
          });
        });
        list.sort((a, b) => b.createdAt - a.createdAt);
        setOrders(list);
        setOrdersLoaded(true);
      },
      err => {
        console.warn('Firestore orders onSnapshot notice:', err.message);
        setOrdersLoaded(true);
      },
    );
    return () => unsub();
  }, [uid, role]);

  const enterDemoStaff = useCallback(() => {
    setDemoOrders(makeDemoOrders());
    setDemoMenu(menuItems.map(i => ({ ...i })));
    setDemoStaff(true);
    setPortal('staff');
    window.scrollTo({ top: 0 });
  }, [menuItems]);

  const goStudent = useCallback(() => {
    setDemoStaff(false);
    setPortal('student');
    window.scrollTo({ top: 0 });
  }, []);

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.warn('SignOut notice:', err);
    }
    setCurrentUser(null);
    setOrders([]);
    goStudent();
  };

  const handleOpenAuth = (mode: AuthMode = 'login') => {
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  };

  const handleOrderPlaced = (newOrder: Order) => {
    setOrders(prev => (prev.some(o => o.id === newOrder.id) ? prev : [newOrder, ...prev]));
    setJustPlacedOrder(newOrder);
    setIsOrderTrackerOpen(true);
  };

  // --- Staff actions. Real ones write to Firestore first and report failure. Demo ones stay local. ---
  const isRealAdmin = currentUser?.role === 'admin';
  const demoActive = demoStaff;

  const updateOrderStatus = async (orderId: string, newStatus: OrderStatus): Promise<boolean> => {
    if (demoActive) {
      setDemoOrders(prev => prev.map(o => (o.id === orderId ? { ...o, status: newStatus } : o)));
      return true;
    }
    if (!isRealAdmin) return false;
    try {
      await updateDoc(doc(db, 'orders', orderId), { status: newStatus, updatedAt: serverTimestamp() });
      setOrders(prev => prev.map(o => (o.id === orderId ? { ...o, status: newStatus } : o)));
      return true;
    } catch (err) {
      console.warn('Order status update failed:', err);
      toast(SAVE_FAIL, 'error');
      return false;
    }
  };

  const persistMenu = (items: MenuItem[]) => {
    setMenuItems(items);
    try { localStorage.setItem('nust_concordia_menu', JSON.stringify(items)); } catch { /* ignore */ }
  };

  const addMenuItem = async (itemData: Omit<MenuItem, 'id'>): Promise<boolean> => {
    const newItem: MenuItem = { id: 'menu-' + Date.now(), ...itemData };
    if (demoActive) {
      setDemoMenu(prev => [newItem, ...prev]);
      return true;
    }
    if (!isRealAdmin) return false;
    try {
      await setDoc(doc(db, 'menu', newItem.id), newItem);
      persistMenu([newItem, ...menuItems]);
      return true;
    } catch (err) {
      console.warn('Add menu item failed:', err);
      toast(SAVE_FAIL, 'error');
      return false;
    }
  };

  const updateMenuItem = async (id: string, updates: Partial<MenuItem>): Promise<boolean> => {
    if (demoActive) {
      setDemoMenu(prev => prev.map(i => (i.id === id ? { ...i, ...updates } : i)));
      return true;
    }
    if (!isRealAdmin) return false;
    try {
      await updateDoc(doc(db, 'menu', id), updates);
      persistMenu(menuItems.map(i => (i.id === id ? { ...i, ...updates } : i)));
      return true;
    } catch (err) {
      console.warn('Update menu item failed:', err);
      toast(SAVE_FAIL, 'error');
      return false;
    }
  };

  const deleteMenuItem = async (id: string): Promise<boolean> => {
    if (demoActive) {
      setDemoMenu(prev => prev.filter(i => i.id !== id));
      return true;
    }
    if (!isRealAdmin) return false;
    try {
      await deleteDoc(doc(db, 'menu', id));
      persistMenu(menuItems.filter(i => i.id !== id));
      return true;
    } catch (err) {
      console.warn('Delete menu item failed:', err);
      toast(SAVE_FAIL, 'error');
      return false;
    }
  };

  const seedDefaultMenu = async (): Promise<boolean> => {
    if (demoActive) {
      setDemoMenu(DEFAULT_MENU_ITEMS.map(i => ({ ...i })));
      return true;
    }
    if (!isRealAdmin) return false;
    try {
      for (const item of DEFAULT_MENU_ITEMS) {
        await setDoc(doc(db, 'menu', item.id), item);
      }
      persistMenu(DEFAULT_MENU_ITEMS);
      return true;
    } catch (err) {
      console.warn('Restore menu failed:', err);
      toast(SAVE_FAIL, 'error');
      return false;
    }
  };

  const myOrders = useMemo(
    () => (currentUser ? orders.filter(o => o.userId === currentUser.uid) : []),
    [orders, currentUser],
  );
  const activeOrdersCount = myOrders.filter(
    o => o.status !== 'COMPLETED' && o.status !== 'REJECTED_FRAUD',
  ).length;
  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const cartTotal = cart.reduce((sum, i) => sum + i.item.price * i.quantity, 0);

  const staffViewOpen = portal === 'staff';

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      <DemoStrip demoStaff={demoStaff} onOpenDemoStaff={enterDemoStaff} onBackToStudent={goStudent} />

      <Navbar
        isStaffView={staffViewOpen}
        demoStaff={demoStaff}
        currentUser={currentUser}
        authReady={authReady}
        onOpenAuth={handleOpenAuth}
        onSignOut={handleSignOut}
        cartCount={cartCount}
        cartTotal={cartTotal}
        onOpenCart={() => setIsCartOpen(true)}
        activeOrdersCount={activeOrdersCount}
        onOpenOrders={() => setIsOrderTrackerOpen(true)}
        onHome={goStudent}
        onOpenStaff={() => { setDemoStaff(false); setPortal('staff'); }}
      />

      {!online && (
        <div role="status" className="bg-warn-soft text-warn text-sm font-semibold px-4 py-2 flex items-center justify-center gap-2 text-center">
          <WifiOff className="size-4 shrink-0" aria-hidden="true" />
          You're offline. You can browse, but placing an order needs internet.
        </div>
      )}

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-28 md:pb-10">
        {!staffViewOpen ? (
          <StudentPortal
            concordia={concordia}
            setConcordia={setConcordia}
            menuItems={menuItems}
            currentUser={currentUser}
            onOpenAuth={handleOpenAuth}
            cart={cart}
            setCart={setCart}
            isCartOpen={isCartOpen}
            setIsCartOpen={setIsCartOpen}
            onOrderPlaced={handleOrderPlaced}
            onEmailVerified={() => setCurrentUser(u => (u ? { ...u, emailVerified: true } : u))}
          />
        ) : (
          <Suspense fallback={<p className="py-16 text-center text-ink-2" role="status">Loading staff screen…</p>}>
            <AdminPortal
              currentUser={currentUser}
              demo={demoStaff}
              onOpenAuth={handleOpenAuth}
              onOpenDemo={enterDemoStaff}
              onBackToStudent={goStudent}
              onSignOut={handleSignOut}
              orders={demoStaff ? demoOrders : orders}
              ordersLoaded={demoStaff ? true : ordersLoaded}
              menuItems={demoStaff ? demoMenu : menuItems}
              onUpdateOrderStatus={updateOrderStatus}
              onAddMenuItem={addMenuItem}
              onUpdateMenuItem={updateMenuItem}
              onDeleteMenuItem={deleteMenuItem}
              onSeedDefaultMenu={seedDefaultMenu}
            />
          </Suspense>
        )}
      </main>

      <Footer onOpenStaffSignIn={() => handleOpenAuth('admin')} onOpenDemoStaff={enterDemoStaff} />

      {isAuthModalOpen && (
        <Suspense fallback={null}>
          <AuthModal
            isOpen={isAuthModalOpen}
            onClose={() => setIsAuthModalOpen(false)}
            initialMode={authModalMode}
            onPreviewStaff={() => { setIsAuthModalOpen(false); enterDemoStaff(); }}
            onLoginSuccess={user => {
              setCurrentUser(user);
              if (user.role === 'admin') {
                setDemoStaff(false);
                setPortal('staff');
              }
            }}
          />
        </Suspense>
      )}

      <OrderTrackerModal
        isOpen={isOrderTrackerOpen}
        onClose={() => setIsOrderTrackerOpen(false)}
        orders={myOrders}
        signedIn={!!currentUser}
        highlightToken={justPlacedOrder?.token}
        onSignIn={() => { setIsOrderTrackerOpen(false); handleOpenAuth('login'); }}
        onBrowse={() => { setIsOrderTrackerOpen(false); goStudent(); }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AppInner />
    </ToastProvider>
  );
}
