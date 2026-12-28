import Link from 'next/link';
export default function SiteFooter() {
  return <footer className="site-footer"><div className="wrap footer-main"><div><Link href="/" className="footer-brand">bharat<span>brief</span>.</Link><p>India's daily news, with the context that matters.</p></div><div className="footer-links"><Link href="/about">About us</Link><Link href="/editorial-policy">Editorial policy</Link><Link href="/privacy">Privacy</Link><Link href="/contact">Contact</Link></div></div><div className="wrap footer-bottom"><span>© {new Date().getFullYear()} BharatBrief. All rights reserved.</span><span>Headlines belong to their respective publishers. Read the original report before sharing.</span></div></footer>;
}
