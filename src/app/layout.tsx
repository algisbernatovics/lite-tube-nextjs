import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import Sidebar from '@/components/Sidebar';
import Navbar from '@/components/Navbar';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'LiteTube',
  description: 'A lightweight, ad-free YouTube experience',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} flex h-screen overflow-hidden`}>
        <Sidebar />
        <div className="flex-1 flex flex-col h-full overflow-hidden">
          <Navbar />
          <main className="flex-1 overflow-y-auto bg-background p-4 md:p-6 pb-24">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
