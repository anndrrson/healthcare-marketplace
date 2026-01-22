import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Providers } from './providers';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'NowMed - Find Available Doctors Near You',
  description:
    'Find available doctors near you with verified appointment availability. Search by specialty, location, and insurance.',
  keywords: [
    'doctors',
    'healthcare',
    'appointments',
    'find doctors',
    'medical appointments',
  ],
  openGraph: {
    title: 'NowMed - Find Available Doctors Near You',
    description:
      'Find available doctors near you with verified appointment availability.',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Providers>
          <div className="min-h-screen flex flex-col">
            <Header />
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
        </Providers>
      </body>
    </html>
  );
}
