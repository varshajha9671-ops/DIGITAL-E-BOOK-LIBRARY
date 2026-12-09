'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabaseBrowser } from '@/lib/supabase/client';
// "Continue Reading": last chapter per story, read from this browser (and shown only if it exists).
export default function ContinueRow({ title }: { title: string }) {
  const [items, setItems] = useState<{ slug: string; title: string }[]>([]);
  useEffect(() => { (async () => {
    const slugs: string[] = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i)!; if (k.startsWith('progress:')) slugs.push(localStorage.getItem(k)!); } } catch {}
    if (!slugs.length) return;
    const { data } = await supabaseBrowser().from('chapter_translations').select('slug,title').in('slug', slugs.slice(0, 8)); setItems(data || []);
  })(); }, []);
  if (!items.length) return null;
  return <section className="mt-10" aria-labelledby="cont"><h2 id="cont" className="text-2xl font-bold mb-3">{title}</h2><ul className="flex flex-wrap gap-3">{items.slice(0, 4).map((c) => <li key={c.slug}><Link className="btn btn-ghost" href={`/chapter/${c.slug}`}>{c.title}</Link></li>)}</ul></section>;
}
