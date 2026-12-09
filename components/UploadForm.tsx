'use client';
import { useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { slugify } from '@/lib/books';
import DropZone from './DropZone';
import { notifySite } from '@/lib/notify';

const MAX_PDF = 50 * 1024 * 1024, MAX_IMG = 5 * 1024 * 1024;
const empty = { title_hi: '', title_en: '', desc_hi: '', desc_en: '', author_name: '', author_id: '', tags: '', published_on: '', warning: '', status: 'published', publish_at: '' };

export default function UploadForm({ cats, authors, subs }: { cats: any[]; authors: any[]; subs: any[] }) {
  const sb = supabaseBrowser();
  const [f, setF] = useState(empty);
  const [catIds, setCatIds] = useState<string[]>([]); const [subIds, setSubIds] = useState<string[]>([]);
  const [featured, setFeatured] = useState(false); const [dl, setDl] = useState(false);
  const [cover, setCover] = useState<File | null>(null); const [pdfHi, setPdfHi] = useState<File | null>(null); const [pdfEn, setPdfEn] = useState<File | null>(null);
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });

  function validate() {
    if (!f.title_hi.trim() && !f.title_en.trim()) return 'Enter a title in Hindi, English, or both.';
    if (f.title_hi.trim() && !pdfHi) return 'Add the Hindi PDF (or clear the Hindi title).';
    if (f.title_en.trim() && !pdfEn) return 'Add the English PDF (or clear the English title).';
    for (const p of [pdfHi, pdfEn]) if (p && (p.type !== 'application/pdf' || p.size > MAX_PDF)) return 'PDF files must be real PDFs under 50 MB.';
    if (cover && (!['image/jpeg', 'image/png', 'image/webp'].includes(cover.type) || cover.size > MAX_IMG)) return 'Cover must be a JPG, PNG or WebP image under 5 MB.';
    if (f.status === 'scheduled' && !f.publish_at) return 'Choose the date and time to publish.';
    return null;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault(); const err = validate(); if (err) return setMsg({ ok: false, text: err });
    setBusy(true); setMsg(null);
    const bookId = crypto.randomUUID(); const uploaded: [string, string][] = [];
    const up = async (bucket: string, file: File, ext: string) => {
      const path = `${bookId}/${crypto.randomUUID()}.${ext}`;
      const { error } = await sb.storage.from(bucket).upload(path, file, { contentType: file.type, upsert: false });
      if (error) throw error; uploaded.push([bucket, path]); return path;
    };
    try {
      const coverPath = cover ? await up('covers', cover, cover.type.split('/')[1].replace('jpeg', 'jpg')) : null;
      const trs: any[] = [];
      for (const [lang, title, desc, file] of [['hi', f.title_hi, f.desc_hi, pdfHi], ['en', f.title_en, f.desc_en, pdfEn]] as const) {
        if (!title.trim()) continue;
        trs.push({ book_id: bookId, language: lang, title: title.trim(), description: desc.trim() || null,
          slug: `${slugify(title)}-${bookId.slice(0, 6)}-${lang}`, pdf_path: file ? await up('pdfs', file as File, 'pdf') : null });
      }
      const { error: e1 } = await sb.from('books').insert({
        id: bookId, kind: 'pdf', cover_path: coverPath, author_id: f.author_id || null, author_name: f.author_name.trim() || null,
        status: f.status, publish_at: f.status === 'scheduled' ? new Date(f.publish_at).toISOString() : null,
        published_on: f.published_on || new Date().toISOString().slice(0, 10), featured, allow_download: dl,
        tags: f.tags.split(',').map((x) => x.trim()).filter(Boolean), content_warning: f.warning.trim() || null });
      if (e1) throw e1;
      const { error: e2 } = await sb.from('book_translations').insert(trs); if (e2) throw e2;
      if (catIds.length) { const { error: e3 } = await sb.from('book_categories').insert(catIds.map((c) => ({ book_id: bookId, category_id: c }))); if (e3) throw e3; }
      if (subIds.length) { const { error: e4 } = await sb.from('book_subcategories').insert(subIds.map((x) => ({ book_id: bookId, subcategory_id: x }))); if (e4) throw e4; }
      await sb.from('activity_log').insert({ action: 'book_uploaded', detail: { book_id: bookId } });
      if (f.status === 'published') await notifySite(sb, { kind: 'new_book', title: `New: ${trs[0].title}`, link: `/book/${trs[0].slug}` });
      setMsg({ ok: true, text: f.status === 'published' ? 'Book published. It is now on the homepage.' : 'Book saved.' });
      setF(empty); setCatIds([]); setSubIds([]); setCover(null); setPdfHi(null); setPdfEn(null); setFeatured(false); setDl(false);
    } catch (ex: any) {
      for (const [b, p] of uploaded) await sb.storage.from(b).remove([p]); // clean up partial upload
      await sb.from('books').delete().eq('id', bookId);
      setMsg({ ok: false, text: `Upload failed: ${ex.message || 'unknown error'}. Nothing was saved.` });
    }
    setBusy(false);
  }

  const Field = ({ id, label, ...p }: any) => (<div><label className="label" htmlFor={id}>{label}</label>{p.rows ? <textarea id={id} className="input" {...p} /> : <input id={id} className="input" {...p} />}</div>);
  return (
    <form onSubmit={submit} className="space-y-8 max-w-3xl">
      <fieldset className="grid md:grid-cols-2 gap-4"><legend className="font-bold mb-2">Hindi version</legend>
        <Field id="th" label="Title (Hindi)" lang="hi" value={f.title_hi} onChange={set('title_hi')} />
        <DropZone label="Hindi PDF" accept="application/pdf" file={pdfHi} onFile={setPdfHi} />
        <div className="md:col-span-2"><Field id="dh" label="Description (Hindi)" lang="hi" rows={3} value={f.desc_hi} onChange={set('desc_hi')} /></div></fieldset>
      <fieldset className="grid md:grid-cols-2 gap-4"><legend className="font-bold mb-2">English version</legend>
        <Field id="te" label="Title (English)" value={f.title_en} onChange={set('title_en')} />
        <DropZone label="English PDF" accept="application/pdf" file={pdfEn} onFile={setPdfEn} />
        <div className="md:col-span-2"><Field id="de" label="Description (English)" rows={3} value={f.desc_en} onChange={set('desc_en')} /></div></fieldset>
      <p className="text-sm opacity-70 -mt-4">Fill in both versions to link them as Hindi/English editions of the same book. Fill in one if the book exists in one language only.</p>
      <div className="grid md:grid-cols-2 gap-4">
        <DropZone label="Cover image" accept="image/jpeg,image/png,image/webp" file={cover} onFile={setCover} />
        <div className="space-y-4">
          <div><label className="label" htmlFor="au">Author profile (optional)</label>
            <select id="au" className="input" value={f.author_id} onChange={set('author_id')}><option value="">— none —</option>{authors.map((a) => <option key={a.id} value={a.id}>{a.name_en || a.name_hi}</option>)}</select></div>
          <Field id="an" label="Author name (if no profile)" value={f.author_name} onChange={set('author_name')} />
        </div></div>
      <fieldset><legend className="label">Categories</legend>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">{cats.map((c) => (
          <label key={c.id} className="flex items-center gap-2"><input type="checkbox" checked={catIds.includes(c.id)}
            onChange={(e) => setCatIds(e.target.checked ? [...catIds, c.id] : catIds.filter((x) => x !== c.id))} /> {c.name_en}</label>))}</div></fieldset>
      <details><summary className="label cursor-pointer">Subcategories (optional)</summary>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-2">{subs.map((c) => (
          <label key={c.id} className="flex items-center gap-2"><input type="checkbox" checked={subIds.includes(c.id)}
            onChange={(e) => setSubIds(e.target.checked ? [...subIds, c.id] : subIds.filter((x) => x !== c.id))} /> {c.categories?.name_en} › {c.name_en}</label>))}</div></details>
      <div className="grid md:grid-cols-2 gap-4">
        <Field id="tg" label="Tags (comma separated)" value={f.tags} onChange={set('tags')} />
        <Field id="pd" label="Publication date" type="date" value={f.published_on} onChange={set('published_on')} />
        <Field id="cw" label="Content warning (optional)" value={f.warning} onChange={set('warning')} />
        <div><label className="label" htmlFor="st">Status</label>
          <select id="st" className="input" value={f.status} onChange={set('status')}><option value="published">Publish now</option><option value="draft">Save as draft</option><option value="scheduled">Schedule</option></select></div>
        {f.status === 'scheduled' && <Field id="pa" label="Publish at" type="datetime-local" value={f.publish_at} onChange={set('publish_at')} />}
      </div>
      <div className="flex gap-6"><label className="flex items-center gap-2"><input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} /> Featured book</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={dl} onChange={(e) => setDl(e.target.checked)} /> Allow PDF download</label></div>
      {msg && <p role="alert" className={msg.ok ? 'text-accent font-semibold' : 'text-red-600 font-semibold'}>{msg.text}</p>}
      <button className="btn btn-primary" disabled={busy}>{busy ? 'Uploading… please keep this page open' : 'Save book'}</button>
    </form>
  );
}
