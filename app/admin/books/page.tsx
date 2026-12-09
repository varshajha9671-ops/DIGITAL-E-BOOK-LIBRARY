import Link from 'next/link';
import { revalidatePath } from 'next/cache';
import { getAdmin } from '@/lib/admin';
import { notifySite } from '@/lib/notify';
import SearchBox from "./SearchBox";
export const dynamic = 'force-dynamic';

async function guard() { const a = await getAdmin(); if (!a.isAdmin) throw new Error('forbidden'); return a; }
async function setStatus(fd: FormData) {
  'use server'; const { sb, user } = await guard();
  const id = String(fd.get('id')); const status = String(fd.get('status'));
  if (!['draft', 'published'].includes(status)) return;
  await sb.from('books').update({ status, publish_at: null }).eq('id', id);
  await sb.from('activity_log').insert({ user_id: user!.id, action: `book_${status}`, detail: { id } });
  if (status === 'published') { const { data: t } = await sb.from('book_translations').select('title,slug').eq('book_id', id).limit(1); if (t?.[0]) await notifySite(sb, { kind: 'new_book', title: `New: ${t[0].title}`, link: `/book/${t[0].slug}` }); }
  revalidatePath('/', 'layout');
}
async function toggleFeatured(fd: FormData) {
  'use server'; const { sb } = await guard();
  await sb.from('books').update({ featured: fd.get('value') === 'true' }).eq('id', String(fd.get('id'))); revalidatePath('/', 'layout');
}
async function toggleEditors(fd: FormData) {
  'use server'; const { sb } = await guard();
  await sb.from('books').update({ editors_choice: fd.get('value') === 'true' }).eq('id', String(fd.get('id'))); revalidatePath('/', 'layout');
}
async function remove(fd: FormData) {
  'use server'; const { sb, user } = await guard(); const id = String(fd.get('id'));
  const { data: trs } = await sb.from('book_translations').select('pdf_path').eq('book_id', id);
  const { data: b } = await sb.from('books').select('cover_path').eq('id', id).maybeSingle();
  const pdfs = (trs || []).map((t: any) => t.pdf_path).filter(Boolean);
  if (pdfs.length) await sb.storage.from('pdfs').remove(pdfs);
  if (b?.cover_path) await sb.storage.from('covers').remove([b.cover_path]);
  await sb.from('books').delete().eq('id', id);
  await sb.from('activity_log').insert({ user_id: user!.id, action: 'book_deleted', detail: { id } });
  revalidatePath('/', 'layout');
}

export default async function Manage({ searchParams }: { searchParams: { q?: string } }) {
  const { sb } = await getAdmin();
  const { data } = await sb.from('books').select('id,status,featured,editors_choice,created_at,book_translations(title,language,slug)').order('created_at', { ascending: false });
  const s = (searchParams.q || '').toLowerCase();
  const books = (data || []).filter((b: any) => !s || b.book_translations.some((t: any) => t.title.toLowerCase().includes(s)));
  return (<div><h1 className="text-3xl font-bold mb-4">Manage books</h1>
   <SearchBox /> {!books.length ? <p className="opacity-70">No books found.</p> :
      <ul className="divide-y divide-line border border-line rounded-xl bg-card">{books.map((b: any) => (
        <li key={b.id} className="p-4 flex flex-wrap items-center gap-3">
          <div className="mr-auto"><p className="font-semibold">{b.book_translations.map((t: any) => t.title).join(' / ')}</p>
            <p className="text-sm opacity-70">{b.book_translations.map((t: any) => t.language).join(' + ')} · {b.status}{b.featured ? ' · featured' : ''}</p></div>
          <Link href={`/admin/books/${b.id}`} className="btn btn-ghost !py-1">Edit</Link>
          <form action={setStatus}><input type="hidden" name="id" value={b.id} /><input type="hidden" name="status" value={b.status === 'published' ? 'draft' : 'published'} />
            <button className="btn btn-ghost !py-1">{b.status === 'published' ? 'Unpublish' : 'Publish'}</button></form>
          <form action={toggleFeatured}><input type="hidden" name="id" value={b.id} /><input type="hidden" name="value" value={String(!b.featured)} />
            <button className="btn btn-ghost !py-1">{b.featured ? 'Unfeature' : 'Feature'}</button></form>
          <form action={toggleEditors}><input type="hidden" name="id" value={b.id} /><input type="hidden" name="value" value={String(!b.editors_choice)} />
            <button className="btn btn-ghost !py-1">{b.editors_choice ? "Remove Editor's Choice" : "Editor's Choice"}</button></form>
          <details><summary className="btn btn-ghost !py-1 cursor-pointer">Delete</summary>
            <form action={remove} className="mt-2 text-sm"><input type="hidden" name="id" value={b.id} /><p className="mb-2">Delete permanently, including its files?</p>
              <button className="btn !py-1 bg-red-600 text-white">Yes, delete</button></form></details>
        </li>))}</ul>}
  </div>);
}
