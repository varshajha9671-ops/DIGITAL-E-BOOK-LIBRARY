import { notFound } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase/server';
import { fileUrl } from '@/lib/books';
import PdfReader from '@/components/PdfReader';

export const metadata = { robots: { index: false } }; // book page is the indexable URL; avoids duplicate content

export default async function Read({ params }: { params: { slug: string } }) {
  const sb = supabaseServer();
  const { data: tr } = await sb.from('book_translations').select('*, books(allow_download)').eq('slug', params.slug).maybeSingle();
  if (!tr || !tr.pdf_path) notFound();
  const { data: other } = await sb.from('book_translations').select('slug,language').eq('book_id', tr.book_id).neq('language', tr.language).maybeSingle();
  return <PdfReader url={fileUrl('pdfs', tr.pdf_path)!} title={tr.title} slug={tr.slug} bookId={tr.book_id} lang={tr.language}
    otherSlug={other?.slug || null} allowDownload={!!tr.books?.allow_download} />;
}
