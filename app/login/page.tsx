'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase/client';

export default function Login() {
  const sb = supabaseBrowser(); const router = useRouter();
  const [mode, setMode] = useState<'in' | 'up' | 'reset'>('in');
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null); const [busy, setBusy] = useState(false);
  async function loginWithGoogle() {
    await sb.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(null);
    try {
      if (mode === 'in') {
        const { error } = await sb.auth.signInWithPassword({ email, password }); if (error) throw error;
        const next = new URLSearchParams(location.search).get('next'); router.push(next && next.startsWith('/') ? next : '/'); router.refresh();
      } else if (mode === 'up') {
        const { error } = await sb.auth.signUp({ email, password, options: { emailRedirectTo: location.origin } }); if (error) throw error;
        setMsg({ ok: true, text: 'Account created. Check your email to confirm it, then sign in.' });
      } else {
        const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + '/login' }); if (error) throw error;
        setMsg({ ok: true, text: 'If this email exists, a reset link has been sent.' });
      }
    } catch (err: any) { setMsg({ ok: false, text: err.message || 'Something went wrong. Please try again.' }); }
    setBusy(false);
  }
  return (
    <form onSubmit={submit} className="max-w-sm mx-auto space-y-4">
        <button type="button" onClick={loginWithGoogle} className="w-full py-2 border rounded mb-3">
    Google se Login Karo
  </button>
      <h1 className="text-3xl font-bold">{mode === 'in' ? 'Sign in' : mode === 'up' ? 'Create reader account' : 'Reset password'}</h1>
      <div><label className="label" htmlFor="email">Email</label><input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input" /></div>
      {mode !== 'reset' && <div><label className="label" htmlFor="pw">Password</label>
        <input id="pw" type="password" required minLength={8} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} className="input" /></div>}
      {msg && <p role="alert" className={msg.ok ? 'text-accent' : 'text-red-600'}>{msg.text}</p>}
      <button className="btn btn-primary w-full" disabled={busy}>{busy ? 'Please wait…' : mode === 'in' ? 'Sign in' : mode === 'up' ? 'Create account' : 'Send reset link'}</button>
      <div className="flex justify-between text-sm">
        <button type="button" className="underline" onClick={() => setMode(mode === 'in' ? 'up' : 'in')}>{mode === 'in' ? 'Create account' : 'Back to sign in'}</button>
        {mode === 'in' && <button type="button" className="underline" onClick={() => setMode('reset')}>Forgot password?</button>}
      </div>
    </form>
  );
}
