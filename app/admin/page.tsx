import { getAdmin } from '@/lib/admin';
export const dynamic = 'force-dynamic';

export default async function Dashboard() {
  const { sb } = await getAdmin();
  const { data: s } = await sb.rpc('admin_stats');
  const { data: recent } = await sb.from('books').select('id,created_at,status,book_translations(title,language)').order('created_at', { ascending: false }).limit(5);
  const cards = [['Published books', s?.books_published], ['Drafts', s?.books_draft], ['Registered readers', s?.readers],
    ['Total book views', s?.views_total], ['Hindi views', s?.views_hi], ['English views', s?.views_en],
    ['Reviews waiting', s?.pending_reviews], ['Open reports', s?.open_reports]];
  return (<div className="space-y-10">
    <h1 className="text-3xl font-bold">Dashboard</h1>
    <p className="text-sm opacity-70">All numbers are real counts from your database. “Readers” counts people who created an account; visitors who read without signing in are counted in views only.</p>
    <dl className="grid grid-cols-2 md:grid-cols-4 gap-4">{cards.map(([k, v]) => (
      <div key={k as string} className="rounded-xl border border-line bg-card p-4"><dt className="text-sm opacity-70">{k}</dt><dd className="text-3xl font-bold">{v ?? 0}</dd></div>))}</dl>
    <section><h2 className="text-xl font-bold mb-2">Most viewed books</h2>
      {s?.top_books?.length ? <ol className="list-decimal pl-5">{s.top_books.map((b: any) => <li key={b.title}>{b.title} — {b.views}</li>)}</ol> : <p className="opacity-70">No views recorded yet.</p>}</section>
    <section><h2 className="text-xl font-bold mb-2">Recently uploaded</h2>
      {recent?.length ? <ul className="space-y-1">{recent.map((b: any) => <li key={b.id}>{b.book_translations?.[0]?.title ?? '(untitled)'} <span className="opacity-60">· {b.status}</span></li>)}</ul> : <p className="opacity-70">Nothing uploaded yet.</p>}</section>
  </div>);
}
