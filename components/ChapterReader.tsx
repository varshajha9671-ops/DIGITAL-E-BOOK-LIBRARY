'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { supabaseBrowser } from '@/lib/supabase/client';
import { DEFAULT_PREFS, THEMES, type Prefs } from './ReaderPrefs';
import ReportButton from './ReportButton';

type Props = { bookId: string; chapterId: string; lang: string; slug: string; storySlug: string; storyTitle: string; title: string;
  paras: string[]; illustration: string | null; prev: { slug: string; title: string } | null; next: { slug: string; title: string } | null;
  otherSlug: string | null; warning: string | null; draft: boolean };

export default function ChapterReader(p: Props) {
  const sb = supabaseBrowser();
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [open, setOpen] = useState(false); const [pct, setPct] = useState(0);
  const [bm, setBm] = useState(false); const [userId, setUserId] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null); const timer = useRef<any>(null);

  useEffect(() => { // load preferences (local first, then account) and the bookmark state
    try { const s = localStorage.getItem('reader-prefs'); if (s) setPrefs({ ...DEFAULT_PREFS, ...JSON.parse(s) }); } catch {}
    sb.auth.getUser().then(async ({ data }) => {
      const u = data.user; setUserId(u?.id ?? null);
      if (u) {
        const { data: pr } = await sb.from('profiles').select('reading_prefs').eq('id', u.id).maybeSingle();
        if (pr?.reading_prefs && Object.keys(pr.reading_prefs).length) setPrefs((x) => ({ ...x, ...pr.reading_prefs }));
        const { data: b } = await sb.from('bookmarks').select('id').eq('user_id', u.id).eq('chapter_id', p.chapterId).limit(1); setBm(!!b?.length);
      } else { try { setBm((JSON.parse(localStorage.getItem('bookmarks') || '[]') as any[]).some((x) => x.slug === p.slug)); } catch {} }
    });
    let sid = 'anon'; try { sid = sessionStorage.getItem('sid') || crypto.randomUUID(); sessionStorage.setItem('sid', sid); } catch {}
    sb.rpc('record_event', { p_event: 'chapter_read', p_book: p.bookId, p_chapter: p.chapterId, p_lang: p.lang, p_session: sid + p.chapterId }).then(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.chapterId]);

  function update(patch: Partial<Prefs>) {
    const n = { ...prefs, ...patch }; setPrefs(n);
    try { localStorage.setItem('reader-prefs', JSON.stringify(n)); } catch {}
    if (userId) sb.from('profiles').update({ reading_prefs: n }).eq('id', userId).then(() => {});
  }
  useEffect(() => { // reading progress
    const f = () => {
      const el = document.documentElement; const max = el.scrollHeight - el.clientHeight;
      const v = max > 0 ? Math.min(100, Math.round((el.scrollTop / max) * 100)) : 100; setPct(v);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        if (p.draft) return;
        try { localStorage.setItem(`progress:${p.bookId}:${p.lang}`, p.slug); } catch {}
        if (userId) sb.from('reading_progress').upsert({ user_id: userId, book_id: p.bookId, language: p.lang, chapter_id: p.chapterId, percent: v, updated_at: new Date().toISOString() }).then(() => {});
      }, 1500);
    };
    f(); window.addEventListener('scroll', f, { passive: true }); return () => { window.removeEventListener('scroll', f); clearTimeout(timer.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, p.chapterId]);

  async function toggleBookmark() {
    if (userId) {
      if (bm) await sb.from('bookmarks').delete().eq('user_id', userId).eq('chapter_id', p.chapterId);
      else await sb.from('bookmarks').insert({ user_id: userId, book_id: p.bookId, chapter_id: p.chapterId });
    } else {
      let list: any[] = []; try { list = JSON.parse(localStorage.getItem('bookmarks') || '[]'); } catch {}
      list = bm ? list.filter((x) => x.slug !== p.slug) : [...list, { slug: p.slug, title: p.title, story: p.storyTitle }];
      try { localStorage.setItem('bookmarks', JSON.stringify(list)); } catch {}
    }
    setBm(!bm);
  }
  const th = THEMES[prefs.theme];
  const fam = prefs.family === 'serif' ? 'var(--font-read), var(--font-read-hi), Georgia, serif' : 'var(--font-ui), var(--font-ui-hi), system-ui, sans-serif';
  const Range = ({ id, label, min, max, step, v, k }: any) => (<div><label className="label" htmlFor={id}>{label}</label><input id={id} type="range" min={min} max={max} step={step} value={v} onChange={(e) => update({ [k]: +e.target.value } as any)} className="w-full" /></div>);

  return (
    <div ref={box} style={{ background: th.bg, color: th.fg }} className="-mx-4 -my-8 px-4 py-8 min-h-screen" lang={p.lang}>
      <div className="fixed top-16 inset-x-0 h-1 z-30 bg-black/10" role="progressbar" aria-label="Reading progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><div className="h-1 bg-accent" style={{ width: pct + '%' }} /></div>
      <div className="mx-auto flex flex-wrap items-center gap-2 mb-6" style={{ maxWidth: `${prefs.width}ch` }}>
        <Link href={`/book/${p.storySlug}`} className="underline mr-auto">← {p.storyTitle}</Link>
        <button className="btn btn-ghost !py-1" aria-pressed={bm} onClick={toggleBookmark}>{bm ? '★ Bookmarked' : '☆ Bookmark'}</button>
        <button className="btn btn-ghost !py-1" aria-expanded={open} onClick={() => setOpen(!open)}>Aa Reading settings</button>
        <button className="btn btn-ghost !py-1" onClick={() => document.fullscreenElement ? document.exitFullscreen() : box.current?.requestFullscreen()}>Full screen</button>
      </div>
      {open && <div className="mx-auto mb-6 rounded-xl border border-current/20 p-4 grid sm:grid-cols-2 gap-4" style={{ maxWidth: `${prefs.width}ch` }} role="group" aria-label="Reading settings">
        <Range id="fs" label={`Font size: ${prefs.size}px`} min={14} max={34} step={1} v={prefs.size} k="size" />
        <Range id="ls" label={`Line spacing: ${prefs.leading}`} min={1.3} max={2.4} step={0.1} v={prefs.leading} k="leading" />
        <Range id="rw" label={`Reading width: ${prefs.width} characters`} min={40} max={100} step={2} v={prefs.width} k="width" />
        <div><label className="label" htmlFor="ff">Font</label><select id="ff" className="input !text-black" value={prefs.family} onChange={(e) => update({ family: e.target.value as any })}><option value="serif">Serif (book style)</option><option value="sans">Sans-serif</option></select></div>
        <div className="sm:col-span-2 flex gap-2" role="radiogroup" aria-label="Theme">{(['light', 'dark', 'sepia'] as const).map((t) => (
          <button key={t} role="radio" aria-checked={prefs.theme === t} onClick={() => update({ theme: t })} className="btn !py-1 border-2" style={{ background: THEMES[t].bg, color: THEMES[t].fg, borderColor: prefs.theme === t ? '#0E6B6B' : 'transparent' }}>{t[0].toUpperCase() + t.slice(1)}</button>))}
          <button className="btn btn-ghost !py-1 ml-auto" onClick={() => update(DEFAULT_PREFS)}>Reset</button></div></div>}
      <article className="mx-auto" style={{ maxWidth: `${prefs.width}ch`, fontSize: prefs.size, lineHeight: prefs.leading, fontFamily: fam }}>
        {p.draft && <p className="rounded border border-current/30 p-2 text-sm mb-4" style={{ fontFamily: 'var(--font-ui)' }}>Draft preview — visitors cannot see this chapter yet.</p>}
        {p.warning && <p className="rounded border border-current/30 p-2 text-sm mb-4" style={{ fontFamily: 'var(--font-ui)' }}>Content note: {p.warning}</p>}
        <h1 className="font-bold mb-6" style={{ fontSize: '1.7em', lineHeight: 1.25 }}>{p.title}</h1>
        {p.illustration && /* eslint-disable-next-line @next/next/no-img-element */ <img src={p.illustration} alt="" loading="lazy" className="rounded-lg mb-6 w-full" />}
        {p.paras.length ? p.paras.map((t, i) => <p key={i} className="mb-[1em]">{t}</p>) : <p className="opacity-70">This chapter has no text yet.</p>}
      </article>
      <nav aria-label="Chapters" className="mx-auto mt-10 flex justify-between gap-3" style={{ maxWidth: `${prefs.width}ch` }}>
        {p.prev ? <Link className="btn btn-ghost" href={`/chapter/${p.prev.slug}`}>‹ {p.prev.title}</Link> : <span />}
        {p.next ? <Link className="btn btn-primary" href={`/chapter/${p.next.slug}`}>{p.next.title} ›</Link> : <Link className="btn btn-primary" href={`/book/${p.storySlug}`}>Back to story</Link>}
      </nav>
      <div className="mx-auto mt-6 flex flex-wrap gap-3 text-sm" style={{ maxWidth: `${prefs.width}ch` }}>
        {p.otherSlug ? <Link className="underline" href={`/chapter/${p.otherSlug}`}>{p.lang === 'hi' ? 'Read this chapter in English' : 'यह अध्याय हिंदी में पढ़ें'}</Link>
          : <span>{p.lang === 'hi' ? 'This chapter is not available in English yet.' : 'यह अध्याय अभी हिंदी में उपलब्ध नहीं है।'}</span>}
        <ReportButton bookId={p.bookId} chapterId={p.chapterId} />
      </div>
    </div>
  );
}
