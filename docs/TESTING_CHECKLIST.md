# Pre-launch testing checklist
Run `npm run build` first; it must finish with no errors. With the site running, `node scripts/smoke.mjs http://localhost:3000` checks that every public page answers (also run it against your live address).

## Forms and buttons
- [ ] Sign up, confirm email, sign in, sign out, password reset
- [ ] Contact form (message appears in Supabase → Table editor → contact_messages)
- [ ] Newsletter subscribe, review submit, report a problem (all 3 kinds)
- [ ] Admin: upload, edit, replace PDF, replace cover, publish, unpublish, schedule, feature, delete, bulk actions, export CSV
- [ ] Admin: stories, add/reorder/delete chapters, preview draft, publish chapter
- [ ] Authors, categories, subcategories, moderation, announcement
## Languages
- [ ] Switch to Hindi: menus, cards, forms; Hindi title/description/chapter text show as proper Devanagari (no boxes) on phone and desktop
- [ ] Book with only one language shows the friendly "not available" message; book with both switches correctly
## Reading
- [ ] PDF opens, page turn, zoom, search, full screen, last page remembered (close and reopen)
- [ ] Large PDF (close to 50 MB) uploads and opens on a mobile connection; a 51 MB file is rejected
- [ ] A non-PDF renamed to .pdf is rejected
- [ ] Chapter reader settings (size, font, spacing, width, light/dark/sepia), bookmark, continue reading
## Security (do these signed OUT, and signed in as a normal reader)
- [ ] /admin shows "No access" / redirects to login
- [ ] As a reader, try Supabase REST insert into `books` with your anon key: must be refused
- [ ] A draft book's /book/ link shows 404 to visitors; a chapter of an unpublished story shows 404
- [ ] Reader cannot read another reader's favourites/bookmarks
- [ ] Reader cannot change their own `role` (try it in the browser console with the Supabase client)
## Quality
- [ ] Keyboard only: Tab through home, library, a book, reader, upload form; focus is always visible
- [ ] Screen reader (NVDA on Windows, TalkBack on Android): forms have labels, buttons are named
- [ ] Zoom the browser to 200%: nothing is cut off
- [ ] Lighthouse (Chrome DevTools) on home, book page and chapter: aim for 90+ in Performance, Accessibility, SEO
- [ ] View page source of a book page: unique <title>, description, canonical, og:image
- [ ] /sitemap.xml lists books and chapters; /robots.txt blocks /admin
- [ ] Admin → Logs shows no repeated errors after a test session
