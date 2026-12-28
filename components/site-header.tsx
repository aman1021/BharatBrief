import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import ThemeToggle from '@/components/theme-toggle';

export default function SiteHeader() {
  return (
    <>
      <div className="topline">
        <div className="wrap topline-inner">
          <span>YOUR DAILY INDIA NEWS BRIEFING</span>
          <span>NEWS · CONTEXT · CLARITY</span>
        </div>
      </div>

      <header className="site-header">
        <div className="wrap header-inner">
          <Link href="/" className="brand" aria-label="BharatBrief home">
            <span className="brand-mark">B<span>.</span></span>
            <span className="brand-name">
              bharat<span>brief</span>
              <small>INDIA, IN CONTEXT</small>
            </span>
          </Link>

          <div className="header-right">
            <span className="header-tagline">
              The stories that matter, explained simply.
            </span>

            <ThemeToggle />

            <Link href="/about" className="header-about">
              About us <ArrowUpRight size={16} />
            </Link>
          </div>
        </div>
      </header>
    </>
  );
}
