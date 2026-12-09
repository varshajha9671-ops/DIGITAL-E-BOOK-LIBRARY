import { revalidatePath } from 'next/cache';
import { getAdmin } from '@/lib/admin';
import { slugify } from '@/lib/books';
export const dynamic = 'force-dynamic';
async function guard() { const a = await getAdmin(); if (!a.isAdmin) throw new Error('forbidden'); return a; }
const done = () => revalidatePath('/', 'layout');
async function addCat(fd: FormData) { 'use server'; const { sb } = await guard(); const en = String(fd.get('en') || '').trim(); if (!en) return;
  const { data: l } = await sb.from('categories').select('sort_order').order('sort_order', { ascending: false }).limit(1);
  await sb.from('categories').insert({ slug: `${slugify(en)}-${crypto.randomUUID().slice(0, 3)}`, name_en: en, name_hi: String(fd.get('hi') || '').trim() || null, description_en: String(fd.get('desc') || '') || null, sort_order: (l?.[0]?.sort_order ?? 0) + 1 }); done(); }
async function saveCat(fd: FormData) { 'use server'; const { sb } = await guard(); const en = String(fd.get('en') || '').trim(); if (!en) return;
  await sb.from('categories').update({ name_en: en, name_hi: String(fd.get('hi') || '').trim() || null, description_en: String(fd.get('desc') || '') || null }).eq('id', String(fd.get('id'))); done(); }
async function delCat(fd: FormData) { 'use server'; const { sb } = await guard(); await sb.from('categories').delete().eq('id', String(fd.get('id'))); done(); }
async function moveCat(fd: FormData) { 'use server'; const { sb } = await guard(); const { data } = await sb.from('categories').select('id,sort_order').order('sort_order');
  const i = (data || []).findIndex((c: any) => c.id === fd.get('id')), j = i + (fd.get('dir') === 'up' ? -1 : 1); if (!data || i < 0 || j < 0 || j >= data.length) return;
  await sb.from('categories').update({ sort_order: data[j].sort_order }).eq('id', data[i].id); await sb.from('categories').update({ sort_order: data[i].sort_order }).eq('id', data[j].id); done(); }
async function addSub(fd: FormData) { 'use server'; const { sb } = await guard(); const en = String(fd.get('en') || '').trim(); if (!en) return;
  await sb.from('subcategories').insert({ category_id: String(fd.get('cat')), slug: `${slugify(en)}-${crypto.randomUUID().slice(0, 3)}`, name_en: en, name_hi: String(fd.get('hi') || '').trim() || null }); done(); }
async function delSub(fd: FormData) { 'use server'; const { sb } = await guard(); await sb.from('subcategories').delete().eq('id', String(fd.get('id'))); done(); }
async function renameSub(fd: FormData) { 'use server'; const { sb } = await guard(); const en = String(fd.get('en') || '').trim(); if (!en) return;
  await sb.from('subcategories').update({ name_en: en, name_hi: String(fd.get('hi') || '').trim() || null }).eq('id', String(fd.get('id'))); done(); }

export default async function Categories() {
  const { sb } = await getAdmin();
  const { data: cats } = await sb.from('categories').select('*, subcategories(*)').order('sort_order');
  return (<div className="space-y-8"><h1 className="text-3xl font-bold">Categories</h1>
    <form action={addCat} className="flex flex-wrap items-end gap-3 border border-line rounded-xl p-4 bg-card">
      <div><label className="label" htmlFor="ne">New category (English)</label><input id="ne" name="en" required className="input" /></div>
      <div><label className="label" htmlFor="nh">Hindi name</label><input id="nh" name="hi" lang="hi" className="input" /></div>
      <div><label className="label" htmlFor="nd">Short description</label><input id="nd" name="desc" className="input" /></div><button className="btn btn-primary">Add category</button></form>
    {(cats || []).map((c: any) => (<details key={c.id} className="border border-line rounded-xl p-4 bg-card"><summary className="cursor-pointer font-semibold">{c.name_en} <span className="opacity-60 font-normal">{c.name_hi} · {c.subcategories.length} subcategories</span></summary>
      <div className="mt-4 space-y-4">
        <form action={saveCat} className="flex flex-wrap items-end gap-3"><input type="hidden" name="id" value={c.id} />
          <div><label className="label" htmlFor={'e' + c.id}>English</label><input id={'e' + c.id} name="en" defaultValue={c.name_en} className="input" /></div>
          <div><label className="label" htmlFor={'h' + c.id}>Hindi</label><input id={'h' + c.id} name="hi" lang="hi" defaultValue={c.name_hi || ''} className="input" /></div>
          <div><label className="label" htmlFor={'d' + c.id}>Description</label><input id={'d' + c.id} name="desc" defaultValue={c.description_en || ''} className="input" /></div><button className="btn btn-primary">Save</button></form>
        <div className="flex gap-2">{['up', 'down'].map((d) => <form key={d} action={moveCat}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="dir" value={d} /><button className="btn btn-ghost !py-1">Move {d}</button></form>)}
          <details><summary className="btn btn-ghost !py-1 cursor-pointer">Delete</summary><form action={delCat} className="mt-2 text-sm"><input type="hidden" name="id" value={c.id} /><p className="mb-2">Delete this category and its subcategories? Books are kept.</p><button className="btn !py-1 bg-red-600 text-white">Yes, delete</button></form></details></div>
        <ul className="space-y-2">{[...c.subcategories].sort((a: any, b: any) => a.sort_order - b.sort_order).map((s: any) => (<li key={s.id} className="flex flex-wrap items-center gap-2">
          <form action={renameSub} className="flex gap-2"><input type="hidden" name="id" value={s.id} /><label className="sr-only" htmlFor={'se' + s.id}>Subcategory English</label><input id={'se' + s.id} name="en" defaultValue={s.name_en} className="input !w-48 !py-1" />
            <label className="sr-only" htmlFor={'sh' + s.id}>Subcategory Hindi</label><input id={'sh' + s.id} name="hi" lang="hi" defaultValue={s.name_hi || ''} className="input !w-40 !py-1" /><button className="btn btn-ghost !py-1">Rename</button></form>
          <form action={delSub}><input type="hidden" name="id" value={s.id} /><button className="btn btn-ghost !py-1">Remove</button></form></li>))}</ul>
        <form action={addSub} className="flex flex-wrap items-end gap-2"><input type="hidden" name="cat" value={c.id} />
          <div><label className="label" htmlFor={'ns' + c.id}>New subcategory</label><input id={'ns' + c.id} name="en" required className="input" /></div>
          <div><label className="label" htmlFor={'nsh' + c.id}>Hindi</label><input id={'nsh' + c.id} name="hi" lang="hi" className="input" /></div><button className="btn btn-primary">Add</button></form>
      </div></details>))}</div>);
}
