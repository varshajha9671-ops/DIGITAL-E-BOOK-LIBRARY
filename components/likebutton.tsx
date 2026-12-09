'use client';
import { useEffect, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';

export default function LikeButton({ bookId }: { bookId: string }) {
  const sb = supabaseBrowser();
  const [liked, setLiked] = useState(false);
  const [count, setCount] = useState(0);
  const [uid, setUid] = useState<string | null>(null);

  useEffect(() => {
    sb.auth.getUser().then(async ({ data }) => {
      setUid(data.user?.id ?? null);
      if (data.user) {
        const { data: l } = await sb.from('book_likes').select('id').eq('book_id', bookId).eq('user_id', data.user.id).maybeSingle();
        if (l) setLiked(true);
      }
    });
    sb.from('book_likes').select('id', { count: 'exact', head: true }).eq('book_id', bookId).then(({ count }) => setCount(count ?? 0));
  }, [bookId]);

  async function toggle() {
    if (!uid) {
      window.location.href = '/login';
      return;
    }
    if (liked) {
      await sb.from('book_likes').delete().eq('book_id', bookId).eq('user_id', uid);
      setLiked(false); setCount(c => c - 1);
    } else {
      await sb.from('book_likes').insert({ book_id: bookId, user_id: uid });
      setLiked(true); setCount(c => c + 1);
    }
  }

  return (
    <button className="btn btn-ghost" aria-pressed={liked} onClick={toggle}>
      {liked ? '❤️' : '🤍'} {count} {count === 1 ? 'Like' : 'Likes'}
    </button>
  );
}