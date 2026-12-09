import { NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';
// Simple in-memory throttle (per server instance): max 20 logs/minute per IP so the table cannot be flooded.
const hits = new Map<string, { n: number; t: number }>();
export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0] || 'x'; const now = Date.now(); const h = hits.get(ip);
  if (h && now - h.t < 60000) { if (++h.n > 20) return NextResponse.json({ ok: false }, { status: 429 }); } else hits.set(ip, { n: 1, t: now });
  const b = await req.json().catch(() => null); if (!b?.message) return NextResponse.json({ ok: false }, { status: 400 });
  await supabaseServer().from('error_logs').insert({ source: String(b.source || 'client').slice(0, 50), message: String(b.message).slice(0, 2000),
    url: String(b.url || '').slice(0, 500), user_agent: (req.headers.get('user-agent') || '').slice(0, 300) });
  return NextResponse.json({ ok: true });
}
