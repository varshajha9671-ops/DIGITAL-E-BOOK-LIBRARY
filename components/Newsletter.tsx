'use client';
import { useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';
export default function Newsletter({ lang }: { lang: string }) {
  const [m, setM] = useState<string | null>(null);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();const form = e.currentTarget; const fd = new FormData(e.currentTarget); if (fd.get('website')) return;
    const { error } = await supabaseBrowser().from('newsletter_subscribers').insert({ email: String(fd.get('email')).trim().toLowerCase().slice(0, 200) });
    setM(error ? (error.code === '23505' ? (lang === 'hi' ? 'यह ईमेल पहले से जुड़ा है।' : 'This email is already on the list.') : (lang === 'hi' ? 'सहेजा नहीं जा सका।' : 'Could not subscribe. Please try again.')) : (lang === 'hi' ? 'धन्यवाद! आप सूची में जुड़ गए।' : 'Thank you! You are on the list.'));
if (!error) form.reset();
  }
  return (<form onSubmit={submit} className="flex flex-wrap items-center gap-2 sm:ml-auto"><label htmlFor="nl" className="sr-only">Email</label>
    <input id="nl" name="email" type="email" required placeholder={lang === 'hi' ? 'न्यूज़लेटर के लिए ईमेल' : 'Email for the newsletter'} className="input !w-56 !py-1" />
    <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" /><button className="btn btn-ghost !py-1">{lang === 'hi' ? 'जुड़ें' : 'Subscribe'}</button><span role="status">{m}</span></form>);
}
