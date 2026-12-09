// In-website notifications, only for readers who opted in (profiles.notify_site).
// Email delivery is NOT included: it needs an email provider (see README, Phase 3).
export async function notifySite(sb: any, o: { kind: string; title: string; link?: string; bookId?: string; favKind?: string; favTitle?: string }) {
  const { data: p } = await sb.from('profiles').select('id').eq('notify_site', true); const all: string[] = (p || []).map((x: any) => x.id); if (!all.length) return;
  let favs = new Set<string>();
  if (o.bookId && o.favKind) { const { data: f } = await sb.from('favorites').select('user_id').eq('book_id', o.bookId); favs = new Set((f || []).map((x: any) => x.user_id)); }
  const rows = all.map((id) => favs.has(id) ? { user_id: id, kind: o.favKind, title: o.favTitle || o.title, link: o.link } : { user_id: id, kind: o.kind, title: o.title, link: o.link });
  for (let i = 0; i < rows.length; i += 500) await sb.from('notifications').insert(rows.slice(i, i + 500));
}
