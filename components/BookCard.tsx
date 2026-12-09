import Link from 'next/link';
import { fileUrl, pickTr } from '@/lib/books';
import { t, type Lang } from '@/lib/i18n';

export default function BookCard({ book, lang }: { book: any; lang: Lang }) {
  const L = t(lang); const tr = pickTr(book, lang); if (!tr) return null;
  const cover = fileUrl('covers', book.cover_path);
  const author = book.authors ? (lang === 'hi' ? book.authors.name_hi || book.authors.name_en : book.authors.name_en || book.authors.name_hi) : book.author_name;
  const cats = (book.book_categories || []).map((c: any) => c.categories).filter(Boolean);
  const langs = (book.book_translations || []).map((x: any) => x.language);
  return (
    <article className="rounded-xl border border-line bg-card transition-all duration-500 hover:-translate-y-2 hover:scale-[1.03] hover:shadow-[0_20px_50px_rgba(147,197,253,0.4)] hover:border-blue-300 overflow-hidden flex flex-col">
      <Link href={`/book/${tr.slug}`} className="block aspect-[3/4] bg-line/40">
        {cover && /* eslint-disable-next-line @next/next/no-img-element */
          <img src={cover} alt={`Cover of ${tr.title}`} loading="lazy" className="w-full h-full object-cover" />}
      </Link>
      <div className="p-4 flex flex-col gap-2 flex-1">
        <div className="flex gap-2 text-xs">
          {langs.map((l: string) => <span key={l} className="rounded border border-line px-1.5 py-0.5">{l === 'hi' ? L.hindi : L.english}</span>)}
          {cats[0] && <span className="text-accent font-semibold">{lang === 'hi' ? cats[0].name_hi || cats[0].name_en : cats[0].name_en}</span>}
        </div>
        <h3 className="font-read text-lg font-semibold leading-snug"><Link href={`/book/${tr.slug}`}>{tr.title}</Link></h3>
        {author && <p className="text-sm opacity-80">{L.by} {author}</p>}
        {tr.description && <p className="text-sm opacity-80 line-clamp-3">{tr.description}</p>}
        <p className="text-xs opacity-60 mt-auto">{book.published_on || String(book.created_at).slice(0, 10)}</p>
        <Link href={`/read/${tr.slug}`} className="btn btn-primary mt-1">{L.readNow}</Link>
      </div>
    </article>
  );
}
