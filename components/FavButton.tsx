'use client';
import { useEffect, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';
// Logged-in readers: saved in their account. Visitors: saved in this browser only.
export default function FavButton({ bookId }: { bookId: string }) {
  const sb = supabaseBrowser(); const [on, setOn] = useState(false); const [uid, setUid] = useState<string | null>(null);
  useEffect(() => { sb.auth.getUser().then(async ({ data }) => { const u = data.user?.id ?? null; setUid(u);
    if (u) { const { data: f } = await sb.from('favorites').select('book_id').eq('user_id', u).eq('book_id', bookId); setOn(!!f?.length); }
    else try { setOn((JSON.parse(localStorage.getItem('favorites') || '[]') as string[]).includes(bookId)); } catch {} });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookId]);
  async function toggle() {
    if (uid) { if (on) await sb.from('favorites').delete().eq('user_id', uid).eq('book_id', bookId); else await sb.from('favorites').insert({ user_id: uid, book_id: bookId }); }
    else { let l: string[] = []; try { l = JSON.parse(localStorage.getItem('favorites') || '[]'); } catch {} l = on ? l.filter((x) => x !== bookId) : [...l, bookId]; try { localStorage.setItem('favorites', JSON.stringify(l)); } catch {} }
    setOn(!on);
  }
  return <button className="btn btn-ghost" aria-pressed={on} onClick={toggle}>{on ? '♥ Saved' : '♡ Save to favourites'}</button>;
}
