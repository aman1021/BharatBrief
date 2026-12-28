import type { Metadata } from 'next';
import Script from 'next/script';

// @ts-ignore Next.js handles CSS imports during application builds.
import './globals.css';

import SiteHeader from '@/components/site-header';
import SiteFooter from '@/components/site-footer';
import SiteAnalytics from '@/components/analytics';

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  'https://bharat-brief.vercel.app';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),

  title: {
    default: 'BharatBrief — India, in context',
    template: '%s | BharatBrief',
  },

  description:
    "India's daily news briefing. Understand what happened, why it matters and where to read the original report.",

  applicationName: 'BharatBrief',

  openGraph: {
    title: 'BharatBrief — India, in context',
    description: 'The big picture. Without the noise.',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-IN" suppressHydrationWarning>
      <body>
        <SiteHeader />

        <main>{children}</main>

        <SiteFooter />

        <SiteAnalytics />

        {/* Apply saved theme before React hydration */}
        <Script
          id="bharatbrief-theme-init"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              (function () {
                try {
                  var savedTheme =
                    localStorage.getItem('bharatbrief-theme');

                  document.documentElement.dataset.theme =
                    savedTheme === 'dark' ? 'dark' : 'light';
                } catch (error) {
                  document.documentElement.dataset.theme = 'light';
                }
              })();
            `,
          }}
        />
      </body>
    </html>
  );
}