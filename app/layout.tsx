import type { Metadata, Viewport } from 'next';
import { Atkinson_Hyperlegible, Nanum_Pen_Script, Newsreader } from 'next/font/google';
import { Footer } from '@/components/site/Footer';
import { Header } from '@/components/site/Header';
import { AccountProvider } from '@/lib/client/account';
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/site';
import './globals.css';

const display = Newsreader({ subsets: ['latin'], axes: ['opsz'], variable: '--f-display', display: 'swap' });
const body = Atkinson_Hyperlegible({ subsets: ['latin'], weight: ['400', '700'], variable: '--f-body', display: 'swap' });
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
  themeColor: '#f4efe2',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang='pt-BR' className={`${display.variable} ${body.variable} ${hand.variable}`}>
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
