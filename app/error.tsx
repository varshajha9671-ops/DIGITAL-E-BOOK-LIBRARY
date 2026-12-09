'use client';
import { useEffect } from 'react';
import { reportError } from '@/lib/log';
export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => { reportError('page', error); }, [error]);
  return <div className="text-center py-20 space-y-3"><h1 className="text-3xl font-bold">Something went wrong</h1><p>Please try again. If it keeps happening, contact us.</p><button className="btn btn-primary" onClick={reset}>Try again</button></div>;
}
