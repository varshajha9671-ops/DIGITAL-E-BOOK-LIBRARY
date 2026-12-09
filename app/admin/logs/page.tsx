import { getAdmin } from '@/lib/admin';
export const dynamic = 'force-dynamic';
export default async function Logs() {
  const { sb } = await getAdmin();
  const { data: errs } = await sb.from('error_logs').select('*').order('created_at', { ascending: false }).limit(50);
  const { data: acts } = await sb.from('activity_log').select('*').order('created_at', { ascending: false }).limit(50);
  return (<div className="space-y-10"><h1 className="text-3xl font-bold">Logs</h1>
    <section><h2 className="text-xl font-bold mb-2">Recent errors</h2>{errs?.length ? <ul className="space-y-2 text-sm">{errs.map((e: any) => <li key={e.id} className="border border-line rounded p-2 bg-card"><strong>{e.source}</strong> · {String(e.created_at).slice(0, 16)}<br />{e.message}<br /><span className="opacity-60">{e.url}</span></li>)}</ul> : <p className="opacity-70">No errors recorded.</p>}</section>
    <section><h2 className="text-xl font-bold mb-2">Admin activity</h2>{acts?.length ? <ul className="text-sm space-y-1">{acts.map((a: any) => <li key={a.id}>{String(a.created_at).slice(0, 16)} · {a.action} <span className="opacity-60">{a.detail ? JSON.stringify(a.detail) : ''}</span></li>)}</ul> : <p className="opacity-70">Nothing yet.</p>}</section></div>);
}
