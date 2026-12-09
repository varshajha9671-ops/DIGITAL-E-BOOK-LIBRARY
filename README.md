# Digital E-Book Library — Phase 1

Bilingual (Hindi/English) e-book library: Next.js 14 + Tailwind + Supabase + PDF.js, deployed on Vercel.

## What works now (Phase 1 + Phase 2)
**Reading**
- Homepage built from real data: Story of the Day (rotates daily), Book of the Week and Trending Stories (from real view counts in the last 7 days), Most read, Featured, Editor's Choice, Latest Hindi / English, Recently added chapters, Continue Reading, categories, announcements. Sections stay hidden until they have real content.
- Library filters that combine: language, category, subcategory, author, format (story / PDF), length, publish date, featured, most read, search.
- PDF books: in-browser reader (zoom, page jump, full screen, in-book search, remembers last page), download only when admin allows.
- Website stories: story page with introduction and table of contents, chapter pages with their own URLs, previous/next, reading progress, Continue Reading, bookmarks, Hindi/English chapter switch (friendly message if the other language is missing), chapter illustrations.
- Reader settings: font size, font family, line spacing, reading width, Light / Dark / Sepia, full screen, progress bar. Saved in the browser, and in the account when signed in.
- Optional reader accounts: profile, favourites, bookmarks, reading history, notification opt-in, in-website notifications, delete my account. Visitors without an account keep favourites and bookmarks in their own browser.
- Author pages with photo, bio, social links, verified badge, their books and stories, chapter count.
- Reviews (admin approves before they show), report content / broken PDF / copyright complaint forms, content warnings.
- SEO: unique titles and descriptions, canonical URLs, sitemap with every book and chapter, robots.txt, Open Graph, Book structured data. Reader pages are marked noindex to avoid duplicate content.
- Accessibility basics: skip link, keyboard-usable controls, labelled forms, visible focus, reduced-motion respected, Devanagari fonts.

**Admin (email + password; role checked on the server and in database rules)**
- Dashboard with real counts (Hindi / English views, readers, drafts, pending reviews and reports).
- Upload PDF books (drag and drop, Hindi + English linked as one book, cover, categories, subcategories, tags, warning, draft / publish / schedule).
- Manage books: search, publish / unpublish, feature, Editor's Choice, delete with confirmation.
- Stories: create, add / edit / reorder / delete chapters, Hindi and English side by side, illustrations, draft / publish / schedule per chapter, preview drafts (open the chapter while signed in as admin).
- Authors, Categories and Subcategories (create, rename, reorder, delete), Moderation (reviews, reports, announcements).
- Revision history is saved automatically by the database on every edit (see Not built).

## Added in Phase 3
- Edit a book after upload: titles, descriptions, replace PDF per language, replace cover, categories, subcategories, tags, author, related books, scheduling, flags.
- Version history with one-click restore for book settings, book translations and chapter text (undoable).
- Bulk management (publish, unpublish, feature, Editor's Choice, download on/off, delete) and CSV export of all book metadata.
- Error logging into your own database plus an admin Logs page (also shows admin activity). Sentry can be added later for alerts.
- Optional email notifications for announcements via Resend (needs RESEND_API_KEY, EMAIL_FROM, SUPABASE_SERVICE_ROLE_KEY). Only readers who opted in are emailed.
- Newsletter sign-up box in the footer (collects addresses only; see below).
- Mobile menu, `docs/BACKUP_AND_RECOVERY.md`, `docs/TESTING_CHECKLIST.md`, and `node scripts/smoke.mjs <site-url>` to check every public page.
- Run `supabase/phase3.sql` after the other two SQL files.

## Still not built or needs you
- Newsletter: addresses are stored, but no confirmation email or sending is built. Do not email that list until you add double opt-in with an email service.
- Email for new books/chapters (only announcements are emailed). In-website notifications cover all four notification types.
- CAPTCHA (Cloudflare Turnstile or similar) on public forms; a hidden-field trap and database length limits are used now.
- Sentry or uptime alerts; automated backups on the free Supabase plan (see the backup guide).
- Real testing: nothing here has been built or run yet. Use the testing checklist before launch, including Lighthouse speed checks and a screen-reader pass.

## (Older list, now mostly done) Phase 2 gaps
- Email notifications (needs an email provider such as Resend; in-website notifications work now).
- CAPTCHA on the public forms (needs Cloudflare Turnstile or similar; a hidden-field trap is used for now).
- Screen to browse and restore old revisions (the history is already being saved), bulk book tools, metadata export, "related books" manual picker.
- Backup, restore and recovery guide, error monitoring (e.g. Sentry), automated tests.
- Editing a PDF book's details after upload (replace PDF / cover) from the admin screen. Right now you can delete and re-upload.
- Full accessibility audit with a screen reader, and loading-speed testing on your live site.

## 1. Create Supabase project (free tier is fine to start)
1. supabase.com → New project. Save the database password.
2. SQL Editor → New query → paste all of `supabase/schema.sql` → Run. Then do the same with `supabase/phase2.sql` and then `supabase/phase3.sql`.
3. Project Settings → API → copy **Project URL** and **anon public key**.
4. Authentication → URL Configuration → set Site URL to your website address (http://localhost:3000 for now).

## 2. Run on your computer
```
npm install
cp .env.example .env.local     # then fill in the 2 Supabase values
npm run dev                    # open http://localhost:3000
```
Requires Node.js 18.18 or newer.

## 3. Create your admin account
1. Open /login → "Create account" with your email → confirm the email → sign in once.
2. Supabase → SQL Editor → run (use your email):
```
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'you@example.com');
```
3. Open /admin. Nobody can make themselves admin from the website; only this SQL can.

## 4. Upload your first book
/admin/upload → title + PDF (Hindi, English or both) + cover → Save. It appears on the homepage within about a minute.

## 5. Deploy to Vercel
1. Push this folder to a GitHub repository.
2. vercel.com → Add New Project → import it.
3. Add the environment variables from `.env.example` (the service key is optional and only enables "Delete my account") (set NEXT_PUBLIC_SITE_URL to your real domain).
4. Deploy. Then update Supabase → Authentication → Site URL and Redirect URLs to the same domain.

## Costs and limits to know
Supabase free tier includes 1 GB file storage, and the free plan has no automatic backups. Heavy daily PDF uploads will outgrow it; the Pro plan (about USD 25/month) adds backups and more storage. Vercel's free tier suits a starting site. Supabase email sign-up uses a built-in sender with low limits; for real traffic configure custom SMTP.

## Not tested
This code was written without network access, so `npm install`, `npm run build` and the live database were not run. Expect to fix small build errors on first run; send me the exact message and I will fix it.
