import Link from 'next/link';
import { notFound } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { getAdmin } from '@/lib/admin';
import { slugify, fileUrl } from '@/lib/books';
export const dynamic = 'force-dynamic';

const IMG = ['image/jpeg', 'image/png', 'image/webp'];
const ext = (t: string) => t.split('/')[1].replace('jpeg', 'jpg');
async function guard() { const a = await getAdmin(); if (!a.isAdmin) throw new Error('forbidden'); return a; }

async function update(fd: FormData) {
  'use server'; const { sb, user } = await guard(); const id = String(fd.get('id'));
  const { data: cur } = await sb.from('books').select('cover_path,kind,book_translations(*)').eq('id', id).maybeSingle(); if (!cur) throw new Error('Book not found');
  const status = String(fd.get('status')); if (!['draft', 'published', 'scheduled'].includes(status)) throw new Error('Bad status');
  const pa = String(fd.get('publish_at') || '');
  if (status === 'scheduled' && !pa) throw new Error('Choose the publish date and time');
  const patch: any = { author_id: String(fd.get('author_id') || '') || null, author_name: String(fd.get('author_name') || '').trim() || null,
    status, publish_at: status === 'scheduled' ? new Date(pa).toISOString() : null, published_on: String(fd.get('published_on') || '') || null,
    featured: fd.get('featured') === 'on', editors_choice: fd.get('editors') === 'on', allow_download: fd.get('download') === 'on',
    tags: String(fd.get('tags') || '').split(',').map((x) => x.trim()).filter(Boolean), content_warning: String(fd.get('warning') || '').trim() || null };
  const cover = fd.get('cover') as File | null; let oldCover: string | null = null;
  if (cover && cover.size > 0) {
    if (!IMG.includes(cover.type) || cover.size > 5 * 1024 * 1024) throw new Error('Cover must be JPG/PNG/WebP under 5 MB');
    const path = `${id}/${crypto.randomUUID()}.${ext(cover.type)}`; const { error } = await sb.storage.from('covers').upload(path, cover, { contentType: cover.type }); if (error) throw error;
    oldCover = cur.cover_path; patch.cover_path = path;
  }
  const { error: e1 } = await sb.from('books').update(patch).eq('id', id); if (e1) throw e1;
  if (oldCover) await sb.storage.from('covers').remove([oldCover]);
  for (const l of ['hi', 'en']) {
    const title = String(fd.get(`title_${l}`) || '').trim(), desc = String(fd.get(`desc_${l}`) || '').trim() || null;
    const ex = cur.book_translations.find((t: any) => t.language === l); const file = fd.get(`pdf_${l}`) as File | null; let pdf = ex?.pdf_path ?? null; let oldPdf: string | null = null;
    if (file && file.size > 0) {
      if (file.type !== 'application/pdf' || file.size > 50 * 1024 * 1024) throw new Error('PDF must be a real PDF under 50 MB');
      const path = `${id}/${crypto.randomUUID()}.pdf`; const { error } = await sb.storage.from('pdfs').upload(path, file, { contentType: 'application/pdf' }); if (error) throw error; oldPdf = pdf; pdf = path;
    }
    if (ex && title) { await sb.from('book_translations').update({ title, description: desc, pdf_path: pdf }).eq('id', ex.id); if (oldPdf) await sb.storage.from('pdfs').remove([oldPdf]); }
    else if (!ex && title) await sb.from('book_translations').insert({ book_id: id, language: l, title, description: desc, pdf_path: pdf, slug: `${slugify(title)}-${id.slice(0, 6)}-${l}` });
  }
  await sb.from('book_categories').delete().eq('book_id', id); const cats = fd.getAll('cat').map(String); if (cats.length) await sb.from('book_categories').insert(cats.map((c) => ({ book_id: id, category_id: c })));
  await sb.from('book_subcategories').delete().eq('book_id', id); const subs = fd.getAll('sub').map(String); if (subs.length) await sb.from('book_subcategories').insert(subs.map((c) => ({ book_id: id, subcategory_id: c })));
  await sb.from('related_books').delete().eq('book_id', id); const rel = fd.getAll('rel').map(String).filter((x) => x !== id); if (rel.length) await sb.from('related_books').insert(rel.map((r) => ({ book_id: id, related_id: r })));
  await sb.from('activity_log').insert({ user_id: user!.id, action: 'book_edited', detail: { id } });
  revalidatePath('/', 'layout'); revalidatePath(`/admin/books/${id}`);
}

export default async function EditBook({ params }: { params: { id: string } }) {
  const { sb } = await getAdmin();
  const { data: b } = await sb.from('books').select('*, book_translations(*), book_categories(category_id), book_subcategories(subcategory_id), related_books!related_books_book_id_fkey(related_id)').eq('id', params.id).maybeSingle();
  if (!b) notFound();
  const [{ data: cats }, { data: subs }, { data: authors }, { data: others }] = await Promise.all([
    sb.from('categories').select('id,name_en').order('sort_order'), sb.from('subcategories').select('id,name_en,categories(name_en)').order('sort_order'),
    sb.from('authors').select('id,name_en,name_hi').order('name_en'), sb.from('books').select('id,book_translations(title)').neq('id', params.id).order('created_at', { ascending: false }).limit(200)]);
  const tr = (l: string) => b.book_translations.find((t: any) => t.language === l);
  const catSet = new Set(b.book_categories.map((x: any) => x.category_id)), subSet = new Set(b.book_subcategories.map((x: any) => x.subcategory_id)), relSet = new Set((b.related_books || []).map((x: any) => x.related_id));
  const dt = b.publish_at ? new Date(b.publish_at).toISOString().slice(0, 16) : '';
  const back = `/admin/books/${b.id}`;
  return (<div className="space-y-6 max-w-3xl"><div className="flex items-center gap-4"><h1 className="text-3xl font-bold mr-auto">Edit book</h1><Link className="underline" href="/admin/books">← All books</Link></div>
    <form action={update} className="space-y-6"><input type="hidden" name="id" value={b.id} />
      {['hi', 'en'].map((l) => (<fieldset key={l} className="grid md:grid-cols-2 gap-4 border border-line rounded-xl p-4 bg-card"><legend className="font-bold px-1">{l === 'hi' ? 'Hindi version' : 'English version'}</legend>
        <div><label className="label" htmlFor={'t' + l}>Title</label><input id={'t' + l} name={`title_${l}`} lang={l} defaultValue={tr(l)?.title || ''} className="input" /></div>
        {b.kind === 'pdf' && <div><label className="label" htmlFor={'p' + l}>Replace PDF {tr(l)?.pdf_path ? '(current file is kept if empty)' : '(none yet)'}</label><input id={'p' + l} name={`pdf_${l}`} type="file" accept="application/pdf" className="input" /></div>}
        <div className="md:col-span-2"><label className="label" htmlFor={'d' + l}>Description</label><textarea id={'d' + l} name={`desc_${l}`} lang={l} rows={3} defaultValue={tr(l)?.description || ''} className="input" /></div>
        {tr(l) && <Link className="underline text-sm" href={`/admin/revisions?table=book_translations&id=${tr(l).id}&back=${back}`}>Version history ({l})</Link>}</fieldset>))}
      <div className="grid md:grid-cols-2 gap-4">
        <div><label className="label" htmlFor="cv">Replace cover {b.cover_path ? '' : '(none yet)'}</label><input id="cv" name="cover" type="file" accept="image/jpeg,image/png,image/webp" className="input" />{b.cover_path && /* eslint-disable-next-line @next/next/no-img-element */ <img src={fileUrl('covers', b.cover_path)!} alt="Current cover" className="h-28 mt-2 rounded" />}</div>
        <div className="space-y-3"><div><label className="label" htmlFor="au">Author profile</label><select id="au" name="author_id" defaultValue={b.author_id || ''} className="input"><option value="">— none —</option>{(authors || []).map((a: any) => <option key={a.id} value={a.id}>{a.name_en || a.name_hi}</option>)}</select></div>
          <div><label className="label" htmlFor="an">Author name (if no profile)</label><input id="an" name="author_name" defaultValue={b.author_name || ''} className="input" /></div></div>
        <div><label className="label" htmlFor="tg">Tags (comma separated)</label><input id="tg" name="tags" defaultValue={(b.tags || []).join(', ')} className="input" /></div>
        <div><label className="label" htmlFor="pd">Publication date</label><input id="pd" name="published_on" type="date" defaultValue={b.published_on || ''} className="input" /></div>
        <div><label className="label" htmlFor="cw">Content warning</label><input id="cw" name="warning" defaultValue={b.content_warning || ''} className="input" /></div>
        <div className="grid grid-cols-2 gap-3"><div><label className="label" htmlFor="st">Status</label><select id="st" name="status" defaultValue={b.status} className="input"><option value="published">Published</option><option value="draft">Draft</option><option value="scheduled">Scheduled</option></select></div>
          <div><label className="label" htmlFor="pa">Publish at</label><input id="pa" name="publish_at" type="datetime-local" defaultValue={dt} className="input" /></div></div></div>
      <div className="flex flex-wrap gap-6"><label className="flex gap-2"><input type="checkbox" name="featured" defaultChecked={b.featured} /> Featured</label><label className="flex gap-2"><input type="checkbox" name="editors" defaultChecked={b.editors_choice} /> Editor&apos;s Choice</label><label className="flex gap-2"><input type="checkbox" name="download" defaultChecked={b.allow_download} /> Allow PDF download</label></div>
      <fieldset><legend className="label">Categories</legend><div className="grid grid-cols-2 md:grid-cols-3 gap-2">{(cats || []).map((c: any) => <label key={c.id} className="flex gap-2"><input type="checkbox" name="cat" value={c.id} defaultChecked={catSet.has(c.id)} /> {c.name_en}</label>)}</div></fieldset>
      <details><summary className="label cursor-pointer">Subcategories</summary><div className="grid md:grid-cols-2 gap-2 mt-2">{(subs || []).map((c: any) => <label key={c.id} className="flex gap-2"><input type="checkbox" name="sub" value={c.id} defaultChecked={subSet.has(c.id)} /> {c.categories?.name_en} › {c.name_en}</label>)}</div></details>
      <details><summary className="label cursor-pointer">Related books (your own picks)</summary><div className="grid md:grid-cols-2 gap-2 mt-2 max-h-64 overflow-auto">{(others || []).map((o: any) => <label key={o.id} className="flex gap-2"><input type="checkbox" name="rel" value={o.id} defaultChecked={relSet.has(o.id)} /> {o.book_translations?.[0]?.title}</label>)}</div></details>
      <div className="flex flex-wrap gap-3"><button className="btn btn-primary">Save changes</button><Link className="btn btn-ghost" href={`/admin/revisions?table=books&id=${b.id}&back=${back}`}>Version history (book settings)</Link>{b.kind === 'story' && <Link className="btn btn-ghost" href={`/admin/stories/${b.id}`}>Edit chapters</Link>}</div>
    </form></div>);
}
