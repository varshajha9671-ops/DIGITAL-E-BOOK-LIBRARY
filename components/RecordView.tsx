'use client';
import { useEffect } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';
// Records one real view per visitor session per book (the database also de-duplicates).
export default function RecordView({ bookId, lang, event = 'book_view' }: { bookId: string; lang: string; event?: string }) {
  useEffect(() => {
    let sid = ''; try { sid = sessionStorage.getItem('sid') || crypto.randomUUID(); sessionStorage.setItem('sid', sid); } catch { sid = 'anon'; }
    supabaseBrowser().rpc('record_event', { p_event: event, p_book: bookId, p_chapter: null, p_lang: lang, p_session: sid }).then(() => {});
  }, [bookId, lang, event]);
  return null;
}
