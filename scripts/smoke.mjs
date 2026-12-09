// Usage: node scripts/smoke.mjs https://your-site.com
// Fetches the main pages and every URL in sitemap.xml and reports any that do not return HTTP 200. Also checks headings/titles exist.
const base = (process.argv[2] || 'http://localhost:3000').replace(/\/$/, '');
const fixed = ['/', '/library', '/library?lang=hi', '/library?lang=en', '/login', '/contact', '/about', '/privacy', '/terms', '/robots.txt', '/sitemap.xml'];
let bad = 0;
async function check(path) {
  try {
    const r = await fetch(base + path, { redirect: 'follow' }); const ok = r.status === 200;
    let note = ''; if (ok && (r.headers.get('content-type') || '').includes('text/html')) { const h = await r.text(); if (!/<title>[^<]+<\/title>/.test(h)) note = ' (no <title>)'; if (!/<h1/.test(h)) note += ' (no <h1>)'; }
    if (!ok || note) { bad++; console.log(`FAIL ${r.status} ${path}${note}`); } else console.log(`ok   ${path}`);
  } catch (e) { bad++; console.log(`FAIL ${path} ${e.message}`); }
}
for (const p of fixed) await check(p);
try {
  const xml = await (await fetch(base + '/sitemap.xml')).text();
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => { try { const u = new URL(m[1]); return u.pathname + u.search; } catch { return null; } }).filter(Boolean);
  for (const p of urls) if (!fixed.includes(p)) await check(p);
} catch {}
console.log(bad ? `\n${bad} problem(s) found.` : '\nAll pages OK.'); process.exit(bad ? 1 : 0);
