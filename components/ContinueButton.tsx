'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabaseBrowser } from '@/lib/supabase/client';
export default function ContinueButton({ bookId, lang, chapters, label, startLabel }: { bookId: string; lang: string; chapters: { id: string; slug: string }[]; label: string; startLabel: string }) {
  const [slug, setSlug] = useState<string | null>(null);
  useEffect(() => { (async () => {
    const { data } = await supabaseBrowser().auth.getUser();
    if (data.user) { const { data: p } = await supabaseBrowser().from('reading_progress').select('chapter_id').eq('user_id', data.user.id).eq('book_id', bookId).eq('language', lang).maybeSingle();
      const hit = chapters.find((c) => c.id === p?.chapter_id); if (hit) return setSlug(hit.slug); }
    try { const s = localStorage.getItem(`progress:${bookId}:${lang}`); if (s && chapters.some((c) => c.slug === s)) setSlug(s); } catch {}
  })(); }, [bookId, lang, chapters]);
  if (!chapters.length) return null;
  return <Link className="btn btn-primary" href={`/chapter/${slug || chapters[0].slug}`}>{slug ? label : startLabel}</Link>;
}
