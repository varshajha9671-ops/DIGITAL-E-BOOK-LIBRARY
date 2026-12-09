import { NextResponse } from 'next/server';
import { getAdmin } from '@/lib/admin';
const q = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;
export async function GET() {
  const { sb, isAdmin } = await getAdmin(); if (!isAdmin) return new NextResponse('Forbidden', { status: 403 });
  const { data } = await sb.from('books').select('id,kind,status,publish_at,published_on,featured,editors_choice,allow_download,tags,content_warning,est_minutes,created_at,updated_at,author_name,authors(name_en),book_translations(language,title,slug,description,pdf_path,page_count),book_categories(categories(name_en))').order('created_at');
  const head = ['book_group_id', 'kind', 'status', 'publish_at', 'published_on', 'featured', 'editors_choice', 'allow_download', 'author', 'categories', 'tags', 'content_warning', 'est_minutes', 'language', 'title', 'slug', 'description', 'pdf_path', 'page_count', 'created_at', 'updated_at'];
  const rows: string[] = [head.join(',')];
  for (const b of data || []) for (const t of (b as any).book_translations) rows.push([b.id, b.kind, b.status, b.publish_at, b.published_on, b.featured, b.editors_choice, b.allow_download, (b as any).authors?.name_en || b.author_name,
    (b as any).book_categories.map((c: any) => c.categories?.name_en).join('; '), (b.tags || []).join('; '), b.content_warning, b.est_minutes, t.language, t.title, t.slug, t.description, t.pdf_path, t.page_count, b.created_at, b.updated_at].map(q).join(','));
  return new NextResponse('\uFEFF' + rows.join('\n'), { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="books-${new Date().toISOString().slice(0, 10)}.csv"` } }); // BOM keeps Hindi readable in Excel
}
