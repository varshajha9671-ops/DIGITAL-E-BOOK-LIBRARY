-- =====================================================================
-- Digital E-Book Library : database schema (Supabase / PostgreSQL)
-- Run this whole file once: Supabase -> SQL Editor -> New query -> Run
-- =====================================================================
create extension if not exists pgcrypto;

-- ---------- PROFILES / ROLES ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  role text not null default 'reader' check (role in ('reader','admin')),
  notify_email boolean not null default false,
  notify_site  boolean not null default false,
  reading_prefs jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, display_name) values (new.id, split_part(new.email,'@',1));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- ---------- AUTHORS ----------
create table public.authors (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name_en text, name_hi text, bio_en text, bio_hi text,
  photo_path text,
  social jsonb not null default '{}'::jsonb,
  verified boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- CATEGORIES ----------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name_en text not null, name_hi text,
  description_en text, description_hi text,
  image_path text,
  sort_order int not null default 0
);
create table public.subcategories (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete cascade,
  slug text unique not null,
  name_en text not null, name_hi text,
  sort_order int not null default 0
);

-- ---------- BOOKS (one row = one work; books.id is the "Book Group ID") ----------
create table public.books (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'pdf' check (kind in ('pdf','story')),
  author_id uuid references public.authors(id) on delete set null,
  author_name text,
  cover_path text,
  status text not null default 'draft' check (status in ('draft','published','scheduled')),
  publish_at timestamptz,
  published_on date,
  featured boolean not null default false,
  editors_choice boolean not null default false,
  allow_download boolean not null default false,
  tags text[] not null default '{}',
  content_warning text,
  est_minutes int,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.book_translations (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books(id) on delete cascade,
  language text not null check (language in ('hi','en')),
  slug text unique not null,
  title text not null,
  description text,
  pdf_path text,
  page_count int,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (book_id, language)
);
create table public.book_categories (
  book_id uuid references public.books(id) on delete cascade,
  category_id uuid references public.categories(id) on delete cascade,
  primary key (book_id, category_id)
);
create table public.book_subcategories (
  book_id uuid references public.books(id) on delete cascade,
  subcategory_id uuid references public.subcategories(id) on delete cascade,
  primary key (book_id, subcategory_id)
);
create table public.related_books (
  book_id uuid references public.books(id) on delete cascade,
  related_id uuid references public.books(id) on delete cascade,
  primary key (book_id, related_id)
);

-- ---------- STORIES (website-native chapters) ----------
create table public.stories (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null unique references public.books(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table public.chapters (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.stories(id) on delete cascade,
  position int not null default 0,
  status text not null default 'draft' check (status in ('draft','published','scheduled')),
  publish_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.chapter_translations (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters(id) on delete cascade,
  language text not null check (language in ('hi','en')),
  slug text not null,
  title text not null,
  content text,
  illustration_path text,
  updated_at timestamptz not null default now(),
  unique (chapter_id, language)
);

-- ---------- READER DATA ----------
create table public.favorites (
  user_id uuid references auth.users(id) on delete cascade,
  book_id uuid references public.books(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, book_id)
);
create table public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete cascade,
  chapter_id uuid references public.chapters(id) on delete cascade,
  page int,
  created_at timestamptz not null default now()
);
create table public.reading_progress (
  user_id uuid references auth.users(id) on delete cascade,
  book_id uuid references public.books(id) on delete cascade,
  language text not null default 'en',
  chapter_id uuid references public.chapters(id) on delete set null,
  page int, percent numeric(5,2),
  updated_at timestamptz not null default now(),
  primary key (user_id, book_id, language)
);

-- ---------- MODERATION ----------
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  body text check (char_length(body) <= 2000),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  unique (book_id, user_id)
);
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('content','broken_pdf','copyright')),
  book_id uuid references public.books(id) on delete cascade,
  chapter_id uuid references public.chapters(id) on delete cascade,
  reporter_email text,
  message text not null check (char_length(message) <= 4000),
  status text not null default 'open' check (status in ('open','resolved','dismissed')),
  created_at timestamptz not null default now()
);
create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text, email text not null,
  message text not null check (char_length(message) <= 4000),
  created_at timestamptz not null default now()
);
create table public.newsletter_subscribers (
  email text primary key,
  confirmed boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- NOTIFICATIONS / ANNOUNCEMENTS ----------
create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null, body text, active boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null, title text not null, link text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- ANALYTICS (real events only) ----------
create table public.analytics_events (
  id bigint generated always as identity primary key,
  event text not null check (event in ('book_view','read_open','chapter_read')),
  book_id uuid references public.books(id) on delete cascade,
  chapter_id uuid references public.chapters(id) on delete cascade,
  language text,
  session_id text,
  created_at timestamptz not null default now()
);
create index on public.analytics_events (book_id, created_at);

-- ---------- REVISIONS / ACTIVITY ----------
create table public.revisions (
  id uuid primary key default gen_random_uuid(),
  table_name text not null, row_id uuid not null,
  snapshot jsonb not null, edited_by uuid,
  created_at timestamptz not null default now()
);
create table public.activity_log (
  id bigint generated always as identity primary key,
  user_id uuid, action text not null, detail jsonb,
  created_at timestamptz not null default now()
);

create or replace function public.touch_and_revise() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.updated_at = now();
  insert into public.revisions(table_name,row_id,snapshot,edited_by)
  values (tg_table_name, old.id, to_jsonb(old), auth.uid());
  return new;
end $$;
create trigger rev_books before update on public.books for each row execute function public.touch_and_revise();
create trigger rev_bt before update on public.book_translations for each row execute function public.touch_and_revise();
create trigger rev_ch before update on public.chapters for each row execute function public.touch_and_revise();
create trigger rev_ct before update on public.chapter_translations for each row execute function public.touch_and_revise();

-- ---------- "is it live?" (supports scheduled publishing without a cron job) ----------
create or replace function public.is_live(s text, at timestamptz) returns boolean
language sql stable as $$
  select s = 'published' or (s = 'scheduled' and at is not null and at <= now());
$$;

-- ---------- ANALYTICS FUNCTIONS ----------
create or replace function public.record_event(p_event text, p_book uuid, p_chapter uuid, p_lang text, p_session text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from analytics_events where session_id = p_session and event = p_event
             and book_id = p_book and created_at > now() - interval '30 minutes') then return; end if;
  insert into analytics_events(event,book_id,chapter_id,language,session_id)
  values (p_event,p_book,p_chapter,p_lang,p_session);
end $$;

create or replace function public.popular_books(p_days int default 30, p_limit int default 12)
returns table(book_id uuid, views bigint) language sql stable security definer set search_path = public as $$
  select e.book_id, count(*) from analytics_events e
  join books b on b.id = e.book_id and is_live(b.status, b.publish_at)
  where e.event = 'book_view' and e.created_at > now() - make_interval(days => p_days)
  group by e.book_id order by 2 desc limit p_limit;
$$;

create or replace function public.admin_stats() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'forbidden'; end if;
  return jsonb_build_object(
    'books_published', (select count(*) from books where is_live(status,publish_at)),
    'books_draft', (select count(*) from books where status='draft'),
    'readers', (select count(*) from profiles where role='reader'),
    'views_total', (select count(*) from analytics_events where event='book_view'),
    'views_hi', (select count(*) from analytics_events where event='book_view' and language='hi'),
    'views_en', (select count(*) from analytics_events where event='book_view' and language='en'),
    'pending_reviews', (select count(*) from reviews where status='pending'),
    'open_reports', (select count(*) from reports where status='open'),
    'top_books', coalesce((select jsonb_agg(t) from (
        select bt.title, count(*) views from analytics_events e
        join book_translations bt on bt.book_id=e.book_id and bt.language=coalesce(e.language,'en')
        where e.event='book_view' group by bt.title order by 2 desc limit 5) t), '[]'::jsonb)
  );
end $$;

-- ---------- ROW LEVEL SECURITY ----------
do $$ declare t text; begin
  for t in select unnest(array['profiles','authors','categories','subcategories','books','book_translations',
    'book_categories','book_subcategories','related_books','stories','chapters','chapter_translations',
    'favorites','bookmarks','reading_progress','reviews','reports','contact_messages','newsletter_subscribers',
    'announcements','notifications','analytics_events','revisions','activity_log'])
  loop execute format('alter table public.%I enable row level security', t); end loop;
end $$;

do $$ declare t text; begin
  for t in select unnest(array['authors','categories','subcategories','books','book_translations','book_categories',
    'book_subcategories','related_books','stories','chapters','chapter_translations','reviews','reports',
    'contact_messages','newsletter_subscribers','announcements','notifications','analytics_events','revisions','activity_log','profiles'])
  loop execute format('create policy "admin all" on public.%I for all using (public.is_admin()) with check (public.is_admin())', t); end loop;
end $$;

create policy "public read authors" on public.authors for select using (true);
create policy "public read categories" on public.categories for select using (true);
create policy "public read subcategories" on public.subcategories for select using (true);
create policy "public read books" on public.books for select using (public.is_live(status, publish_at));
create policy "public read translations" on public.book_translations for select
  using (exists (select 1 from public.books b where b.id = book_id and public.is_live(b.status,b.publish_at)));
create policy "public read book_categories" on public.book_categories for select using (true);
create policy "public read book_subcategories" on public.book_subcategories for select using (true);
create policy "public read related" on public.related_books for select using (true);
create policy "public read stories" on public.stories for select using (true);
create policy "public read chapters" on public.chapters for select using (public.is_live(status, publish_at));
create policy "public read chapter_tr" on public.chapter_translations for select
  using (exists (select 1 from public.chapters c where c.id = chapter_id and public.is_live(c.status,c.publish_at)));
create policy "public read approved reviews" on public.reviews for select using (status = 'approved');
create policy "public read announcements" on public.announcements for select using (active);

create policy "own profile read" on public.profiles for select using (id = auth.uid());
create policy "own profile update" on public.profiles for update using (id = auth.uid())
  with check (id = auth.uid() and role = (select role from public.profiles where id = auth.uid()));
create policy "own favorites" on public.favorites for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own bookmarks" on public.bookmarks for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own progress" on public.reading_progress for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own notifications" on public.notifications for select using (user_id = auth.uid());
create policy "own notifications update" on public.notifications for update using (user_id = auth.uid());
create policy "own reviews read" on public.reviews for select using (user_id = auth.uid());
create policy "own reviews insert" on public.reviews for insert with check (user_id = auth.uid() and status = 'pending');

create policy "anyone reports" on public.reports for insert with check (status = 'open');
create policy "anyone contact" on public.contact_messages for insert with check (true);
create policy "anyone subscribe" on public.newsletter_subscribers for insert with check (confirmed = false);

grant execute on function public.record_event(text,uuid,uuid,text,text) to anon, authenticated;
grant execute on function public.popular_books(int,int) to anon, authenticated;
grant execute on function public.admin_stats() to authenticated;

-- ---------- STORAGE (size + type limits enforced server-side by Supabase) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('covers','covers', true, 5242880,  array['image/jpeg','image/png','image/webp']),
  ('pdfs',  'pdfs',   true, 52428800, array['application/pdf']),
  ('author-photos','author-photos', true, 3145728, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy "public read files" on storage.objects for select using (bucket_id in ('covers','pdfs','author-photos'));
create policy "admin write files" on storage.objects for insert with check (bucket_id in ('covers','pdfs','author-photos') and public.is_admin());
create policy "admin update files" on storage.objects for update using (public.is_admin());
create policy "admin delete files" on storage.objects for delete using (public.is_admin());

-- ---------- STARTER CATEGORIES (structure only, no fake books) ----------
insert into public.categories (slug,name_en,name_hi,sort_order) values
 ('emotional','Emotional Stories','भावनात्मक कहानियाँ',1),
 ('love','Love Stories','प्रेम कहानियाँ',2),
 ('suspense','Suspense Stories','रहस्य कहानियाँ',3),
 ('environment','Environment Stories','पर्यावरण कहानियाँ',4),
 ('motivational','Motivational Stories','प्रेरक कहानियाँ',5),
 ('horror','Horror Stories','डरावनी कहानियाँ',6),
 ('adventure','Adventure Stories','साहसिक कहानियाँ',7),
 ('social','Social Stories','सामाजिक कहानियाँ',8),
 ('moral','Moral Stories','नैतिक कहानियाँ',9),
 ('fantasy','Fantasy Stories','फैंटेसी कहानियाँ',10),
 ('comedy','Comedy Stories','हास्य कहानियाँ',11),
 ('religion','Religion & Spirituality','धर्म और अध्यात्म',12),
 ('education','Education','शिक्षा',13),
 ('other','Other','अन्य',99);

insert into public.subcategories (category_id,slug,name_en,sort_order)
select c.id, v.slug, v.name, v.ord from public.categories c join (values
 ('emotional','heart-touching','Heart Touching Stories',1),('emotional','family','Family Stories',2),
 ('emotional','friendship','Friendship Stories',3),('emotional','sad','Sad Stories',4),
 ('love','romantic','Romantic Stories',1),('love','one-sided-love','One-Sided Love',2),
 ('love','true-love','True Love',3),('love','relationship','Relationship Stories',4),
 ('suspense','mystery','Mystery',1),('suspense','thriller','Thriller',2),
 ('suspense','detective','Detective Stories',3),('suspense','crime-fiction','Crime Fiction',4),
 ('environment','nature','Nature',1),('environment','wildlife','Wildlife',2),
 ('environment','climate-change','Climate Change',3),('environment','environmental-awareness','Environmental Awareness',4),
 ('motivational','success','Success Stories',1),('motivational','life-lessons','Life Lessons',2),
 ('motivational','inspirational','Inspirational Stories',3),('motivational','self-development','Self Development',4),
 ('horror','ghost','Ghost Stories',1),('horror','supernatural','Supernatural Fiction',2),('horror','mystery-horror','Mystery Horror',3),
 ('adventure','travel','Travel Adventures',1),('adventure','exploration','Exploration',2),('adventure','survival','Survival Stories',3),
 ('social','society','Society',1),('social','women-empowerment','Women Empowerment',2),
 ('social','humanity','Humanity',3),('social','social-awareness','Social Awareness',4),
 ('moral','childrens','Children''s Stories',1),('moral','values-ethics','Values and Ethics',2),('moral','educational','Educational Stories',3),
 ('fantasy','magical','Magical Stories',1),('fantasy','fictional-worlds','Fictional Worlds',2),('fantasy','mythical','Mythical Adventures',3),
 ('comedy','funny','Funny Stories',1),('comedy','humorous-fiction','Humorous Fiction',2)
) as v(cat,slug,name,ord) on v.cat = c.slug;
