import Link from 'next/link';
import { notFound } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { getAdmin } from '@/lib/admin';
import { slugify, readMinutes } from '@/lib/books';
import { notifySite } from '@/lib/notify';
export const dynamic = 'force-dynamic';

async function guard() { const a = await getAdmin(); if (!a.isAdmin) throw new Error('forbidden'); return a; }
async function refreshMinutes(sb: any, bookId: string, storyId: string) {
  const { data } = await sb.from('chapters').select('chapter_translations(language,content)').eq('story_id', storyId);
  const per: Record<string, number> = { hi: 0, en: 0 };
  (data || []).forEach((c: any) => c.chapter_translations.forEach((t: any) => { per[t.language] += readMinutes(t.content || ''); }));
  await sb.from('books').update({ est_minutes: Math.max(per.hi, per.en) || null }).eq('id', bookId);
}
async function addChapter(fd: FormData) {
  'use server'; const { sb } = await guard(); const storyId = String(fd.get('story_id'));
  const { data: last } = await sb.from('chapters').select('position').eq('story_id', storyId).order('position', { ascending: false }).limit(1);
  const { data: ch, error } = await sb.from('chapters').insert({ story_id: storyId, position: (last?.[0]?.position ?? 0) + 1 }).select('id').single();
  if (error) throw error;
  const n = (last?.[0]?.position ?? 0) + 1; const th = String(fd.get('title_hi') || '').trim(), te = String(fd.get('title_en') || '').trim();
  const rows = [['hi', th], ['en', te]].filter((x) => x[1]).map(([l, t]) => ({ chapter_id: ch.id, language: l, title: t, content: '', slug: `${slugify(t)}-${ch.id.slice(0, 6)}-${l}` }));
  if (!rows.length) rows.push({ chapter_id: ch.id, language: 'en', title: `Chapter ${n}`, content: '', slug: `chapter-${n}-${ch.id.slice(0, 6)}-en` });
  await sb.from('chapter_translations').insert(rows); revalidatePath(`/admin/stories/${fd.get('book_id')}`);
}
async function saveChapter(fd: FormData) {
  'use server'; const { sb } = await guard(); const id = String(fd.get('id')); const bookId = String(fd.get('book_id')), storyId = String(fd.get('story_id'));
  const status = String(fd.get('status')); if (!['draft', 'published', 'scheduled'].includes(status)) return;
  const pa = String(fd.get('publish_at') || '');
  const { data: before } = await sb.from('chapters').select('status').eq('id', id).maybeSingle();
  await sb.from('chapters').update({ status, publish_at: status === 'scheduled' && pa ? new Date(pa).toISOString() : null }).eq('id', id);
  if (status === 'published' && before?.status !== 'published') {
    const { data: ct } = await sb.from('chapter_translations').select('slug,title').eq('chapter_id', id).limit(1);
    const { data: bt } = await sb.from('book_translations').select('title').eq('book_id', bookId).limit(1);
    if (ct?.[0]) await notifySite(sb, { kind: 'new_chapter', title: `New chapter in ${bt?.[0]?.title ?? 'a story'}: ${ct[0].title}`, link: `/chapter/${ct[0].slug}`, bookId, favKind: 'favourite_updated', favTitle: `Your favourite story was updated: ${ct[0].title}` });
  }
  for (const l of ['hi', 'en']) {
    const title = String(fd.get(`title_${l}`) || '').trim(); const content = String(fd.get(`content_${l}`) || '');
    const { data: ex } = await sb.from('chapter_translations').select('id,illustration_path').eq('chapter_id', id).eq('language', l).maybeSingle();
    if (!title && !content.trim()) continue;
    let ill = ex?.illustration_path ?? null; const file = fd.get(`ill_${l}`) as File | null;
    if (file && file.size > 0) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) throw new Error('Illustration must be JPG/PNG/WebP under 5 MB');
      const path = `${bookId}/chapters/${crypto.randomUUID()}.${file.type.split('/')[1].replace('jpeg', 'jpg')}`;
      const { error } = await sb.storage.from('covers').upload(path, file, { contentType: file.type }); if (error) throw error; ill = path;
    }
    if (ex) await sb.from('chapter_translations').update({ title: title || 'Untitled', content, illustration_path: ill }).eq('id', ex.id);
    else await sb.from('chapter_translations').insert({ chapter_id: id, language: l, title: title || 'Untitled', content, illustration_path: ill, slug: `${slugify(title || 'chapter')}-${id.slice(0, 6)}-${l}` });
  }
  await refreshMinutes(sb, bookId, storyId); revalidatePath('/', 'layout');
}
async function move(fd: FormData) {
  'use server'; const { sb } = await guard(); const storyId = String(fd.get('story_id')); const id = String(fd.get('id')); const dir = fd.get('dir') === 'up' ? -1 : 1;
  const { data } = await sb.from('chapters').select('id,position').eq('story_id', storyId).order('position'); if (!data) return;
  const i = data.findIndex((c: any) => c.id === id), j = i + dir; if (i < 0 || j < 0 || j >= data.length) return;
  const a = data[i], b = data[j];
  await sb.from('chapters').update({ position: b.position }).eq('id', a.id); await sb.from('chapters').update({ position: a.position }).eq('id', b.id);
  revalidatePath(`/admin/stories/${fd.get('book_id')}`);
}
async function removeChapter(fd: FormData) {
  'use server'; const { sb } = await guard(); await sb.from('chapters').delete().eq('id', String(fd.get('id'))); revalidatePath(`/admin/stories/${fd.get('book_id')}`);
}
async function setStoryStatus(fd: FormData) {
  'use server'; const { sb } = await guard(); const s = String(fd.get('status')); if (!['draft', 'published'].includes(s)) return;
  await sb.from('books').update({ status: s }).eq('id', String(fd.get('book_id'))); revalidatePath('/', 'layout');
}

export default async function Editor({ params }: { params: { id: string } }) {
  const { sb } = await getAdmin();
  const { data: book } = await sb.from('books').select('id,status,book_translations(title,slug,language),stories(id)').eq('id', params.id).eq('kind', 'story').maybeSingle();
  if (!book) notFound();
 const storyId = (book as any).stories?.id ?? (book as any).stories?.[0]?.id ?? null;
  const { data: chapters } = await sb.from('chapters').select('*, chapter_translations(*)').eq('story_id', storyId).order('position');
  const tr = (c: any, l: string) => c.chapter_translations.find((t: any) => t.language === l);
  const first = book.book_translations[0];
  return (<div className="space-y-8">
    <div className="flex flex-wrap items-center gap-3"><h1 className="text-3xl font-bold mr-auto">{book.book_translations.map((t: any) => t.title).join(' / ')}</h1>
      {first && <Link className="btn btn-ghost" href={`/book/${first.slug}`}>Preview story page</Link>}
      <form action={setStoryStatus}><input type="hidden" name="book_id" value={book.id} /><input type="hidden" name="status" value={book.status === 'published' ? 'draft' : 'published'} />
        <button className="btn btn-primary">{book.status === 'published' ? 'Unpublish story' : 'Publish story'}</button></form></div>
    <p className="text-sm opacity-70">Story is <strong>{book.status}</strong>. Chapters are shown to visitors only when both the story and that chapter are published. To link Hindi and English, write both versions inside the same chapter. Separate paragraphs with a blank line. Admins can open draft chapters to preview them.</p>
    {(chapters || []).map((c: any, i: number) => (
      <details key={c.id} className="border border-line rounded-xl bg-card p-4" open={i === (chapters?.length ?? 0) - 1}>
        <summary className="cursor-pointer font-semibold">{c.position}. {tr(c, 'en')?.title || tr(c, 'hi')?.title} <span className="opacity-60 font-normal">· {c.status}</span></summary>
        <form action={saveChapter} className="mt-4 space-y-4">
          <input type="hidden" name="id" value={c.id} /><input type="hidden" name="book_id" value={book.id} /><input type="hidden" name="story_id" value={storyId} />
          <div className="grid md:grid-cols-2 gap-4">{['hi', 'en'].map((l) => (<div key={l} className="space-y-2">
            <label className="label" htmlFor={`t${l}${c.id}`}>{l === 'hi' ? 'Title (Hindi)' : 'Title (English)'}</label>
            <input id={`t${l}${c.id}`} name={`title_${l}`} lang={l} defaultValue={tr(c, l)?.title} className="input" />
            <label className="label" htmlFor={`c${l}${c.id}`}>{l === 'hi' ? 'Content (Hindi)' : 'Content (English)'}</label>
            <textarea id={`c${l}${c.id}`} name={`content_${l}`} lang={l} rows={14} defaultValue={tr(c, l)?.content} className="input font-read" />
            <label className="label" htmlFor={`i${l}${c.id}`}>Illustration ({l})</label><input id={`i${l}${c.id}`} name={`ill_${l}`} type="file" accept="image/jpeg,image/png,image/webp" className="input" /></div>))}</div>
          <div className="flex flex-wrap items-end gap-3">
            <div><label className="label" htmlFor={`s${c.id}`}>Status</label><select id={`s${c.id}`} name="status" defaultValue={c.status} className="input"><option value="draft">Draft</option><option value="published">Published</option><option value="scheduled">Scheduled</option></select></div>
            <div><label className="label" htmlFor={`p${c.id}`}>Publish at (if scheduled)</label><input id={`p${c.id}`} name="publish_at" type="datetime-local" className="input" /></div>
            <button className="btn btn-primary">Save chapter</button>
            {(tr(c, 'en') || tr(c, 'hi')) && <Link className="btn btn-ghost" href={`/admin/revisions?table=chapter_translations&id=${(tr(c, 'en') || tr(c, 'hi')).id}&back=/admin/stories/${book.id}`}>Version history</Link>}
            {tr(c, 'en') && <Link className="btn btn-ghost" href={`/chapter/${tr(c, 'en').slug}`}>Preview (EN)</Link>}
            {tr(c, 'hi') && <Link className="btn btn-ghost" href={`/chapter/${tr(c, 'hi').slug}`}>Preview (HI)</Link>}</div>
        </form>
        <div className="flex gap-2 mt-3">
          {['up', 'down'].map((d) => <form key={d} action={move}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="story_id" value={storyId} /><input type="hidden" name="book_id" value={book.id} /><input type="hidden" name="dir" value={d} /><button className="btn btn-ghost !py-1">Move {d}</button></form>)}
          <form action={removeChapter}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="book_id" value={book.id} /><button className="btn !py-1 bg-red-600 text-white">Delete chapter</button></form></div>
      </details>))}
    <form action={addChapter} className="border border-dashed border-line rounded-xl p-4 flex flex-wrap items-end gap-3">
      <input type="hidden" name="story_id" value={storyId} /><input type="hidden" name="book_id" value={book.id} />
      <div><label className="label" htmlFor="nth">New chapter title (Hindi)</label><input id="nth" name="title_hi" lang="hi" className="input" /></div>
      <div><label className="label" htmlFor="nte">New chapter title (English)</label><input id="nte" name="title_en" className="input" /></div>
      <button className="btn btn-primary">Add chapter</button></form>
  </div>);
}
