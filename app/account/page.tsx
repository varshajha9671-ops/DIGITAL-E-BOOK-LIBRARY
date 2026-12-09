'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase/client';

const tl = (b: any, lang?: string) => (b?.book_translations || []).find((x: any) => x.language === lang) || (b?.book_translations || [])[0];

export default function Account() {
  const sb = supabaseBrowser(); const router = useRouter();
  const [user, setUser] = useState<any>(null); const [ready, setReady] = useState(false);
  const [profile, setProfile] = useState<any>(null); const [favs, setFavs] = useState<any[]>([]); const [bms, setBms] = useState<any[]>([]); const [hist, setHist] = useState<any[]>([]);
  const [msg, setMsg] = useState(''); const [notes, setNotes] = useState<any[]>([]);

  async function load() {
    const { data } = await sb.auth.getUser(); const u = data.user; setUser(u);
    if (u) {
      const [p, f, b, h] = await Promise.all([
        sb.from('profiles').select('display_name,notify_email,notify_site').eq('id', u.id).maybeSingle(),
        sb.from('favorites').select('books(id,book_translations(slug,title,language))').eq('user_id', u.id),
        sb.from('bookmarks').select('id,chapters(chapter_translations(slug,title,language))').eq('user_id', u.id),
        sb.from('reading_progress').select('language,percent,updated_at,books(id,book_translations(slug,title,language))').eq('user_id', u.id).order('updated_at', { ascending: false }).limit(20)]);
      const { data: nn } = await sb.from('notifications').select('id,title,link,read,created_at').eq('user_id', u.id).order('created_at', { ascending: false }).limit(20); setNotes(nn || []);
      setProfile(p.data); setFavs((f.data || []).map((x: any) => x.books).filter(Boolean));
      setBms((b.data || []).map((x: any) => ({ id: x.id, tr: x.chapters?.chapter_translations?.[0] })).filter((x: any) => x.tr)); setHist(h.data || []);
    } else {
      let ids: string[] = []; try { ids = JSON.parse(localStorage.getItem('favorites') || '[]'); } catch {}
      if (ids.length) { const { data: bk } = await sb.from('books').select('id,book_translations(slug,title,language)').in('id', ids); setFavs(bk || []); }
      try { setBms(JSON.parse(localStorage.getItem('bookmarks') || '[]').map((x: any) => ({ id: x.slug, tr: x })));} catch {}
    }
    setReady(true);
  }
  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

  async function saveProfile(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const fd = new FormData(e.currentTarget);
    const { error } = await sb.from('profiles').update({ display_name: String(fd.get('name')).slice(0, 80),
      notify_email: fd.get('ne') === 'on', notify_site: fd.get('ns') === 'on' }).eq('id', user.id);
    setMsg(error ? 'Could not save your settings.' : 'Settings saved.');
  }
  async function del() {
    if (!confirm('Delete your account and all saved favourites, bookmarks and reading history? This cannot be undone.')) return;
    const r = await fetch('/api/account', { method: 'DELETE' }); const j = await r.json().catch(() => ({}));
    if (r.ok) { await sb.auth.signOut(); router.push('/'); router.refresh(); } else setMsg(j.error || 'Could not delete the account.');
  }
  async function out() { await sb.auth.signOut(); router.push('/'); router.refresh(); }
  if (!ready) return <p role="status">Loading…</p>;

  const List = ({ title, items, empty }: any) => (<section className="space-y-2"><h2 className="text-xl font-bold">{title}</h2>{items.length ? <ul className="space-y-1">{items}</ul> : <p className="opacity-70">{empty}</p>}</section>);
  return (<div className="space-y-10 max-w-2xl">
    <h1 className="text-3xl font-bold">{user ? 'My account' : 'My library'}</h1>
    {!user && <p>You are reading as a guest. Favourites and bookmarks are saved in this browser only. <Link className="underline" href="/login">Sign in or create an account</Link> to keep them across devices.</p>}
    {msg && <p role="status" className="text-accent font-semibold">{msg}</p>}
    {user && profile && <form onSubmit={saveProfile} className="space-y-3 border border-line rounded-xl p-4 bg-card"><h2 className="text-xl font-bold">Profile and notifications</h2>
      <div><label className="label" htmlFor="nm">Display name</label><input id="nm" name="name" defaultValue={profile.display_name || ''} className="input" /></div>
      <label className="flex gap-2 items-start"><input type="checkbox" name="ns" defaultChecked={profile.notify_site} className="mt-1" /> <span>Show me in-website notifications about new books, new chapters and library announcements.</span></label>
      <label className="flex gap-2 items-start"><input type="checkbox" name="ne" defaultChecked={profile.notify_email} className="mt-1" /> <span>Also email me about the same updates. You can turn this off at any time.</span></label>
      <button className="btn btn-primary">Save settings</button></form>}
    {user && <List title="Notifications" empty="No notifications." items={notes.map((n) => <li key={n.id} className={n.read ? 'opacity-60' : 'font-semibold'}>{n.link ? <Link className="underline" href={n.link} onClick={() => sb.from('notifications').update({ read: true }).eq('id', n.id).then(() => {})}>{n.title}</Link> : n.title}</li>)} />}
    <List title="Favourites" empty="No favourites yet." items={favs.map((b) => { const t = tl(b); return t && <li key={b.id}><Link className="underline" href={`/book/${t.slug}`}>{t.title}</Link></li>; })} />
    <List title="Bookmarked chapters" empty="No bookmarks yet." items={bms.map((b) => <li key={b.id}><Link className="underline" href={`/chapter/${b.tr.slug}`}>{b.tr.title}</Link></li>)} />
    {user && <List title="Reading history" empty="Nothing read yet while signed in." items={hist.map((h, i) => { const t = tl(h.books, h.language); return t && <li key={i}><Link className="underline" href={`/book/${t.slug}`}>{t.title}</Link> <span className="opacity-60">· {Math.round(h.percent || 0)}% of last chapter</span></li>; })} />}
    {user && <div className="flex flex-wrap gap-3 border-t border-line pt-6"><button className="btn btn-ghost" onClick={out}>Sign out</button><button className="btn bg-red-600 text-white" onClick={del}>Delete my account</button></div>}
  </div>);
}
