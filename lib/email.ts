import { createClient } from '@supabase/supabase-js';
// OPTIONAL email sending through Resend (resend.com). Works only when these server-only variables are set:
//   RESEND_API_KEY, EMAIL_FROM (an address on a domain you verified in Resend), SUPABASE_SERVICE_ROLE_KEY
// Only readers who ticked "email me" (profiles.notify_email = true) receive anything.
export function emailConfigured() { return !!(process.env.RESEND_API_KEY && process.env.EMAIL_FROM && process.env.SUPABASE_SERVICE_ROLE_KEY); }
export async function emailOptedInReaders(subject: string, text: string) {
  if (!emailConfigured()) return { sent: 0, skipped: 'Email is not configured (see README).' };
  const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
  const { data: p } = await admin.from('profiles').select('id').eq('notify_email', true); const want = new Set((p || []).map((x: any) => x.id));
  const emails: string[] = [];
  for (let page = 1; want.size && page < 50; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 }); if (error || !data.users.length) break;
    data.users.forEach((u: any) => { if (want.has(u.id) && u.email && u.email_confirmed_at) emails.push(u.email); });
    if (data.users.length < 1000) break;
  }
  const site = process.env.NEXT_PUBLIC_SITE_URL || ''; let sent = 0;
  const body = `${text}\n\n—\nYou get this because you chose email updates. Change this any time: ${site}/account`;
  for (let i = 0; i < emails.length; i += 100) {
    const batch = emails.slice(i, i + 100).map((to) => ({ from: process.env.EMAIL_FROM, to, subject, text: body }));
    const r = await fetch('https://api.resend.com/emails/batch', { method: 'POST', headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'content-type': 'application/json' }, body: JSON.stringify(batch) });
    if (r.ok) sent += batch.length;
  }
  return { sent };
}
