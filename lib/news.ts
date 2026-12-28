import Parser from 'rss-parser';

export const CATEGORIES = [
  { name: 'India', slug: 'india', query: 'India latest news' },
  { name: 'Politics', slug: 'politics', query: 'India politics government parliament' },
  { name: 'Business', slug: 'business', query: 'India business economy markets' },
  { name: 'Technology', slug: 'technology', query: 'India technology startups science' },
  { name: 'Sports', slug: 'sports', query: 'India sports cricket' },
  { name: 'Entertainment', slug: 'entertainment', query: 'India entertainment cinema' },
  { name: 'World', slug: 'world', query: 'world news India' },
] as const;

export type NewsCategory = (typeof CATEGORIES)[number]['slug'];
export type Story = {
  id: string; title: string; link: string; source: string; publishedAt: string;
  summary: string; category: NewsCategory; image?: string;
};

const parser = new Parser({
  timeout: 9000,
  customFields: { item: [['source', 'source'], ['media:content', 'mediaContent'], ['media:thumbnail', 'mediaThumbnail'], ['content:encoded', 'encodedContent']] },
});

function cleanText(value = '') {
  return value.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ').trim();
}

function imageUrl(item: any): string | undefined {
  const candidates = [item.mediaThumbnail?.$?.url, item.mediaContent?.$?.url, item.enclosure?.url];
  const html = String(item.encodedContent || item.content || item.description || '');
  const match = html.match(/<img[^>]+src=[\"']([^\"']+)[\"']/i);
  if (match?.[1]) candidates.push(match[1]);
  const url = candidates.find((value: unknown) => typeof value === 'string' && /^https?:\/\//i.test(value));
  return typeof url === 'string' ? url : undefined;
}

function sourceName(item: any, fallback: string) {
  const source = item.source;
  if (typeof source === 'string' && source.trim()) return cleanText(source);
  if (source && typeof source === 'object') {
    const candidate = source._ || source.name || source['#text'];
    if (candidate) return cleanText(String(candidate));
  }
  return cleanText(item.creator || item.author || fallback || 'News source');
}

async function fetchCategory(category: typeof CATEGORIES[number]): Promise<Story[]> {
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(category.query)}&hl=en-IN&gl=IN&ceid=IN:en`;
  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': 'BharatBrief/1.0 (news reader)' },
      next: { revalidate: 7200 },
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error(`Feed returned ${response.status}`);
    const xml = await response.text();
    const feed = await parser.parseString(xml);
    return (feed.items || []).slice(0, 35).map((item: any, index: number) => {
      const link = item.link || '';
      const title = cleanText(item.title || 'Untitled story');
      const published = item.isoDate || item.pubDate || new Date().toISOString();
      const description = cleanText(item.contentSnippet || item.content || item.summary || '');
      return {
        id: `${category.slug}-${Buffer.from(`${title}-${link}`).toString('base64url').slice(0, 18)}-${index}`,
        title, link, source: sourceName(item, feed.title || 'Google News'),
        publishedAt: new Date(published).toISOString(),
        summary: description.slice(0, 360), category: category.slug, image: imageUrl(item),
      } satisfies Story;
    }).filter((story: Story) => story.title && story.link);
  } catch (error) {
    console.error(`BharatBrief feed error (${category.slug}):`, error);
    return [];
  }
}

export async function getNews(): Promise<Story[]> {
  const groups = await Promise.all(CATEGORIES.map(fetchCategory));
  const seen = new Set<string>();
  return groups.flat().filter((story) => {
    const key = story.title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 90);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
}

export function formatTime(date: string) {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return 'Recently';
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }).format(parsed);
}
