import Link from 'next/link';
import { supabaseServer } from '@/lib/supabase/server';
import { getLang, t } from '@/lib/i18n';
import { BOOK_SELECT } from '@/lib/books';
import BookCard from '@/components/BookCard';
import Empty from '@/components/Empty';

export const metadata = { title: 'All books', description: 'Browse Hindi and English books and stories.' };
type SP = { kind?: string; sub?: string; author?: string; since?: string; editors?: string; q?: string; lang?: string; category?: string; featured?: string; length?: string; sort?: string };

export default async function Library({ searchParams }: { searchParams: SP }) {
  const ui = getLang(); const L = t(ui); const sb = supabaseServer();
  const sp = searchParams;
  const { data: cats } = await sb.from('categories').select('id,slug,name_en,name_hi').order('sort_order');
  const { data: subs } = await sb.from('subcategories').select('id,name_en,name_hi,categories(name_en)').order('sort_order');
  const { data: authors } = await sb.from('authors').select('id,name_en,name_hi').order('name_en');

  let q = sb.from('books').select(BOOK_SELECT + ', f:book_translations!inner(language,title,description)').order('created_at', { ascending: false }).limit(60);
  if (sp.lang === 'hi' || sp.lang === 'en') q = q.eq('f.language', sp.lang);
  if (sp.q) { const s = sp.q.replace(/[%,()]/g, ' ').trim(); q = q.or(`title.ilike.%${s}%,description.ilike.%${s}%`, { referencedTable: 'f' }); }
  if (sp.featured) q = q.eq('featured', true);
  if (sp.editors) q = q.eq('editors_choice', true);
  if (sp.kind === 'story' || sp.kind === 'pdf') q = q.eq('kind', sp.kind);
  if (sp.author) q = q.eq('author_id', sp.author);
  if (sp.since && /^\d{4}-\d{2}-\d{2}$/.test(sp.since)) q = q.gte('published_on', sp.since);
  if (sp.sub) { const { data: bs } = await sb.from('book_subcategories').select('book_id').eq('subcategory_id', sp.sub); q = q.in('id', (bs || []).map((x: any) => x.book_id)); }
  if (sp.length === 'short') q = q.lt('est_minutes', 30);
  if (sp.length === 'long') q = q.gte('est_minutes', 30);
  if (sp.category) {
    const cat = cats?.find((c: any) => c.slug === sp.category);
    const { data: bc } = await sb.from('book_categories').select('book_id').eq('category_id', cat?.id ?? '00000000-0000-0000-0000-000000000000');
    q = q.in('id', (bc || []).map((x: any) => x.book_id));
  }
  let { data: books } = await q; books = books || [];
  if (sp.sort === 'popular') {
    const { data: pop } = await sb.rpc('popular_books', { p_days: 365, p_limit: 200 });
    const rank = new Map((pop || []).map((p: any, i: number) => [p.book_id, i]));
    books = books.filter((b: any) => rank.has(b.id)).sort((a: any, b: any) => rank.get(a.id)! - rank.get(b.id)!);
  }

  return (
    <div className="grid md:grid-cols-[240px_1fr] gap-8">
      <form className="space-y-4" role="search" aria-label={L.filters}>
        <div><label className="label" htmlFor="q">{L.search}</label><input id="q" name="q" defaultValue={sp.q} className="input" /></div>
        <div><label className="label" htmlFor="lang">{L.language}</label>
          <select id="lang" name="lang" defaultValue={sp.lang || ''} className="input">
            <option value="">{L.allLang}</option><option value="hi">{L.hindi}</option><option value="en">{L.english}</option></select></div>
        <div><label className="label" htmlFor="category">{L.category}</label>
          <select id="category" name="category" defaultValue={sp.category || ''} className="input">
            <option value="">—</option>{(cats || []).map((c: any) => <option key={c.slug} value={c.slug}>{ui === 'hi' ? c.name_hi || c.name_en : c.name_en}</option>)}</select></div>
        <div><label className="label" htmlFor="sub">{ui === 'hi' ? 'उप-श्रेणी' : 'Subcategory'}</label>
          <select id="sub" name="sub" defaultValue={sp.sub || ''} className="input"><option value="">—</option>{(subs || []).map((c: any) => <option key={c.id} value={c.id}>{c.categories?.name_en} › {ui === 'hi' ? c.name_hi || c.name_en : c.name_en}</option>)}</select></div>
        <div><label className="label" htmlFor="author">{ui === 'hi' ? 'लेखक' : 'Author'}</label>
          <select id="author" name="author" defaultValue={sp.author || ''} className="input"><option value="">—</option>{(authors || []).map((a: any) => <option key={a.id} value={a.id}>{ui === 'hi' ? a.name_hi || a.name_en : a.name_en || a.name_hi}</option>)}</select></div>
        <div><label className="label" htmlFor="kind">{ui === 'hi' ? 'प्रकार' : 'Format'}</label>
          <select id="kind" name="kind" defaultValue={sp.kind || ''} className="input"><option value="">—</option><option value="story">{ui === 'hi' ? 'कहानियाँ (अध्याय)' : 'Stories (chapters)'}</option><option value="pdf">PDF</option></select></div>
        <div><label className="label" htmlFor="since">{ui === 'hi' ? 'इस तिथि के बाद प्रकाशित' : 'Published since'}</label><input id="since" type="date" name="since" defaultValue={sp.since} className="input" /></div>
        <div><label className="label" htmlFor="length">{L.sort}</label>
          <select id="length" name="length" defaultValue={sp.length || ''} className="input">
            <option value="">—</option><option value="short">{L.short}</option><option value="long">{L.long}</option></select></div>
        <div><label className="label" htmlFor="sort">{L.sort}</label>
          <select id="sort" name="sort" defaultValue={sp.sort || ''} className="input">
            <option value="">{L.newest}</option><option value="popular">{L.popular}</option></select></div>
        <label className="flex items-center gap-2"><input type="checkbox" name="featured" value="1" defaultChecked={!!sp.featured} /> {L.featured}</label>
        <div className="flex gap-2"><button className="btn btn-primary">{L.apply}</button><Link href="/library" className="btn btn-ghost">{L.clear}</Link></div>
      </form>
      <section aria-live="polite">
        <h1 className="text-3xl font-bold mb-6">{L.library}</h1>
        {books.length ? <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">{books.map((b: any) => <BookCard key={b.id} book={b} lang={ui} />)}</div>
          : <Empty title={L.noBooks} />}
      </section>
    </div>
  );
}
