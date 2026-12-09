import Link from 'next/link';
import { t, type Lang } from '@/lib/i18n';
import ThemeToggle from './ThemeToggle';
import { setLang } from '@/app/actions';

export default function Header({ lang, siteName }: { lang: Lang; siteName: string }) {
  const L = t(lang);
  return (
    <header className="border-b border-line bg-card/80 backdrop-blur sticky top-0 z-40">
      <nav aria-label="Main" className="mx-auto max-w-6xl px-4 h-16 flex items-center gap-4">
        <Link href="/" className="font-bold text-lg mr-auto">{siteName}</Link>
        <details className="sm:hidden relative"><summary className="btn btn-ghost !py-1 cursor-pointer list-none" aria-label="Menu">☰</summary>
          <div className="absolute left-0 mt-2 w-48 rounded-xl border border-line bg-card p-3 flex flex-col gap-2 shadow">
            <Link href="/">{L.home}</Link><Link href="/library">{L.library}</Link><Link href="/library#categories">{L.categories}</Link><Link href="/account">{lang === 'hi' ? 'मेरा खाता' : 'My library'}</Link><Link href="/login">{L.login}</Link></div></details>
        <Link href="/" className="hidden sm:inline">{L.home}</Link>
        <Link href="/library" className="hidden sm:inline">{L.library}</Link>
        <Link href="/library#categories" className="hidden md:inline">{L.categories}</Link>
        <Link href="/account" className="hidden sm:inline">{lang === 'hi' ? 'मेरा खाता' : 'My library'}</Link>
        <form action={setLang}>
          <input type="hidden" name="lang" value={lang === 'en' ? 'hi' : 'en'} />
          <button className="btn btn-ghost !py-1" aria-label={L.switchLang}>{lang === 'en' ? 'हिंदी' : 'English'}</button>
        </form>
        <ThemeToggle />
      </nav>
    </header>
  );
}
