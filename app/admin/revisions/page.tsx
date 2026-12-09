import Link from 'next/link';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { getAdmin } from '@/lib/admin';
export const dynamic = 'force-dynamic';
const ALLOWED = ['books', 'book_translations', 'chapters', 'chapter_translations'];
async function restore(fd: FormData) {
  'use server'; const { sb, isAdmin } = await getAdmin(); if (!isAdmin) throw new Error('forbidden');
  const { error } = await sb.rpc('restore_revision', { p_id: String(fd.get('rev')) }); if (error) throw error;
  revalidatePath('/', 'layout'); redirect(String(fd.get('back') || '/admin'));
}
export default async function Revisions({ searchParams }: { searchParams: { table?: string; id?: string; back?: string } }) {
  const { sb } = await getAdmin(); const { table, id } = searchParams;
  if (!table || !id || !ALLOWED.includes(table)) return <p>Open this page from a book or chapter.</p>;
  const { data } = await sb.from('revisions').select('id,created_at,snapshot').eq('table_name', table).eq('row_id', id).order('created_at', { ascending: false }).limit(30);
  const back = searchParams.back && searchParams.back.startsWith('/admin') ? searchParams.back : '/admin/books';
  return (<div className="space-y-6"><h1 className="text-3xl font-bold">Version history</h1>
    <p className="text-sm opacity-70">Each row is how the item looked BEFORE an edit. Restoring one also saves the current version, so you can undo a restore.</p>
    <Link href={back} className="underline">← Back</Link>
    {data?.length ? <ul className="space-y-3">{data.map((r: any) => { const s = r.snapshot; return (<li key={r.id} className="border border-line rounded-xl p-3 bg-card">
      <p className="font-semibold">{String(r.created_at).slice(0, 16).replace('T', ' ')} UTC</p>
      <p className="text-sm opacity-80 whitespace-pre-line">{s.title ? `Title: ${s.title}\n` : ''}{s.status ? `Status: ${s.status}\n` : ''}{s.content ? `Text: ${String(s.content).slice(0, 200)}${String(s.content).length > 200 ? '…' : ''}` : s.description ? `Description: ${String(s.description).slice(0, 200)}` : ''}</p>
      <form action={restore} className="mt-2"><input type="hidden" name="rev" value={r.id} /><input type="hidden" name="back" value={back} /><button className="btn btn-ghost !py-1">Restore this version</button></form></li>); })}</ul> : <p className="opacity-70">No earlier versions yet. They appear after the first edit.</p>}</div>);
}
