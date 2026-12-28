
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

const parser = new Parser({
  timeout: 9000,
  customFields: {
    item: [
      ['source', 'source'],
      ['media:content', 'mediaContent'],
      ['media:thumbnail', 'mediaThumbnail'],
      ['content:encoded', 'encodedContent'],
    ],
  },
});

// Common words excluded from headline relevance scoring.
const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'of', 'to',
  'in', 'on', 'for', 'from', 'by', 'with', 'at', 'as',
  'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'has', 'have', 'had', 'will', 'would', 'could', 'should',
  'may', 'might', 'can', 'this', 'that', 'these', 'those',
  'it', 'its', 'their', 'they', 'them', 'he', 'she',
  'his', 'her', 'we', 'our', 'you', 'your', 'who',
  'what', 'when', 'where', 'why', 'how', 'which',
  'also', 'more', 'than', 'after', 'before', 'over',
  'under', 'into', 'about', 'said', 'says', 'according',
  'not', 'no', 'up', 'down', 'out', 'all', 'new',
  'latest', 'news', 'report', 'reports',
]);

function cleanText(value: unknown = ''): string {
  const raw =
    typeof value === 'string'
      ? value
      : value == null
        ? ''
        : String(value);

  return raw
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/(p|div|li|h[1-6]|tr)>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = parseInt(hex, 16);
      return code <= 0x10ffff ? String.fromCodePoint(code) : '';
    })
    .replace(/&#(\d+);/g, (_, number) => {
      const code = Number(number);
      return code <= 0x10ffff ? String.fromCodePoint(code) : '';
    })
    .replace(/\s+/g, ' ')
    .trim();
}

function getWords(text: string): string[] {
  return text.match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g) || [];
}

function getKeywords(text: string): Set<string> {
  return new Set(
    getWords(text.toLowerCase()).filter(
      (word) => word.length > 2 && !STOP_WORDS.has(word)
    )
  );
}

function splitSentences(text: string): string[] {
  return (text.match(/[^.!?]+(?:[.!?]+(?=\s|$)|$)/g) || [])
    .map((sentence) => sentence.trim())
    .filter((sentence) => getWords(sentence).length > 0);
}

/**
 * Selects relevant original sentences using:
 * - Headline keyword matching
 * - Sentence position
 * - Presence of numbers and specific details
 *
 * It does not generate or invent new facts.
 */
function extractiveSummary(
  title: string,
  content: string,
  maxWords = 60
): string {
  const text = cleanText(content);

  if (!text) return '';

  const allWords = getWords(text);

  if (allWords.length <= maxWords) {
    return text;
  }

  const titleKeywords = getKeywords(title);
  const sentences = splitSentences(text);

  if (sentences.length === 0) {
    return allWords.slice(0, maxWords).join(' ') + '...';
  }

  const rankedSentences = sentences
    .map((sentence, index) => {
      const words = getWords(sentence);
      const sentenceKeywords = getKeywords(sentence);

      let matchingKeywords = 0;

      for (const keyword of sentenceKeywords) {
        if (titleKeywords.has(keyword)) {
          matchingKeywords++;
        }
      }

      const keywordScore =
        titleKeywords.size > 0
          ? (matchingKeywords / titleKeywords.size) * 5
          : 0;

      const positionScore = 2 / (index + 1);

      const detailScore = /\d/.test(sentence) ? 0.7 : 0;

      const lengthScore = Math.min(words.length, 25) / 25;

      const score =
        keywordScore +
        positionScore +
        detailScore +
        lengthScore;

      return {
        sentence,
        index,
        words,
        score,
      };
    })
    .filter((item) => item.words.length >= 5)
    .sort((a, b) => b.score - a.score);

  if (rankedSentences.length === 0) {
    return allWords.slice(0, maxWords).join(' ') + '...';
  }

  const selected: typeof rankedSentences = [];
  let totalWords = 0;

  for (const item of rankedSentences) {
    if (selected.some((selectedItem) => selectedItem.index === item.index)) {
      continue;
    }

    const remainingWords = maxWords - totalWords;

    if (item.words.length <= remainingWords) {
      selected.push(item);
      totalWords += item.words.length;
    } else if (totalWords < 50 && remainingWords >= 10) {
      // Only use a partial sentence if needed to approach 50 words.
      selected.push({
        ...item,
        sentence: item.words.slice(0, remainingWords).join(' ') + '...',
        words: item.words.slice(0, remainingWords),
      });

      totalWords = maxWords;
      break;
    }

    if (totalWords >= 50) break;
  }

  if (selected.length === 0) {
    return allWords.slice(0, maxWords).join(' ') + '...';
  }

  // Restore original sentence order to preserve context.
  selected.sort((a, b) => a.index - b.index);

  return selected.map((item) => item.sentence).join(' ');
}

/**
 * Select the longest usable text supplied by the RSS feed.
 */
function getBestRssContent(item: any): string {
  const candidates = [
    item.encodedContent,
    item.content,
    item.summary,
    item.description,
    item.contentSnippet,
  ]
    .map((value) => cleanText(value))
    .filter((value) => value.length > 0);

  candidates.sort(
    (a, b) => getWords(b).length - getWords(a).length
  );

  return candidates[0] || '';
}

function imageUrl(item: any): string | undefined {
  const candidates = [
    item.mediaThumbnail?.$?.url,
    item.mediaContent?.$?.url,
    item.enclosure?.url,
  ];

  const html = String(
    item.encodedContent ||
    item.content ||
    item.description ||
    ''
  );

  const match = html.match(
    /<img[^>]+src=["']([^"']+)["']/i
  );

  if (match?.[1]) {
    candidates.push(match[1]);
  }

  const url = candidates.find(
    (value: unknown) =>
      typeof value === 'string' &&
      /^https?:\/\//i.test(value)
  );

  return typeof url === 'string' ? url : undefined;
}

function sourceName(item: any, fallback: string): string {
  const source = item.source;

  if (typeof source === 'string' && source.trim()) {
    return cleanText(source);
  }

  if (source && typeof source === 'object') {
    const candidate =
      source._ || source.name || source['#text'];

    if (candidate) {
      return cleanText(String(candidate));
    }
  }

  return cleanText(
    item.creator ||
    item.author ||
    fallback ||
    'News source'
  );
}

async function fetchCategory(
  category: typeof CATEGORIES[number]
): Promise<Story[]> {
  const url =
    `https://news.google.com/rss/search?q=${encodeURIComponent(category.query)}` +
    '&hl=en-IN&gl=IN&ceid=IN:en';

  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'BharatBrief/1.0 (news reader)',
      },
      next: {
        revalidate: 7200,
      },
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      throw new Error(`Feed returned ${response.status}`);
    }

    const xml = await response.text();
    const feed = await parser.parseString(xml);

    return (feed.items || [])
      .slice(0, 35)
      .map((item: any, index: number) => {
        const link = item.link || '';

        const title = cleanText(
          item.title || 'Untitled story'
        );

        const published =
          item.isoDate ||
          item.pubDate ||
          new Date().toISOString();

        // Get the longest available RSS description.
        const articleContent = getBestRssContent(item);

        // Extract up to 60 words without AI.
        const summary = extractiveSummary(
          title,
          articleContent,
          60
        );

        const originalWordCount =
          getWords(articleContent).length;

        const summaryWordCount =
          getWords(summary).length;

        // Do not claim to have a proper summary when
        // the RSS feed supplies very little information.
        const summaryType =
          originalWordCount >= 40 &&
          summaryWordCount >= 30
            ? 'summary'
            : 'preview';

        const parsedDate = new Date(published);

        const publishedAt = Number.isNaN(parsedDate.getTime())
          ? new Date().toISOString()
          : parsedDate.toISOString();

        return {
          id:
            `${category.slug}-` +
            `${Buffer.from(`${title}-${link}`).toString('base64url').slice(0, 18)}-` +
            `${index}`,

          title,
          link,
          source: sourceName(item, feed.title || 'Google News'),
          publishedAt,
          summary,
          summaryType,
          category: category.slug,
          image: imageUrl(item),
        } satisfies Story;
      })
      .filter(
        (story: Story) => story.title && story.link
      );

  } catch (error) {
    console.error(
      `BharatBrief feed error (${category.slug}):`,
      error
    );

    return [];
  }
}

export async function getNews(): Promise<Story[]> {
  const groups = await Promise.all(
    CATEGORIES.map(fetchCategory)
  );

  const seen = new Set<string>();

  return groups
    .flat()
    .filter((story) => {
      const key = story.title
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '')
        .slice(0, 90);

      if (seen.has(key)) return false;

      seen.add(key);
      return true;
    })
    .sort(
      (a, b) =>
        Date.parse(b.publishedAt) -
        Date.parse(a.publishedAt)
    );
}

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
