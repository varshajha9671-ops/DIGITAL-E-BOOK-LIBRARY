'use client';
import { useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';
export default function Contact() {
  const [m, setM] = useState<{ ok: boolean; t: string } | null>(null); const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const fd = new FormData(e.currentTarget);
    if (fd.get('website')) return; // honeypot: bots fill this hidden field
    setBusy(true);
    const { error } = await supabaseBrowser().from('contact_messages').insert({ name: String(fd.get('name')).slice(0, 100), email: String(fd.get('email')).slice(0, 200), message: String(fd.get('message')).slice(0, 4000) });
    setM(error ? { ok: false, t: 'Could not send your message. Please try again.' } : { ok: true, t: 'Thank you. Your message was sent.' });
    if (!error) (e.target as HTMLFormElement).reset(); setBusy(false);
  }
  return (<form onSubmit={submit} className="max-w-lg space-y-4"><h1 className="text-3xl font-bold">Contact us</h1>
    <div><label className="label" htmlFor="n">Name</label><input id="n" name="name" className="input" /></div>
    <div><label className="label" htmlFor="e">Email</label><input id="e" name="email" type="email" required className="input" /></div>
    <div><label className="label" htmlFor="m">Message</label><textarea id="m" name="message" required rows={5} maxLength={4000} className="input" /></div>
    <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
    {m && <p role="alert" className={m.ok ? 'text-accent' : 'text-red-600'}>{m.t}</p>}
    <button className="btn btn-primary" disabled={busy}>Send message</button></form>);
}
