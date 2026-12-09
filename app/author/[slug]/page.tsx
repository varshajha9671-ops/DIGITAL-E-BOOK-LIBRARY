import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { supabaseServer } from '@/lib/supabase/server';
import { getLang, t } from '@/lib/i18n';
import { BOOK_SELECT, fileUrl } from '@/lib/books';
import BookCard from '@/components/BookCard';

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const { data: a } = await supabaseServer().from('authors').select('name_en,name_hi,bio_en').eq('slug', params.slug).maybeSingle();
  return a ? { title: a.name_en || a.name_hi, description: (a.bio_en || '').slice(0, 155) } : {};
}
export default async function Author({ params }: { params: { slug: string } }) {
  const lang = getLang(); const L = t(lang); const sb = supabaseServer();
  const { data: a } = await sb.from('authors').select('*').eq('slug', params.slug).maybeSingle(); if (!a) notFound();
  const { data: books } = await sb.from('books').select(BOOK_SELECT).eq('author_id', a.id).order('created_at', { ascending: false });
  const stories = (books || []).filter((b: any) => b.kind === 'story'), pdfs = (books || []).filter((b: any) => b.kind !== 'story');
  const ids = stories.map((s: any) => s.id);
  let chapterCount = 0;
  if (ids.length) { const { data: st } = await sb.from('stories').select('id').in('book_id', ids);
    if (st?.length) { const { count } = await sb.from('live_chapters').select('id', { count: 'exact', head: true }).in('story_id', st.map((x: any) => x.id)).eq('language', 'en'); const c2 = await sb.from('live_chapters').select('id', { count: 'exact', head: true }).in('story_id', st.map((x: any) => x.id)).eq('language', 'hi'); chapterCount = Math.max(count || 0, c2.count || 0); } }
  const name = lang === 'hi' ? a.name_hi || a.name_en : a.name_en || a.name_hi; const bio = lang === 'hi' ? a.bio_hi || a.bio_en : a.bio_en || a.bio_hi; const photo = fileUrl('author-photos', a.photo_path);
  const links = Object.entries(a.social || {}).filter(([, v]) => typeof v === 'string' && /^https?:\/\//.test(v as string));
  return (<div className="space-y-10">
    <div className="flex flex-col sm:flex-row gap-6 items-start">
      {photo && /* eslint-disable-next-line @next/next/no-img-element */ <img src={photo} alt={name} className="w-40 h-40 rounded-full object-cover border border-line" />}
      <div className="space-y-2"><h1 className="text-4xl font-bold">{name}{a.verified && <span className="ml-2 text-sm font-semibold text-accent" title="Verified by the administrator">✓ Verified</span>}</h1>
        {bio && <p className="font-read text-lg max-w-prose whitespace-pre-line">{bio}</p>}
        <p className="text-sm opacity-70">{pdfs.length} books · {stories.length} stories · {chapterCount} published chapters</p>
        {links.length > 0 && <p className="flex gap-3">{links.map(([k, v]) => <a key={k} href={v as string} rel="noopener noreferrer nofollow" target="_blank" className="underline capitalize">{k}</a>)}</p>}</div></div>
    {[['Books', pdfs], ['Stories', stories]].map(([title, items]: any) => items.length > 0 && <section key={title}><h2 className="text-2xl font-bold mb-4">{title}</h2><div className="grid grid-cols-2 md:grid-cols-4 gap-4">{items.map((b: any) => <BookCard key={b.id} book={b} lang={lang} />)}</div></section>)}
    {!books?.length && <p className="opacity-70">{L.noBooks}</p>}
  </div>);
}
