-- Phase 3 additions. Run AFTER schema.sql and phase2.sql.

-- ---------- error log (monitoring) ----------
create table if not exists public.error_logs (
  id bigint generated always as identity primary key,
  source text not null, message text not null check (char_length(message) <= 2000),
  url text, user_agent text, created_at timestamptz not null default now()
);
alter table public.error_logs enable row level security;
create policy "admin all" on public.error_logs for all using (public.is_admin()) with check (public.is_admin());
create policy "anyone log" on public.error_logs for insert with check (true);

-- ---------- restore an older version of a book / translation / chapter ----------
-- Revisions are saved automatically on every edit. Restoring also saves the current state as a new revision, so a restore can be undone.
create or replace function public.restore_revision(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare r public.revisions%rowtype;
begin
  if not is_admin() then raise exception 'forbidden'; end if;
  select * into r from revisions where id = p_id; if not found then raise exception 'revision not found'; end if;
  if r.table_name = 'books' then
    update books b set author_id=x.author_id, author_name=x.author_name, cover_path=x.cover_path, status=x.status, publish_at=x.publish_at,
      published_on=x.published_on, featured=x.featured, editors_choice=x.editors_choice, allow_download=x.allow_download, tags=x.tags,
      content_warning=x.content_warning, est_minutes=x.est_minutes from jsonb_populate_record(null::public.books, r.snapshot) x where b.id = r.row_id;
  elsif r.table_name = 'book_translations' then
    update book_translations b set title=x.title, description=x.description, pdf_path=x.pdf_path, page_count=x.page_count
      from jsonb_populate_record(null::public.book_translations, r.snapshot) x where b.id = r.row_id;
  elsif r.table_name = 'chapters' then
    update chapters b set position=x.position, status=x.status, publish_at=x.publish_at
      from jsonb_populate_record(null::public.chapters, r.snapshot) x where b.id = r.row_id;
  elsif r.table_name = 'chapter_translations' then
    update chapter_translations b set title=x.title, content=x.content, illustration_path=x.illustration_path
      from jsonb_populate_record(null::public.chapter_translations, r.snapshot) x where b.id = r.row_id;
  else raise exception 'unsupported table'; end if;
  insert into activity_log(user_id, action, detail) values (auth.uid(), 'revision_restored', jsonb_build_object('revision', p_id));
end $$;
grant execute on function public.restore_revision(uuid) to authenticated;
