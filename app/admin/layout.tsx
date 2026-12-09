import Link from 'next/link';
import { getAdmin } from '@/lib/admin';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin', robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, isAdmin } = await getAdmin();
  if (!user || !isAdmin) return (
    <div className="max-w-md mx-auto text-center space-y-3 py-16">
      <h1 className="text-2xl font-bold">No access</h1>
      <p>This area is only for the site administrator.</p>
      <Link href="/login?next=/admin" className="btn btn-primary">Sign in</Link>
    </div>);
  return (<>
    <nav aria-label="Admin" className="flex flex-wrap gap-4 border-b border-line pb-3 mb-8 font-semibold">
      <Link href="/admin">Dashboard</Link><Link href="/admin/upload">Upload book</Link><Link href="/admin/books">Manage books</Link><Link href="/admin/stories">Stories</Link><Link href="/admin/authors">Authors</Link><Link href="/admin/categories">Categories</Link><Link href="/admin/moderation">Moderation</Link><Link href="/admin/bulk">Bulk &amp; export</Link><Link href="/admin/logs">Logs</Link>
    </nav>{children}</>);
}
