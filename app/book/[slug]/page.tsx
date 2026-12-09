import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { supabaseServer } from '@/lib/supabase/server';
import { getLang, t } from '@/lib/i18n';
import { BOOK_SELECT, fileUrl } from '@/lib/books';
import BookCard from '@/components/BookCard';
import RecordView from '@/components/RecordView';
import FavButton from '@/components/FavButton';
import LikeButton from '@/components/likebutton';
import ContinueButton from '@/components/ContinueButton';
import ReviewForm from '@/components/ReviewForm';
import ReportButton from '@/components/ReportButton';
import Link2 from 'next/link';

async function load(slug: string) {
  const sb = supabaseServer();
  const { data: tr } = await sb.from('book_translations').select('*').eq('slug', slug).maybeSingle();
  if (!tr) return null;
  const { data: book } = await sb.from('books').select(BOOK_SELECT).eq('id', tr.book_id).maybeSingle();
  return book ? { sb, tr, book } : null;
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const d = await load(params.slug); if (!d) return {};
  const img = fileUrl('covers', d.book.cover_path);
  return { title: d.tr.title, description: (d.tr.description || '').slice(0, 160),
    alternates: { canonical: `/book/${d.tr.slug}` },
    openGraph: { title: d.tr.title, description: (d.tr.description || '').slice(0, 160), images: img ? [img] : [], type: 'book' } };
}

export default async function BookPage({ params }: { params: { slug: string } }) {
  const ui = getLang(); const L = t(ui);
  const d = await load(params.slug); if (!d) notFound();
  const { sb, tr, book } = d;
  const other = book.book_translations.find((x: any) => x.language !== tr.language);
  const catIds = (book.book_categories || []).map((c: any) => c.categories?.slug).filter(Boolean);
  let related: any[] = [];
  if (catIds.length) {
    const { data: cs } = await sb.from('categories').select('id').in('slug', catIds);
    const { data: bc } = await sb.from('book_categories').select('book_id').in('category_id', (cs || []).map((c: any) => c.id)).neq('book_id', book.id).limit(4);
    if (bc?.length) { const r = await sb.from('books').select(BOOK_SELECT).in('id', bc.map((x: any) => x.book_id)); related = r.data || []; }
  }
  let chapters: any[] = [];
  if (book.kind === 'story') {
    const { data: st } = await sb.from('stories').select('id').eq('book_id', book.id).maybeSingle();
    if (st) { const r = await sb.from('live_chapters').select('id,slug,title,position').eq('story_id', st.id).eq('language', tr.language).order('position'); chapters = r.data || []; }
  }
  const { data: reviews } = await sb.from('reviews').select('rating,body,created_at').eq('book_id', book.id).eq('status', 'approved').order('created_at', { ascending: false }).limit(20);
  const avg = reviews?.length ? (reviews.reduce((a: number, r: any) => a + r.rating, 0) / reviews.length).toFixed(1) : null;
  const author = book.authors ? (tr.language === 'hi' ? book.authors.name_hi || book.authors.name_en : book.authors.name_en || book.authors.name_hi) : book.author_name;
  const cover = fileUrl('covers', book.cover_path);
  const ld = { '@context': 'https://schema.org', '@type': 'Book', name: tr.title, inLanguage: tr.language,
    description: tr.description, author: author ? { '@type': 'Person', name: author } : undefined, image: cover || undefined,
    datePublished: book.published_on || undefined };
  return (<>
    <RecordView bookId={book.id} lang={tr.language} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
    <div className="grid md:grid-cols-[280px_1fr] gap-8">
      <div className="aspect-[3/4] rounded-xl overflow-hidden bg-line/40 border border-line">
        {cover && /* eslint-disable-next-line @next/next/no-img-element */ <img src={cover} alt={`Cover of ${tr.title}`} className="w-full h-full object-cover" />}
      </div>
      <div className="space-y-4" lang={tr.language}>
        <h1 className="font-read text-4xl font-bold leading-tight">{tr.title}</h1>
        {author && <p>{L.by} {book.authors ? <Link2 href={`/author/${book.authors.slug}`} className="underline">{author}</Link2> : author}</p>}
        <p className="text-sm opacity-70">{tr.language === 'hi' ? L.hindi : L.english}{tr.page_count ? ` · ${tr.page_count} ${L.pages}` : ''}{book.est_minutes ? ` · ${book.est_minutes} min read` : ''}{avg ? ` · ★ ${avg} (${reviews!.length})` : ''}</p>
        {book.content_warning && <p className="rounded-lg border border-gold p-3 text-sm"><strong>{L.warning}:</strong> {book.content_warning}</p>}
        {tr.description && <p className="font-read text-lg whitespace-pre-line max-w-prose">{tr.description}</p>}
        <div className="flex flex-wrap gap-3 pt-2">
          {book.kind === 'story' && <ContinueButton bookId={book.id} lang={tr.language} chapters={chapters} label={ui === 'hi' ? 'पढ़ना जारी रखें' : 'Continue reading'} startLabel={ui === 'hi' ? 'पढ़ना शुरू करें' : 'Start reading'} />}
          <FavButton bookId={book.id} />
          <LikeButton bookId={book.id} />
          {tr.pdf_path && <Link href={`/read/${tr.slug}`} className="btn btn-primary">{L.readNow}</Link>}
          {tr.pdf_path && book.allow_download && <a className="btn btn-ghost" href={fileUrl('pdfs', tr.pdf_path)!} download>{L.download}</a>}
          {other ? <Link href={`/book/${other.slug}`} className="btn btn-ghost">{L.switchLang}: {other.language === 'hi' ? L.hindi : L.english}</Link>
            : <span className="text-sm opacity-70 self-center">{L.noTranslation}</span>}
          <a className="btn btn-ghost" href={`https://wa.me/?text=${encodeURIComponent(tr.title + ' ' + (process.env.NEXT_PUBLIC_SITE_URL || '') + '/book/' + tr.slug)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
        </div>
      </div>
    </div>
    {book.kind === 'story' && <section className="mt-10 max-w-prose" aria-labelledby="toc"><h2 id="toc" className="text-2xl font-bold mb-3">{ui === 'hi' ? 'अनुक्रमणिका' : 'Table of contents'}</h2>
      {chapters.length ? <ol className="list-decimal pl-6 space-y-1 font-read text-lg">{chapters.map((c) => <li key={c.id}><Link href={`/chapter/${c.slug}`} className="underline">{c.title}</Link></li>)}</ol> : <p className="opacity-70">No chapters are published in this language yet.</p>}</section>}
    <section className="mt-10 space-y-4 max-w-prose"><h2 className="text-2xl font-bold">Reviews</h2>
      {reviews?.length ? <ul className="space-y-3">{reviews.map((r: any, i: number) => <li key={i} className="border-b border-line pb-3"><p>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</p>{r.body && <p>{r.body}</p>}</li>)}</ul> : <p className="opacity-70">No reviews yet.</p>}
      <ReviewForm bookId={book.id} /><ReportButton bookId={book.id} pdf={!!tr.pdf_path} /></section>
    {related.length > 0 && <section className="mt-12"><h2 className="text-2xl font-bold mb-4">{ui === 'hi' ? 'मिलती-जुलती पुस्तकें' : 'Related books'}</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">{related.map((b) => <BookCard key={b.id} book={b} lang={ui} />)}</div></section>}
  </>);
}
