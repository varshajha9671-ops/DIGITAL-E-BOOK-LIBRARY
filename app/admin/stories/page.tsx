import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getAdmin } from '@/lib/admin';
import { slugify } from '@/lib/books';
export const dynamic = 'force-dynamic';

async function createStory(fd: FormData) {
  'use server';
  const { sb, isAdmin } = await getAdmin(); if (!isAdmin) throw new Error('forbidden');
  const id = crypto.randomUUID();
  const th = String(fd.get('title_hi') || '').trim(), te = String(fd.get('title_en') || '').trim();
  if (!th && !te) throw new Error('Enter a title');
  let coverPath: string | null = null;
  const cover = fd.get('cover') as File | null;
  if (cover && cover.size > 0) {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(cover.type) || cover.size > 5 * 1024 * 1024) throw new Error('Cover must be JPG/PNG/WebP under 5 MB');
    coverPath = `${id}/${crypto.randomUUID()}.${cover.type.split('/')[1].replace('jpeg', 'jpg')}`;
    const { error } = await sb.storage.from('covers').upload(coverPath, cover, { contentType: cover.type }); if (error) throw error;
  }
  const { error: e1 } = await sb.from('books').insert({ id, kind: 'story', cover_path: coverPath, author_name: String(fd.get('author') || '').trim() || null,
    status: 'draft', published_on: new Date().toISOString().slice(0, 10), content_warning: String(fd.get('warning') || '').trim() || null });
  if (e1) throw e1;
  const trs = [['hi', th, fd.get('desc_hi')], ['en', te, fd.get('desc_en')]].filter((x) => x[1]).map(([l, t, d]) => ({
    book_id: id, language: l, title: t, description: String(d || '').trim() || null, slug: `${slugify(String(t))}-${id.slice(0, 6)}-${l}` }));
  await sb.from('book_translations').insert(trs);
  await sb.from('stories').insert({ book_id: id });
  const cats = fd.getAll('cat').map(String); if (cats.length) await sb.from('book_categories').insert(cats.map((c) => ({ book_id: id, category_id: c })));
  redirect(`/admin/stories/${id}`);
}

export default async function Stories() {
  const { sb } = await getAdmin();
  const { data: stories } = await sb.from('books').select('id,status,book_translations(title,language)').eq('kind', 'story').order('created_at', { ascending: false });
  const { data: cats } = await sb.from('categories').select('id,name_en').order('sort_order');
  return (<div className="space-y-10">
    <h1 className="text-3xl font-bold">Stories</h1>
    {stories?.length ? <ul className="divide-y divide-line border border-line rounded-xl bg-card">{stories.map((s: any) => (
      <li key={s.id} className="p-4 flex justify-between"><span>{s.book_translations.map((t: any) => t.title).join(' / ')} <span className="opacity-60">· {s.status}</span></span>
        <Link href={`/admin/stories/${s.id}`} className="font-semibold text-accent">Edit chapters</Link></li>))}</ul> : <p className="opacity-70">No stories yet. Create your first one below.</p>}
    <form action={createStory} className="space-y-4 max-w-2xl border border-line rounded-xl p-5 bg-card">
      <h2 className="text-xl font-bold">New story</h2>
      <div className="grid md:grid-cols-2 gap-4">
        <div><label className="label" htmlFor="th">Title (Hindi)</label><input id="th" name="title_hi" lang="hi" className="input" /></div>
        <div><label className="label" htmlFor="te">Title (English)</label><input id="te" name="title_en" className="input" /></div>
        <div><label className="label" htmlFor="dh">Introduction (Hindi)</label><textarea id="dh" name="desc_hi" lang="hi" rows={3} className="input" /></div>
        <div><label className="label" htmlFor="de">Introduction (English)</label><textarea id="de" name="desc_en" rows={3} className="input" /></div>
        <div><label className="label" htmlFor="au">Author name</label><input id="au" name="author" className="input" /></div>
        <div><label className="label" htmlFor="cw">Content warning (optional)</label><input id="cw" name="warning" className="input" /></div>
        <div><label className="label" htmlFor="cv">Cover image</label><input id="cv" name="cover" type="file" accept="image/jpeg,image/png,image/webp" className="input" /></div>
      </div>
      <fieldset><legend className="label">Categories</legend><div className="grid grid-cols-2 md:grid-cols-3 gap-2">
        {(cats || []).map((c: any) => <label key={c.id} className="flex items-center gap-2"><input type="checkbox" name="cat" value={c.id} /> {c.name_en}</label>)}</div></fieldset>
      <button className="btn btn-primary">Create story</button>
    </form></div>);
}
