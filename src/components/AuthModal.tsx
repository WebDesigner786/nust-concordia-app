import React, { useState } from 'react';
import { CheckCircle2, Eye, EyeOff, AlertCircle } from 'lucide-react';
import {
  auth, db, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendEmailVerification, signOut, doc, setDoc, getDoc,
} from '../firebase';
import { UserProfile } from '../types';
import { Sheet } from './ui/Sheet';
import { btnGhost, btnPrimary, btnSecondary, focusRing, inputCls, labelCls } from './ui/styles';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode: 'login' | 'signup' | 'admin';
  onLoginSuccess: (user: UserProfile) => void;
  onPreviewStaff: () => void;
}

const SCHOOLS = [
  ['SEECS', 'Electrical Eng & Computer Science'],
  ['NBS', 'NUST Business School'],
  ['SINES', 'Interdisciplinary Eng & Sciences'],
  ['SCME', 'Chemical & Materials Eng'],
  ['SMME', 'Mechanical & Manufacturing Eng'],
  ['ASAB', 'Applied Biosciences'],
  ['S3H', 'Social Sciences & Humanities'],
  ['SNS', 'Natural Sciences'],
  ['NICE', 'Civil & Environmental Eng'],
  ['RCMS', 'Computational Sciences'],
  ['USPCASE', 'Energy Systems'],
];

const GENERIC_ERR = 'Something went wrong. Check your internet and try again.';
const EMAIL_ERR = 'Please use your NUST email (for example name.bscs26seecs@seecs.edu.pk or …@student.nust.edu.pk).';
// NUST student emails come as @student.nust.edu.pk, @<school>.nust.edu.pk or @<school>.edu.pk (e.g. seecs.edu.pk).
const NUST_SCHOOL_DOMAINS = ['seecs.edu.pk', 'smme.edu.pk', 'scme.edu.pk', 'nbs.edu.pk', 'sada.edu.pk', 's3h.edu.pk', 'sns.edu.pk', 'nice.edu.pk', 'igis.edu.pk', 'asab.edu.pk', 'mcs.edu.pk', 'ceme.edu.pk', 'pnec.edu.pk', 'cae.edu.pk'];
const isNustEmail = (email: string) => {
  const domain = email.split('@')[1] || '';
  return domain === 'nust.edu.pk' || domain.endsWith('.nust.edu.pk') || NUST_SCHOOL_DOMAINS.includes(domain);
};

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, initialMode, onLoginSuccess, onPreviewStaff }) => {
  const [mode, setMode] = useState<'login' | 'signup' | 'admin'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [school, setSchool] = useState(SCHOOLS[0][0]);
  const [regId, setRegId] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fieldErr, setFieldErr] = useState<{ field: string; msg: string } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [emailTaken, setEmailTaken] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);

  const reset = () => { setErrorMessage(null); setFieldErr(null); setEmailTaken(false); setSuccess(null); };
  const switchMode = (m: 'login' | 'signup' | 'admin') => { setMode(m); reset(); };
  const fail = (field: string | null, msg: string) => {
    setErrorMessage(msg);
    setFieldErr(field ? { field, msg } : null);
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    reset();
    const cleanEmail = email.trim().toLowerCase();
    if (!fullName.trim()) return fail('name', 'Please enter your full name.');
    if (!regId.trim()) return fail('regid', 'Please enter your CMS ID.');
    if (!isNustEmail(cleanEmail)) return fail('email', EMAIL_ERR);
    if (password.length < 6) return fail('password', 'Password must be at least 6 characters.');

    setLoading(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      const user = cred.user;
      try { await sendEmailVerification(user); } catch (err) { console.warn('sendEmailVerification warning:', err); }

      // Students always get the student role. Staff roles are set by the owner in the console.
      const profile: UserProfile = {
        uid: user.uid,
        name: fullName.trim(),
        dept: school,
        regId: regId.trim(),
        email: cleanEmail,
        role: 'student',
        emailVerified: user.emailVerified,
      };
      try {
        await setDoc(doc(db, 'users', user.uid), profile);
      } catch (err) {
        console.warn('Could not save profile:', err);
      }
      setSuccess("Account created. We've sent a link to your NUST email. Open it to start ordering.");
      onLoginSuccess(profile);
      window.setTimeout(onClose, 2500);
    } catch (err: any) {
      if (err?.code === 'auth/email-already-in-use') { setEmailTaken(true); fail('email', 'You already have an account with this email.'); }
      else fail(null, GENERIC_ERR);
    } finally {
      setLoading(false);
    }
  };

  const loadProfile = async (user: { uid: string; emailVerified: boolean }, cleanEmail: string): Promise<UserProfile> => {
    try {
      const snap = await getDoc(doc(db, 'users', user.uid));
      if (snap.exists()) {
        const d = snap.data() as UserProfile;
        return { ...d, uid: user.uid, role: d.role === 'admin' ? 'admin' : 'student', emailVerified: user.emailVerified };
      }
    } catch (err) {
      console.warn('Could not get profile:', err);
    }
    return { uid: user.uid, name: cleanEmail.split('@')[0], dept: '', regId: '', email: cleanEmail, role: 'student', emailVerified: user.emailVerified };
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    reset();
    const cleanEmail = email.trim().toLowerCase();
    if (!isNustEmail(cleanEmail)) return fail('email', EMAIL_ERR);
    setLoading(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
      onLoginSuccess(await loadProfile(cred.user, cleanEmail));
      onClose();
    } catch (err: any) {
      if (['auth/user-not-found', 'auth/wrong-password', 'auth/invalid-credential'].includes(err?.code)) fail(null, "That email and password don't match. Try again.");
      else fail(null, GENERIC_ERR);
    } finally {
      setLoading(false);
    }
  };

  // Staff sign-in only signs in. The staff role must already exist on the user's profile (set by the owner).
  const handleStaffLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    reset();
    const cleanEmail = email.trim().toLowerCase();
    setLoading(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
      const profile = await loadProfile(cred.user, cleanEmail);
      if (profile.role !== 'admin') {
        await signOut(auth);
        fail(null, "Couldn't sign you in. Check your staff email and password.");
        return;
      }
      onLoginSuccess(profile);
      onClose();
    } catch {
      fail(null, "Couldn't sign you in. Check your staff email and password.");
    } finally {
      setLoading(false);
    }
  };

  const err = (f: string) => (fieldErr?.field === f ? fieldErr.msg : null);
  const describe = (f: string, help?: string) => [err(f) ? `${f}-err` : '', help ?? ''].filter(Boolean).join(' ') || undefined;
  const FieldError = ({ f }: { f: string }) => err(f) ? <p id={`${f}-err`} className="mt-1 text-[13px] font-semibold text-bad">{err(f)}</p> : null;

  const title = mode === 'signup' ? 'Create your account' : mode === 'admin' ? 'Cafe staff sign-in' : 'Welcome back';
  const staff = mode === 'admin';

  const passwordField = (autoComplete: string, help?: string) => (
    <div>
      <label htmlFor="pw" className={labelCls}>Password</label>
      <div className="relative">
        <input
          id="pw" type={showPw ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)}
          autoComplete={autoComplete} required aria-invalid={!!err('password')} aria-describedby={describe('password', help ? 'pw-help' : undefined)}
          className={`${inputCls} pr-12`}
        />
        <button type="button" onClick={() => setShowPw(s => !s)} aria-label={showPw ? 'Hide password' : 'Show password'} className={`absolute right-0.5 top-0.5 grid size-11 place-items-center rounded-xl text-ink-2 ${focusRing}`}>
          {showPw ? <EyeOff className="size-5" aria-hidden="true" /> : <Eye className="size-5" aria-hidden="true" />}
        </button>
      </div>
      {help && <p id="pw-help" className="mt-1 text-[13px] text-ink-2">{help}</p>}
      <FieldError f="password" />
    </div>
  );

  return (
    <Sheet open={isOpen} onClose={onClose} title={title} widthClass="md:max-w-[440px]">
      {!staff && (
        <div role="group" aria-label="Sign in or create account" className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-surface-2 p-1">
          {(['login', 'signup'] as const).map(m => (
            <button
              key={m} type="button" aria-pressed={mode === m} onClick={() => switchMode(m)}
              className={`h-11 rounded-lg text-[15px] font-semibold ${focusRing} ${mode === m ? 'bg-surface text-ink shadow-card' : 'text-ink-2'}`}
            >
              {m === 'login' ? 'Sign in' : 'Create account'}
            </button>
          ))}
        </div>
      )}
      <p className="mb-4 text-sm text-ink-2">
        {staff ? 'For Concordia staff only. Students, use the normal sign-in.' : 'Use your NUST student email.'}
      </p>
      {staff && (
        <button type="button" onClick={() => switchMode('login')} className={`${btnGhost} -ml-3 mb-2`}>← Student sign-in</button>
      )}

      {errorMessage && (
        <div role="alert" className="mb-4 flex items-start gap-2 rounded-xl bg-bad-soft p-3 text-sm font-semibold text-bad">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>
            {errorMessage}
            {emailTaken && <> <button type="button" className="underline" onClick={() => switchMode('login')}>Sign in instead</button></>}
          </span>
        </div>
      )}
      {success && (
        <div role="status" className="mb-4 flex items-start gap-2 rounded-xl bg-ok-soft p-3 text-sm font-semibold text-ok">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> {success}
        </div>
      )}

      <form onSubmit={staff ? handleStaffLogin : mode === 'signup' ? handleSignup : handleLogin} className="space-y-4" noValidate>
        {mode === 'signup' && (
          <>
            <div>
              <label htmlFor="name" className={labelCls}>Full name</label>
              <input id="name" value={fullName} onChange={e => setFullName(e.target.value)} autoComplete="name" required aria-invalid={!!err('name')} aria-describedby={describe('name')} className={inputCls} />
              <FieldError f="name" />
            </div>
            <div className="grid gap-4 min-[400px]:grid-cols-2">
              <div>
                <label htmlFor="school" className={labelCls}>School</label>
                <select id="school" value={school} onChange={e => setSchool(e.target.value)} className={inputCls}>
                  {SCHOOLS.map(([code, full]) => <option key={code} value={code}>{code} · {full}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="regid" className={labelCls}>CMS ID</label>
                <input id="regid" value={regId} onChange={e => setRegId(e.target.value)} inputMode="numeric" placeholder="e.g. 358941" required aria-invalid={!!err('regid')} aria-describedby={describe('regid')} className={inputCls} />
                <FieldError f="regid" />
              </div>
            </div>
          </>
        )}
        <div>
          <label htmlFor="email" className={labelCls}>{staff ? 'Staff email' : 'NUST email'}</label>
          <input
            id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" required
            placeholder={mode === 'signup' ? 'name.bscs26seecs@seecs.edu.pk' : undefined}
            aria-invalid={!!err('email')} aria-describedby={describe('email', staff ? undefined : 'email-help')} className={inputCls}
          />
          {!staff && <p id="email-help" className="mt-1 text-[13px] text-ink-2">Your NUST email, e.g. …@seecs.edu.pk</p>}
          <FieldError f="email" />
        </div>
        {passwordField(mode === 'signup' ? 'new-password' : 'current-password', mode === 'signup' ? 'At least 6 characters' : undefined)}

        <button type="submit" disabled={loading} className={`${btnPrimary} h-13 w-full`}>
          {loading ? (mode === 'signup' ? 'Creating your account…' : 'Signing in…') : mode === 'signup' ? 'Create account' : 'Sign in'}
        </button>
        {mode === 'signup' && <p className="text-center text-[13px] text-ink-2">We'll email you a link to confirm it's you.</p>}
      </form>

      {!staff && (
        <p className="mt-4 text-center text-sm text-ink-2">
          {mode === 'login' ? 'New here? ' : 'Already have an account? '}
          <button type="button" className={`font-semibold text-ink underline ${focusRing} rounded-sm`} onClick={() => switchMode(mode === 'login' ? 'signup' : 'login')}>
            {mode === 'login' ? 'Create an account' : 'Sign in'}
          </button>
        </p>
      )}
      {staff && (
        <button type="button" onClick={onPreviewStaff} className={`${btnSecondary} mt-4 w-full`}>Preview the staff screen (demo)</button>
      )}
    </Sheet>
  );
};
