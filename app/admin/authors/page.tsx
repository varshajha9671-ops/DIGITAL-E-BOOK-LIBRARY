import { revalidatePath } from 'next/cache';
import { getAdmin } from '@/lib/admin';
import { slugify } from '@/lib/books';
export const dynamic = 'force-dynamic';
async function guard() { const a = await getAdmin(); if (!a.isAdmin) throw new Error('forbidden'); return a; }
async function save(fd: FormData) {
  'use server'; const { sb } = await guard(); const id = String(fd.get('id') || '');
  const en = String(fd.get('name_en') || '').trim(), hi = String(fd.get('name_hi') || '').trim(); if (!en && !hi) throw new Error('Enter a name');
  const social: Record<string, string> = {}; for (const k of ['website', 'instagram', 'facebook', 'x', 'youtube']) { const v = String(fd.get(k) || '').trim(); if (/^https?:\/\//.test(v)) social[k] = v; }
  const row: any = { name_en: en || null, name_hi: hi || null, bio_en: String(fd.get('bio_en') || '') || null, bio_hi: String(fd.get('bio_hi') || '') || null, social, verified: fd.get('verified') === 'on' };
  const photo = fd.get('photo') as File | null;
  if (photo && photo.size > 0) {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(photo.type) || photo.size > 3 * 1024 * 1024) throw new Error('Photo must be JPG/PNG/WebP under 3 MB');
    const path = `${crypto.randomUUID()}.${photo.type.split('/')[1].replace('jpeg', 'jpg')}`;
    const { error } = await sb.storage.from('author-photos').upload(path, photo, { contentType: photo.type }); if (error) throw error; row.photo_path = path;
  }
  if (id) await sb.from('authors').update(row).eq('id', id);
  else await sb.from('authors').insert({ ...row, slug: `${slugify(en || hi)}-${crypto.randomUUID().slice(0, 4)}` });
  revalidatePath('/', 'layout');
}
async function remove(fd: FormData) { 'use server'; const { sb } = await guard(); await sb.from('authors').delete().eq('id', String(fd.get('id'))); revalidatePath('/admin/authors'); }

function AuthorForm({ a }: { a?: any }) {
  const F = (id: string, label: string, name: string, v?: string, lang?: string) => (<div><label className="label" htmlFor={id + (a?.id || 'n')}>{label}</label><input id={id + (a?.id || 'n')} name={name} lang={lang} defaultValue={v || ''} className="input" /></div>);
  return (<form action={save} className="space-y-3">{a && <input type="hidden" name="id" value={a.id} />}
    <div className="grid md:grid-cols-2 gap-3">{F('ne', 'Name (English)', 'name_en', a?.name_en)}{F('nh', 'Name (Hindi)', 'name_hi', a?.name_hi, 'hi')}
      <div><label className="label" htmlFor={'be' + (a?.id || 'n')}>Biography (English)</label><textarea id={'be' + (a?.id || 'n')} name="bio_en" rows={3} defaultValue={a?.bio_en || ''} className="input" /></div>
      <div><label className="label" htmlFor={'bh' + (a?.id || 'n')}>Biography (Hindi)</label><textarea id={'bh' + (a?.id || 'n')} name="bio_hi" lang="hi" rows={3} defaultValue={a?.bio_hi || ''} className="input" /></div>
      {['website', 'instagram', 'facebook', 'x', 'youtube'].map((k) => F('s' + k, `${k[0].toUpperCase() + k.slice(1)} link`, k, a?.social?.[k]))}
      <div><label className="label" htmlFor={'ph' + (a?.id || 'n')}>Photograph</label><input id={'ph' + (a?.id || 'n')} name="photo" type="file" accept="image/jpeg,image/png,image/webp" className="input" /></div></div>
    <label className="flex gap-2"><input type="checkbox" name="verified" defaultChecked={a?.verified} /> Verified author</label>
    <button className="btn btn-primary">{a ? 'Save author' : 'Create author'}</button></form>);
}
export default async function Authors() {
  const { sb } = await getAdmin(); const { data } = await sb.from('authors').select('*').order('created_at', { ascending: false });
  return (<div className="space-y-8"><h1 className="text-3xl font-bold">Authors</h1>
    <section className="border border-line rounded-xl p-5 bg-card"><h2 className="text-xl font-bold mb-3">New author</h2><AuthorForm /></section>
    {(data || []).map((a: any) => (<details key={a.id} className="border border-line rounded-xl p-4 bg-card"><summary className="cursor-pointer font-semibold">{a.name_en || a.name_hi} {a.verified && '✓'} <span className="opacity-60 font-normal">/author/{a.slug}</span></summary>
      <div className="mt-4 space-y-3"><AuthorForm a={a} /><form action={remove}><input type="hidden" name="id" value={a.id} /><button className="btn !py-1 bg-red-600 text-white">Delete author (books are kept)</button></form></div></details>))}</div>);
}
