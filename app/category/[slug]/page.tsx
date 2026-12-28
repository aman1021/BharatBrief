import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import NewsFeed from '@/components/news-feed';
import { CATEGORIES, getNews } from '@/lib/news';
export const revalidate = 7200;
export function generateStaticParams() { return CATEGORIES.map(c => ({ slug: c.slug })); }
export async function generateMetadata({ params }: { params: Promise<{slug:string}> }): Promise<Metadata> {
  const { slug } = await params; const category = CATEGORIES.find(c => c.slug === slug);
  return { title: category ? `${category.name} News` : 'News', description: category ? `Latest ${category.name.toLowerCase()} headlines and original reports from BharatBrief.` : 'Latest news from India.' };
}
export default async function CategoryPage({ params }: { params: Promise<{slug:string}> }) {
  const { slug } = await params; const category = CATEGORIES.find(c => c.slug === slug); if (!category) notFound();
  const stories = (await getNews()).filter(s => s.category === slug);
  return <section className="wrap static-page category-page"><div className="eyebrow">BHARATBRIEF / TOPICS</div><h1>{category.name}<br/><em>briefing.</em></h1><p className="page-lede">The latest {category.name.toLowerCase()} headlines, with links to the original reporting.</p><NewsFeed stories={stories} category={slug}/></section>;
}
