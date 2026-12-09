import Link from 'next/link';
export default function NotFound() {
  return <div className="text-center py-20 space-y-3"><h1 className="text-3xl font-bold">Page not found</h1><p>The page may have been moved or unpublished.</p><Link className="btn btn-primary" href="/library">Browse all books</Link></div>;
}
