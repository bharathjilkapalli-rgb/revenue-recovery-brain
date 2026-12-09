import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' });

export const metadata: Metadata = {
  title: 'Revenue Recovery Brain | Razorpay AI Autonomous Recovery',
  description:
    'An autonomous multi-agent AI system that turns failed payments into intelligent recovery opportunities for merchants.',
};

/**
 * Root layout is intentionally chrome-free: it only owns fonts, metadata and
 * the document shell. The signed-in application shell lives in `app/(app)`,
 * and the sign-in screens in `app/(auth)`, so neither inherits the other's UI.
 */
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${inter.variable} ${mono.variable} font-sans bg-[#050b14] text-slate-100 min-h-screen antialiased selection:bg-blue-500/30 selection:text-blue-200`}
      >
        {children}
      </body>
    </html>
  );
}
