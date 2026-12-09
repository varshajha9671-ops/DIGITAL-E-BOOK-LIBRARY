'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase/client';

export default function AuthCallback() {
  const router = useRouter();
  useEffect(() => {
    const run = async () => {
      const sb = supabaseBrowser();
      const code = new URLSearchParams(window.location.search).get('code');
      if (code) await sb.auth.exchangeCodeForSession(code);
      router.replace('/library');
    };
    run();
  }, [router]);
  return <p style={{ padding: 20 }}>Login ho raha hai, thoda ruko...</p>;
}