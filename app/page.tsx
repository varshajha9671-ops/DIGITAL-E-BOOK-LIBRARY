import Link from 'next/link';
import { supabaseServer } from '@/lib/supabase/server';
import { getLang, t } from '@/lib/i18n';
import { BOOK_SELECT } from '@/lib/books';
import BookCard from '@/components/BookCard';
import Empty from '@/components/Empty';
import ContinueRow from '@/components/ContinueRow';

export const revalidate = 60;

async function list(sb: any, opts: { lang?: string; featured?: boolean; ids?: string[]; limit?: number }) {
  let q = sb.from('books').select(BOOK_SELECT + (opts.lang ? ', lang:book_translations!inner(language)' : '')).order('created_at', { ascending: false }).limit(opts.limit ?? 4);
  if (opts.lang) q = q.eq('lang.language', opts.lang);
  if (opts.featured) q = q.eq('featured', true);
  if (opts.ids) q = q.in('id', opts.ids);
  const { data } = await q; return data || [];
}

export default async function Home() {
  const lang = getLang(); const L = t(lang); const sb = supabaseServer();
  const { data: pop } = await sb.rpc('popular_books', { p_days: 30, p_limit: 4 });
  const { data: trend } = await sb.rpc('trending', { p_days: 7, p_kind: 'story', p_limit: 4 });
  const { data: week } = await sb.rpc('trending', { p_days: 7, p_kind: null, p_limit: 1 });
  const { data: ann } = await sb.from('announcements').select('id,title,body').eq('active', true).order('created_at', { ascending: false }).limit(2);
  const { data: storyIds } = await sb.from('books').select('id').eq('kind', 'story').order('id');
  const dayN = Math.floor(Date.now() / 86400000);   // same story all day, changes daily, no fake numbers
  const sodId = storyIds?.length ? storyIds[dayN % storyIds.length].id : null;
  const { data: chs } = await sb.from('live_chapters').select('slug,title').eq('language', lang).order('created_at', { ascending: false }).limit(6);
  const [featured, editors, trending, weekBook, sod, recent, hi, en, popular, cats] = await Promise.all([
    list(sb, { featured: true }),
    sb.from('books').select(BOOK_SELECT).eq('editors_choice', true).order('created_at', { ascending: false }).limit(4).then((r: any) => r.data || []),
    trend?.length ? list(sb, { ids: trend.map((p: any) => p.book_id) }) : Promise.resolve([]),
    week?.length ? list(sb, { ids: [week[0].book_id], limit: 1 }) : Promise.resolve([]),
    sodId ? list(sb, { ids: [sodId], limit: 1 }) : Promise.resolve([]),
    list(sb, { limit: 8 }), list(sb, { lang: 'hi' }), list(sb, { lang: 'en' }),
    pop?.length ? list(sb, { ids: pop.map((p: any) => p.book_id) }) : Promise.resolve([]),
    sb.from('categories').select('slug,name_en,name_hi').order('sort_order').then((r: any) => r.data || []),
  ]);
  const empty = !recent.length;
  const Section = ({ title, items, href }: any) => items.length ? (
    <section className="mt-12" aria-labelledby={title}>
      <div className="flex items-baseline justify-between mb-4">
        <h2 id={title} className="text-2xl font-bold">{title}</h2>
        <Link href={href} className="text-sm font-semibold text-accent">{L.viewAll}</Link>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">{items.map((b: any) => <BookCard key={b.id} book={b} lang={lang} />)}</div>
    </section>) : null;

  return (<>
    <section className="py-8">
      <h1 className="font-read text-4xl md:text-5xl font-bold max-w-2xl leading-tight">
        {lang === 'hi' ? 'कहानियाँ और पुस्तकें, हिंदी और अंग्रेज़ी में' : 'Stories and books in Hindi and English'}
      </h1>
      <form action="/library" className="mt-6 flex gap-2 max-w-xl" role="search">
        <label htmlFor="q" className="sr-only">{L.search}</label>
        <input id="q" name="q" className="input" placeholder={L.search} />
        <button className="btn btn-primary">{lang === 'hi' ? 'खोजें' : 'Search'}</button>
      </form>
    </section>
    {ann?.map((a: any) => <div key={a.id} role="status" className="rounded-xl border border-gold p-3 mb-4"><strong>{a.title}</strong>{a.body && <span> — {a.body}</span>}</div>)}
    <ContinueRow title={lang === 'hi' ? 'पढ़ना जारी रखें' : 'Continue reading'} />
    {empty && <Empty title={L.noBooks} hint={L.noBooksHint} />}
    <Section title={lang === 'hi' ? 'आज की कहानी' : 'Story of the day'} items={sod} href="/library?kind=story" />
    <Section title={lang === 'hi' ? 'सप्ताह की पुस्तक' : 'Book of the week'} items={weekBook} href="/library?sort=popular" />
    <Section title={L.featured} items={featured} href="/library?featured=1" />
    <Section title={lang === 'hi' ? 'संपादक की पसंद' : "Editor's choice"} items={editors} href="/library?editors=1" />
    <Section title={lang === 'hi' ? 'ट्रेंडिंग कहानियाँ' : 'Trending stories'} items={trending} href="/library?kind=story&sort=popular" />
    <Section title={L.popular} items={popular} href="/library?sort=popular" />
    <Section title={L.latestHi} items={hi} href="/library?lang=hi" />
    <Section title={L.latestEn} items={en} href="/library?lang=en" />
    <Section title={L.latest} items={recent} href="/library" />
    {chs?.length ? <section className="mt-12"><h2 className="text-2xl font-bold mb-3">{lang === 'hi' ? 'हाल में जुड़े अध्याय' : 'Recently added chapters'}</h2><ul className="grid sm:grid-cols-2 gap-2">{chs.map((c: any) => <li key={c.slug}><Link className="underline" href={`/chapter/${c.slug}`}>{c.title}</Link></li>)}</ul></section> : null}
    <section id="categories" className="mt-12">
      <h2 className="text-2xl font-bold mb-4">{L.categories}</h2>
      <ul className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {cats.map((c: any) => (
          <li key={c.slug}><Link href={`/library?category=${c.slug}`} className="block rounded-xl border border-line bg-card p-4 font-semibold hover:border-accent">
            {lang === 'hi' ? c.name_hi || c.name_en : c.name_en}</Link></li>))}
      </ul>
    </section>
  </>);
}
