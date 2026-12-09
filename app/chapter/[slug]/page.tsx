import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { supabaseServer } from '@/lib/supabase/server';
import { fileUrl, paragraphs } from '@/lib/books';
import ChapterReader from '@/components/ChapterReader';

async function load(slug: string) {
  const sb = supabaseServer();
  const { data: ct } = await sb.from('chapter_translations').select('*, chapters(*, stories(book_id))').eq('slug', slug).maybeSingle();
  if (!ct) return null;
  const ch = ct.chapters; const bookId = ch.stories.book_id;
  const { data: bt } = await sb.from('book_translations').select('slug,title').eq('book_id', bookId).eq('language', ct.language).maybeSingle();
  const { data: book } = await sb.from('books').select('id,status,content_warning,cover_path').eq('id', bookId).maybeSingle();
  if (!bt || !book) return null;
  return { sb, ct, ch, bt, book, bookId };
}
export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const d = await load(params.slug); if (!d) return {};
  return { title: `${d.ct.title} — ${d.bt.title}`, description: (d.ct.content || '').slice(0, 155).replace(/\s+/g, ' '),
    alternates: { canonical: `/chapter/${d.ct.slug}` }, openGraph: { type: 'article', images: fileUrl('covers', d.book.cover_path) ? [fileUrl('covers', d.book.cover_path)!] : [] } };
}
export default async function ChapterPage({ params }: { params: { slug: string } }) {
  const d = await load(params.slug); if (!d) notFound();
  const { sb, ct, ch, bt, book, bookId } = d;
  const { data: list } = await sb.from('live_chapters').select('id,position,slug,title').eq('story_id', ch.story_id).eq('language', ct.language).order('position');
  const i = (list || []).findIndex((c: any) => c.id === ch.id);
  const { data: other } = await sb.from('chapter_translations').select('slug').eq('chapter_id', ch.id).neq('language', ct.language).maybeSingle();
  const isDraft = !(book.status !== 'draft' && (ch.status === 'published' || (ch.status === 'scheduled' && ch.publish_at && new Date(ch.publish_at) <= new Date())));
  return <ChapterReader bookId={bookId} chapterId={ch.id} lang={ct.language} slug={ct.slug} storySlug={bt.slug} storyTitle={bt.title} title={ct.title}
    paras={paragraphs(ct.content || '')} illustration={fileUrl('covers', ct.illustration_path)}
    prev={i > 0 ? list![i - 1] : null} next={i >= 0 && i < (list?.length ?? 0) - 1 ? list![i + 1] : null}
    otherSlug={other?.slug ?? null} warning={book.content_warning} draft={isDraft} />;
}
