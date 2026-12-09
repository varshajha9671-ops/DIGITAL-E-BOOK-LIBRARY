import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { supabaseServer } from '@/lib/supabase/server';

// DELETE /api/account : permanently deletes the signed-in reader's own account and their data.
// Uses the server-only service key; it is never sent to the browser.
export async function DELETE() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return NextResponse.json({ error: 'Account deletion is not configured on this site.' }, { status: 501 });
  const sb = supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });
  const { data: p } = await sb.from('profiles').select('role').eq('id', user.id).maybeSingle();
  if (p?.role === 'admin') return NextResponse.json({ error: 'Admin accounts cannot be deleted here.' }, { status: 403 });
  const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, { auth: { persistSession: false } });
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) return NextResponse.json({ error: 'Could not delete the account.' }, { status: 500 });
  await sb.auth.signOut();
  return NextResponse.json({ ok: true });
}
