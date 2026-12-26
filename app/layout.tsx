import type { Metadata, Viewport } from 'next';
import { Figtree, Gabarito } from 'next/font/google';
import { Footer } from '@/components/site/Footer';
import { Pulse } from '@/components/site/Pulse';
import { TabBar, TopBar } from '@/components/site/Shell';
import { AccountProvider } from '@/lib/client/account';
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/site';
import './globals.css';

const display = Gabarito({ subsets: ['latin'], weight: 'variable', variable: '--f-display', display: 'swap' });
const text = Figtree({ subsets: ['latin'], weight: 'variable', variable: '--f-text', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'QuizMaster: estudar para o ENEM é melhor com a turma', template: '%s | QuizMaster' },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: { type: 'website', locale: 'pt_BR', siteName: SITE_NAME, url: SITE_URL },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = {
  themeColor: '#fbfbfd',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  // Android shrinks the page with the keyboard, so the compact essay layout applies.
  interactiveWidget: 'resizes-content',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang='pt-BR' className={`${display.variable} ${text.variable}`}>
      <body>
        <a href='#conteudo' className='skip'>
          Pular para o conteúdo
        </a>
        <AccountProvider>
          <Pulse />
          <TopBar />
          <main id='conteudo'>{children}</main>
          <Footer />
          <TabBar />
        </AccountProvider>
      </body>
    </html>
  );
}
