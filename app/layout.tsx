import './globals.css';
import type { Metadata } from 'next';
import { Manrope, Noto_Sans_Devanagari, Source_Serif_4, Noto_Serif_Devanagari } from 'next/font/google';
import Header from '@/components/Header';
import { getLang, t } from '@/lib/i18n';
import Newsletter from '@/components/Newsletter';
import StudyAgent from "@/components/StudyAgent";
const ui = Manrope({ subsets: ['latin'], variable: '--font-ui', display: 'swap' });
const uiHi = Noto_Sans_Devanagari({ subsets: ['devanagari'], variable: '--font-ui-hi', display: 'swap' });
const read = Source_Serif_4({ subsets: ['latin'], variable: '--font-read', display: 'swap' });
const readHi = Noto_Serif_Devanagari({ subsets: ['devanagari'], variable: '--font-read-hi', display: 'swap' });

const SITE = process.env.NEXT_PUBLIC_SITE_NAME || 'Digital E-Book Library';
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: { default: SITE, template: `%s | ${SITE}` },
  description: 'Read Hindi and English stories and books online, free, without downloading.',
  openGraph: { siteName: SITE, type: 'website' },
  verification: {
    google: "yo1KmYnAaYy6bPw0DUEZH5Oz569FxJLbNe6dvGcLBKg",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = getLang(); const L = t(lang);
  return (
    <html lang={lang} suppressHydrationWarning className={`${ui.variable} ${uiHi.variable} ${read.variable} ${readHi.variable}`}>
      <head><script dangerouslySetInnerHTML={{ __html:
        `try{var m=localStorage.getItem('theme');if(m==='dark'||(!m&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}` }} /></head>
      <body>
        <a href="#main" className="skip">Skip to content</a>
        <Header lang={lang} siteName={SITE} />
        <main id="main" className="mx-auto max-w-6xl px-4 py-8 min-h-[70vh]">{children}</main>
        <footer className="border-t border-line mt-16">
          <div className="mx-auto max-w-6xl px-4 py-8 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <span className="font-semibold">{SITE}</span>
            <a href="/about">{L.about}</a><a href="/contact">{L.contact}</a>
            <a href="/privacy">{L.privacy}</a><a href="/terms">{L.terms}</a>
            <Newsletter lang={lang} />
          </div>
        </footer>
        <StudyAgent />
      </body>
    </html>
  );
}
