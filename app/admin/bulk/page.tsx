import Link from 'next/link';
import { revalidatePath } from 'next/cache';
import { getAdmin } from '@/lib/admin';
export const dynamic = 'force-dynamic';
async function bulk(fd: FormData) {
  'use server'; const { sb, user, isAdmin } = await getAdmin(); if (!isAdmin) throw new Error('forbidden');
  const ids = fd.getAll('id').map(String); const act = String(fd.get('action')); if (!ids.length) return;
  const map: Record<string, any> = { publish: { status: 'published', publish_at: null }, unpublish: { status: 'draft', publish_at: null }, feature: { featured: true }, unfeature: { featured: false },
    editors: { editors_choice: true }, uneditors: { editors_choice: false }, download_on: { allow_download: true }, download_off: { allow_download: false } };
  if (act === 'delete') {
    if (fd.get('confirm') !== 'on') throw new Error('Tick the confirmation box to delete');
    const { data: trs } = await sb.from('book_translations').select('pdf_path').in('book_id', ids); const { data: bs } = await sb.from('books').select('cover_path').in('id', ids);
    const pdfs = (trs || []).map((t: any) => t.pdf_path).filter(Boolean), covers = (bs || []).map((b: any) => b.cover_path).filter(Boolean);
    if (pdfs.length) await sb.storage.from('pdfs').remove(pdfs); if (covers.length) await sb.storage.from('covers').remove(covers);
    await sb.from('books').delete().in('id', ids);
  } else if (map[act]) await sb.from('books').update(map[act]).in('id', ids); else return;
  await sb.from('activity_log').insert({ user_id: user!.id, action: `bulk_${act}`, detail: { count: ids.length } });
  revalidatePath('/', 'layout');
}
export default async function Bulk() {
  const { sb } = await getAdmin();
  const { data } = await sb.from('books').select('id,kind,status,featured,editors_choice,allow_download,book_translations(title,language)').order('created_at', { ascending: false });
  return (<div className="space-y-4"><div className="flex items-center gap-4"><h1 className="text-3xl font-bold mr-auto">Bulk management</h1><a className="btn btn-ghost" href="/api/admin/export">Export metadata (CSV)</a></div>
    <form action={bulk} className="space-y-4"><div className="flex flex-wrap items-end gap-3 border border-line rounded-xl p-3 bg-card">
      <div><label className="label" htmlFor="ac">Action for selected books</label><select id="ac" name="action" className="input"><option value="publish">Publish</option><option value="unpublish">Unpublish (draft)</option><option value="feature">Mark featured</option><option value="unfeature">Remove featured</option><option value="editors">Add to Editor&apos;s Choice</option><option value="uneditors">Remove from Editor&apos;s Choice</option><option value="download_on">Allow PDF download</option><option value="download_off">Disallow PDF download</option><option value="delete">Delete permanently</option></select></div>
      <label className="flex gap-2 items-center"><input type="checkbox" name="confirm" /> I confirm (required for delete)</label><button className="btn btn-primary">Apply</button></div>
      <div className="overflow-x-auto"><table className="w-full text-left border border-line rounded-xl bg-card"><caption className="sr-only">All books</caption><thead><tr className="border-b border-line"><th className="p-2"><span className="sr-only">Select</span></th><th className="p-2">Title</th><th className="p-2">Type</th><th className="p-2">Status</th><th className="p-2">Flags</th><th className="p-2"></th></tr></thead>
        <tbody>{(data || []).map((b: any) => (<tr key={b.id} className="border-b border-line"><td className="p-2"><input type="checkbox" name="id" value={b.id} aria-label={`Select ${b.book_translations?.[0]?.title}`} /></td>
          <td className="p-2">{b.book_translations.map((t: any) => t.title).join(' / ')}</td><td className="p-2">{b.kind}</td><td className="p-2">{b.status}</td>
          <td className="p-2 text-sm">{[b.featured && 'featured', b.editors_choice && "editor's choice", b.allow_download && 'download'].filter(Boolean).join(', ')}</td><td className="p-2"><Link className="underline" href={`/admin/books/${b.id}`}>Edit</Link></td></tr>))}</tbody></table></div>
    </form></div>);
}
