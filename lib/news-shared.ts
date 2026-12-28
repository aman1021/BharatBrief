
export const CATEGORIES = [
  { name: 'India', slug: 'india', query: 'India latest news' },
  { name: 'Politics', slug: 'politics', query: 'India politics government parliament' },
  { name: 'Business', slug: 'business', query: 'India business economy markets' },
  { name: 'Technology', slug: 'technology', query: 'India technology startups science' },
  { name: 'Sports', slug: 'sports', query: 'India sports cricket' },
  { name: 'Entertainment', slug: 'entertainment', query: 'India entertainment cinema' },
  { name: 'World', slug: 'world', query: 'world news India' },
] as const;

export type NewsCategory =
  (typeof CATEGORIES)[number]['slug'];

export type Story = {
  id: string;
  title: string;
  link: string;
  source: string;
  publishedAt: string;
  summary: string;
  summaryType: 'summary' | 'preview';
  category: NewsCategory;
  image?: string;
};

export function formatTime(date: string): string {
  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return 'Recently';
  }

  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  }).format(parsed);
}
