import type { Metadata, Viewport } from 'next';
import { Lexend, Nanum_Pen_Script, Zilla_Slab } from 'next/font/google';
import { Footer } from '@/components/site/Footer';
import { Header } from '@/components/site/Header';
import { AccountProvider } from '@/lib/client/account';
import { COR_SCRIPT } from '@/lib/cor';
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/site';
import './globals.css';

// Slab serif of a printed exam booklet.
const display = Zilla_Slab({ subsets: ['latin'], weight: ['400', '600', '700'], variable: '--f-display', display: 'swap' });
// Lexend was designed for reading fluency, which suits long exam texts.
const body = Lexend({ subsets: ['latin'], variable: '--f-body', display: 'swap' });
// Handwriting only for the teacher's marks.
const hand = Nanum_Pen_Script({ subsets: ['latin'], weight: '400', variable: '--f-hand', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'QuizMaster: estude com a prova do ENEM de verdade', template: '%s | QuizMaster' },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: { type: 'website', locale: 'pt_BR', siteName: SITE_NAME, url: SITE_URL },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = {
  themeColor: '#ffcb05',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang='pt-BR' data-cor='amarelo' className={`${display.variable} ${body.variable} ${hand.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: COR_SCRIPT }} />
      </head>
      <body>
        <a href='#conteudo' className='skip'>
          Pular para o conteúdo
        </a>
        <AccountProvider>
          <Header />
          <main id='conteudo'>{children}</main>
          <Footer />
        </AccountProvider>
      </body>
    </html>
  );
}
