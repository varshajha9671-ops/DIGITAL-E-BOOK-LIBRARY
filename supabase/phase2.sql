-- Phase 2 additions. Run AFTER schema.sql (Supabase -> SQL Editor).
create unique index if not exists chapter_translations_slug_key on public.chapter_translations(slug);

-- Admin-only: set an author's "verified" flag cannot be changed by anyone else (admin policy already covers it).
-- Chapters per story, in order, only live ones, for public pages:
create or replace view public.live_chapters as
  select c.id, c.story_id, c.position, ct.language, ct.slug, ct.title, c.created_at
  from public.chapters c join public.chapter_translations ct on ct.chapter_id = c.id
  where public.is_live(c.status, c.publish_at);
alter view public.live_chapters set (security_invoker = on);  -- respects RLS of the caller

-- Trending in the last N days, restricted to stories or all books (real events only)
create or replace function public.trending(p_days int, p_kind text default null, p_limit int default 8)
returns table(book_id uuid, views bigint) language sql stable security definer set search_path = public as $$
  select e.book_id, count(*) from analytics_events e
  join books b on b.id = e.book_id and is_live(b.status, b.publish_at) and (p_kind is null or b.kind = p_kind)
  where e.event = 'book_view' and e.created_at > now() - make_interval(days => p_days)
  group by e.book_id order by 2 desc limit p_limit;
$$;
grant execute on function public.trending(int,text,int) to anon, authenticated;

-- Moderation helper counts are already in admin_stats(). Nothing else needed for reviews/reports.

-- Tighten: a chapter is public only if its story is live too (prevents leaks of chapters of unpublished stories)
drop policy if exists "public read chapters" on public.chapters;
create policy "public read chapters" on public.chapters for select using (
  public.is_live(status, publish_at) and exists (
    select 1 from public.stories s join public.books b on b.id = s.book_id
    where s.id = story_id and public.is_live(b.status, b.publish_at)));
