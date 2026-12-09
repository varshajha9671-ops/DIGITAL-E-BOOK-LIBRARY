'use client';
import { useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';
export default function ReportButton({ bookId, chapterId, pdf }: { bookId: string; chapterId?: string; pdf?: boolean }) {
  const [open, setOpen] = useState(false); const [msg, setMsg] = useState<string | null>(null);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const fd = new FormData(e.currentTarget); if (fd.get('website')) return;
    const { error } = await supabaseBrowser().from('reports').insert({ kind: String(fd.get('kind')), book_id: bookId, chapter_id: chapterId || null,
      reporter_email: String(fd.get('email') || '').slice(0, 200) || null, message: String(fd.get('message')).slice(0, 4000) });
    setMsg(error ? 'Could not send the report. Please try again.' : 'Thank you. Your report was sent to the administrator.'); if (!error) setOpen(false);
  }
  return (<div>
    <button className="underline" aria-expanded={open} onClick={() => setOpen(!open)}>Report a problem</button>
    {msg && <p role="status" className="mt-2">{msg}</p>}
    {open && <form onSubmit={submit} className="mt-3 space-y-3 max-w-md text-left">
      <div><label className="label" htmlFor="rk">What is the problem?</label><select id="rk" name="kind" className="input !text-black" defaultValue={pdf ? 'broken_pdf' : 'content'}>
        <option value="content">Inappropriate or wrong content</option><option value="broken_pdf">PDF or page does not open</option><option value="copyright">Copyright complaint</option></select></div>
      <div><label className="label" htmlFor="rm">Details (for copyright: who owns the work and where it is shown)</label><textarea id="rm" name="message" required rows={4} maxLength={4000} className="input !text-black" /></div>
      <div><label className="label" htmlFor="re">Your email (optional, so we can reply)</label><input id="re" name="email" type="email" className="input !text-black" /></div>
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <button className="btn btn-primary">Send report</button></form>}
  </div>);
}
