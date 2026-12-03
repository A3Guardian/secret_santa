import type { Metadata } from 'next';
import { Fraunces, Source_Sans_3 } from 'next/font/google';
import Link from 'next/link';
import './globals.css';

const display = Fraunces({
  subsets: ['latin'],
  variable: '--font-display',
});

const sans = Source_Sans_3({
  subsets: ['latin'],
  variable: '--font-sans',
});

export const metadata: Metadata = {
  title: 'Secret Santa',
  description: 'Organizare Secret Santa cu restricții și chei private',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="ro" className={`${display.variable} ${sans.variable} h-full`}>
      <body className="min-h-full">
        <div className="app-shell">
          <header className="app-header">
            <Link href="/" className="brand">
              Secret Santa
            </Link>
            <nav>
              <Link href="/">Participanți</Link>
              <Link href="/admin">Admin</Link>
            </nav>
          </header>
          <main className="app-main">{children}</main>
        </div>
      </body>
    </html>
  );
}
