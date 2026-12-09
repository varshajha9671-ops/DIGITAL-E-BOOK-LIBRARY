// Lightweight error logging into your own database (table error_logs). Swap in Sentry later if you want alerts.
export function reportError(source: string, err: any) {
  try {
    fetch('/api/log', { method: 'POST', headers: { 'content-type': 'application/json' }, keepalive: true,
      body: JSON.stringify({ source, message: String(err?.message || err).slice(0, 1500), url: location.href }) });
  } catch {}
}
