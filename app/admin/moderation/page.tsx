import { revalidatePath } from 'next/cache';
import { getAdmin } from '@/lib/admin';
import { notifySite } from '@/lib/notify';
import { emailOptedInReaders, emailConfigured } from '@/lib/email';
export const dynamic = 'force-dynamic';
async function guard() { const a = await getAdmin(); if (!a.isAdmin) throw new Error('forbidden'); return a; }
async function review(fd: FormData) { 'use server'; const { sb } = await guard(); const s = String(fd.get('status')); if (!['approved', 'rejected'].includes(s)) return;
  await sb.from('reviews').update({ status: s }).eq('id', String(fd.get('id'))); revalidatePath('/', 'layout'); }
async function report(fd: FormData) { 'use server'; const { sb } = await guard(); const s = String(fd.get('status')); if (!['resolved', 'dismissed'].includes(s)) return;
  await sb.from('reports').update({ status: s }).eq('id', String(fd.get('id'))); revalidatePath('/admin/moderation'); }
async function announce(fd: FormData) { 'use server'; const { sb } = await guard(); const title = String(fd.get('title') || '').trim(); if (!title) return;
  await sb.from('announcements').insert({ title, body: String(fd.get('body') || '') || null }); await notifySite(sb, { kind: 'announcement', title });
  if (fd.get('email') === 'on') await emailOptedInReaders(title, String(fd.get('body') || title)); revalidatePath('/', 'layout'); }
async function endAnnouncement(fd: FormData) { 'use server'; const { sb } = await guard(); await sb.from('announcements').update({ active: false }).eq('id', String(fd.get('id'))); revalidatePath('/', 'layout'); }
const B = (act: any, id: string, name: string, val: string, label: string) => (<form action={act}><input type="hidden" name="id" value={id} /><input type="hidden" name={name} value={val} /><button className="btn btn-ghost !py-1">{label}</button></form>);

export default async function Moderation() {
  const { sb } = await getAdmin();
  const { data: reviews } = await sb.from('reviews').select('id,rating,body,created_at,books(book_translations(title))').eq('status', 'pending').order('created_at');
  const { data: reports } = await sb.from('reports').select('id,kind,message,reporter_email,created_at,books(book_translations(title,slug))').eq('status', 'open').order('created_at');
  const { data: ann } = await sb.from('announcements').select('*').eq('active', true).order('created_at', { ascending: false });
  const nm = (b: any) => b?.book_translations?.[0]?.title ?? '(deleted book)';
  return (<div className="space-y-10"><h1 className="text-3xl font-bold">Moderation</h1>
    <section><h2 className="text-xl font-bold mb-3">Reviews waiting for approval</h2>
      {reviews?.length ? <ul className="space-y-3">{reviews.map((r: any) => <li key={r.id} className="border border-line rounded-xl p-3 bg-card"><p className="font-semibold">{nm(r.books)} — {r.rating}/5</p><p>{r.body}</p><div className="flex gap-2 mt-2">{B(review, r.id, 'status', 'approved', 'Approve')}{B(review, r.id, 'status', 'rejected', 'Reject')}</div></li>)}</ul> : <p className="opacity-70">No reviews waiting.</p>}</section>
    <section><h2 className="text-xl font-bold mb-3">Open reports</h2>
      {reports?.length ? <ul className="space-y-3">{reports.map((r: any) => <li key={r.id} className="border border-line rounded-xl p-3 bg-card"><p className="font-semibold">{r.kind.replace('_', ' ')} — {nm(r.books)}</p><p className="whitespace-pre-line">{r.message}</p>{r.reporter_email && <p className="text-sm opacity-70">From: {r.reporter_email}</p>}<div className="flex gap-2 mt-2">{B(report, r.id, 'status', 'resolved', 'Mark resolved')}{B(report, r.id, 'status', 'dismissed', 'Dismiss')}</div></li>)}</ul> : <p className="opacity-70">No open reports.</p>}</section>
    <section><h2 className="text-xl font-bold mb-3">Library announcements</h2>
      <form action={announce} className="space-y-2 max-w-lg border border-line rounded-xl p-4 bg-card"><div><label className="label" htmlFor="at">Title</label><input id="at" name="title" required className="input" /></div>
        <div><label className="label" htmlFor="ab">Details (optional)</label><textarea id="ab" name="body" rows={2} className="input" /></div>{emailConfigured() ? <label className="flex gap-2"><input type="checkbox" name="email" /> Also email readers who chose email updates</label> : <p className="text-sm opacity-70">Email sending is off. See README to turn it on.</p>}<button className="btn btn-primary">Publish announcement</button></form>
      <ul className="mt-4 space-y-2">{(ann || []).map((a: any) => <li key={a.id} className="flex items-center gap-3"><span className="mr-auto">{a.title}</span>{B(endAnnouncement, a.id, 'x', '1', 'End')}</li>)}</ul></section></div>);
}
