import type { Metadata } from 'next';
import { IBM_Plex_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-ibm-plex-sans',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
});

export const metadata: Metadata = {
  title: 'Chaldea Farm Tracker',
  description:
    'Client-side Fate/Grand Order farming tracker, servant material calculator, free quest advisor, and AP completion schedule planner.',
  openGraph: {
    title: 'Chaldea Farm Tracker',
    description:
      'Track Fate/Grand Order servant upgrades, material deficits, optimal Free Quests, and AP farming schedules.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Chaldea Farm Tracker',
    description:
      'Track Fate/Grand Order servant upgrades, material deficits, optimal Free Quests, and AP farming schedules.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${ibmPlexSans.variable} ${jetbrainsMono.variable} dark`}
    >
      <body
        suppressHydrationWarning
        className="min-h-[100dvh] bg-black text-white font-sans antialiased selection:bg-white selection:text-black"
      >
        {children}
      </body>
    </html>
  );
}
