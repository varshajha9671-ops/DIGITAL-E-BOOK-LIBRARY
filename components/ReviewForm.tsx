'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabaseBrowser } from '@/lib/supabase/client';
export default function ReviewForm({ bookId }: { bookId: string }) {
  const sb = supabaseBrowser(); const [uid, setUid] = useState<string | null | undefined>(undefined); const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => { sb.auth.getUser().then(({ data }) => setUid(data.user?.id ?? null)); }, [sb]);
  if (uid === undefined) return null;
  if (!uid) return <p><Link href="/login" className="underline">Sign in</Link> to write a review.</p>;
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const fd = new FormData(e.currentTarget);
    const { error } = await sb.from('reviews').insert({ book_id: bookId, user_id: uid, rating: +String(fd.get('rating')), body: String(fd.get('body') || '').slice(0, 2000) || null });
    setMsg(error ? (error.code === '23505' ? 'You have already reviewed this book.' : 'Could not save your review.') : 'Thank you. Your review will appear after the administrator approves it.');
  }
  return (<form onSubmit={submit} className="space-y-3 max-w-md"><h3 className="font-bold">Write a review</h3>
    <div><label className="label" htmlFor="rt">Rating</label><select id="rt" name="rating" className="input" defaultValue="5">{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} / 5</option>)}</select></div>
    <div><label className="label" htmlFor="rb">Your review (optional)</label><textarea id="rb" name="body" rows={3} maxLength={2000} className="input" /></div>
    {msg && <p role="status">{msg}</p>}<button className="btn btn-primary">Submit review</button></form>);
}
