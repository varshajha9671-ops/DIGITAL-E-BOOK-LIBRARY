# Backup and recovery guide

Your site has two things to protect: the **database** (books, chapters, users, reviews) and the **files** (PDFs, covers, photos). The code is safe on GitHub.

## 1. Database backups
**Paid Supabase plan (recommended once you have real readers):** Project → Database → Backups. Daily backups are automatic. Restore with one click ("Restore").
**Free plan:** there are no automatic backups. Do this every week (set a phone reminder):
1. Install the Supabase CLI (https://supabase.com/docs/guides/cli) and sign in.
2. Run:  `supabase db dump --db-url "postgresql://postgres:YOUR-DB-PASSWORD@db.YOUR-PROJECT.supabase.co:5432/postgres" -f backup-YYYY-MM-DD.sql`
   (Password and host: Supabase → Project Settings → Database → Connection string.)
3. Also dump data only: add `--data-only` to a second file, and `--role-only` is not needed.
4. Copy the file to a place that is NOT this computer (Google Drive, external disk).
Quick extra copy of your catalogue: Admin → Bulk & export → "Export metadata (CSV)".

## 2. File backups (PDFs, covers)
Supabase Storage is not included in database dumps. Options:
- Keep the original PDFs and covers you upload in a folder on your computer or Drive (simplest, recommended).
- Or use the CLI/S3-compatible access in Supabase Storage settings to sync the buckets `pdfs`, `covers`, `author-photos` to a folder.

## 3. Recovery procedures
**A. I deleted or broke one book/chapter text.** Admin → Edit book (or chapter) → Version history → Restore. No backup needed.
**B. I deleted a whole book by mistake.** Restore from the latest database backup into a NEW Supabase project (do not overwrite live), copy the rows back, and re-upload the PDF from your own copy.
**C. The whole database is lost.**
1. Create a new Supabase project.
2. SQL Editor: run `schema.sql`, `phase2.sql`, `phase3.sql` (this rebuilds the empty structure and storage buckets).
3. Restore data: `psql "NEW-CONNECTION-STRING" -f backup-YYYY-MM-DD.sql` using the data-only dump (ignore "already exists" messages).
4. Re-upload files to the buckets if they were lost (names must match the `pdf_path` / `cover_path` values in the database; the CSV export lists them).
5. Update the 3 Supabase values in Vercel → Environment Variables → Redeploy.
6. Sign in and make yourself admin again (README step 3).
**D. The website is down but data is fine.** Vercel → Deployments → open the last good deployment → "Promote to Production".
**E. Someone got my admin password.** Supabase → Authentication → Users → reset the password and sign out all sessions; check Admin → Logs → Admin activity.

## 4. Test your recovery
Once, before launch, restore a backup into a throw-away Supabase project and check you can open a book. A backup you have never restored is only a guess.
