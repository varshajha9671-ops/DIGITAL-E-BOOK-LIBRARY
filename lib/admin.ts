import { supabaseServer } from './supabase/server';
// Server-side admin check. Database RLS enforces the same rule, so this is a second lock, not the only one.
export async function getAdmin() {
  const sb = supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return { sb, user: null, isAdmin: false };
  const { data } = await sb.from('profiles').select('role').eq('id', user.id).maybeSingle();
  return { sb, user, isAdmin: data?.role === 'admin' };
}
