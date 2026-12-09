import type { MetadataRoute } from 'next';
import { createClient } from '@supabase/supabase-js';
export const revalidate = 3600;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
  const { data } = await sb.from('book_translations').select('slug,updated_at');
  const { data: ch } = await sb.from('chapter_translations').select('slug,updated_at');
  return [{ url: site, changeFrequency: 'daily' }, { url: `${site}/library`, changeFrequency: 'daily' },
    ...(data || []).map((b: any) => ({ url: `${site}/book/${b.slug}`, lastModified: b.updated_at })),
    ...(ch || []).map((c: any) => ({ url: `${site}/chapter/${c.slug}`, lastModified: c.updated_at }))];
}
