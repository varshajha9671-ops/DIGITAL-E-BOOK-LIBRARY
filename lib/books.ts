import type { Lang } from './i18n';
const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const fileUrl = (bucket: string, path?: string | null) =>
  path ? `${base}/storage/v1/object/public/${bucket}/${path}` : null;

// Pick the translation in the visitor's language; fall back to the other one for display only.
export function pickTr(book: any, lang: Lang) {
  const trs = book.book_translations || [];
  return trs.find((x: any) => x.language === lang) || trs[0] || null;
}
export const slugify = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'book';
export const BOOK_SELECT =
  '*, book_translations(*), authors(slug,name_en,name_hi), book_categories(categories(slug,name_en,name_hi))';

export const readMinutes = (text: string) => Math.max(1, Math.round((text || '').trim().split(/\s+/).filter(Boolean).length / 200));
export const paragraphs = (text: string) => (text || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
