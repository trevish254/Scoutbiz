'use client';

import { FormEvent, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import './auth.css';

export default function AuthPage() {
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

  useEffect(() => {
    if (!configured) return;
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) localStorage.setItem('scout_user', JSON.stringify({ email: data.user.email || '', name: data.user.user_metadata?.full_name || data.user.user_metadata?.name || (data.user.email || 'Scout User').split('@')[0] }));
    });
  }, [configured]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!configured) {
      setMessage('Supabase is not configured yet. Add the two NEXT_PUBLIC_SUPABASE values to .env.local and restart the dev server.');
      return;
    }
    setBusy(true);
    setMessage('');
    const supabase = createClient();
    const result = mode === 'sign-in'
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/auth`, data: { onboarding_completed: false } } });
    if (result.error) setMessage(result.error.message);
    else if (mode === 'sign-up') {
      if (result.data.user) localStorage.setItem('scout_user', JSON.stringify({ email: result.data.user.email || email, name: result.data.user.user_metadata?.full_name || result.data.user.user_metadata?.name || (result.data.user.email || email).split('@')[0] }));
      if (result.data.session) window.location.assign('/scout-ui/scout_onboarding/code.html');
      else setMessage('Check your email to confirm your Scout account. Then sign in to begin onboarding.');
    } else if (result.data.user?.user_metadata?.onboarding_completed === false) {
      localStorage.setItem('scout_user', JSON.stringify({ email: result.data.user.email || email, name: result.data.user.user_metadata?.full_name || result.data.user.user_metadata?.name || (result.data.user.email || email).split('@')[0] }));
      window.location.assign('/scout-ui/scout_onboarding/code.html');
    } else { localStorage.setItem('scout_user', JSON.stringify({ email: result.data.user?.email || email, name: result.data.user?.user_metadata?.full_name || result.data.user?.user_metadata?.name || (result.data.user?.email || email).split('@')[0] })); window.location.assign('/scout'); }
    setBusy(false);
  }

  return <main className="auth-page"><section className="auth-card"><div className="auth-mark">◎</div><p className="auth-kicker">SCOUT WORKSPACE</p><h1>{mode === 'sign-in' ? 'Welcome back.' : 'Create your Scout account.'}</h1><p className="auth-copy">{mode === 'sign-in' ? 'Sign in to continue to your workspace.' : 'Set up your workspace and start moving with clarity.'}</p><form onSubmit={submit}><label>Email<input type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" placeholder="you@company.com" /></label><label>Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'} placeholder="••••••••" /></label><button className="auth-submit" disabled={busy}>{busy ? 'Working…' : mode === 'sign-in' ? 'Sign in' : 'Create account'}</button></form>{message && <p className="auth-message">{message}</p>}<button className="auth-switch" onClick={() => { setMode(mode === 'sign-in' ? 'sign-up' : 'sign-in'); setMessage(''); }}>{mode === 'sign-in' ? 'New to Scout? Create an account' : 'Already have an account? Sign in'}</button></section></main>;
}
