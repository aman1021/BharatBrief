import { unstable_cache } from 'next/cache';

import {
  resolveGoogleNews,
} from '@webcrawlerapi/google-news-url-resolver';

import { Readability } from '@mozilla/readability';
import { JSDOM } from 'jsdom';

import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';

const MAX_HTML_CHARS = 2_000_000;
const MAX_REDIRECTS = 4;
const ARTICLE_TIMEOUT_MS = 8000;
const ARTICLE_CACHE_SECONDS = 60 * 60 * 12;

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function isPrivateIp(address: string): boolean {
  const family = isIP(address);

  if (family === 4) {
    const [a, b] = address.split('.').map(Number);

    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127) ||
      a >= 224
    );
  }

  if (family === 6) {
    const ip = address.toLowerCase();

    const mappedIpv4 = ip.match(
      /::ffff:(\d+\.\d+\.\d+\.\d+)$/
    );

    if (mappedIpv4) {
      return isPrivateIp(mappedIpv4[1]);
    }

    return (
      ip === '::' ||
      ip === '::1' ||
      ip.startsWith('fc') ||
      ip.startsWith('fd') ||
      ip.startsWith('fe8') ||
      ip.startsWith('fe9') ||
      ip.startsWith('fea') ||
      ip.startsWith('feb') ||
      ip.startsWith('ff')
    );
  }

  return true;
}

async function isSafePublicUrl(url: URL): Promise<boolean> {
  if (
    url.protocol !== 'https:' ||
    url.username ||
    url.password ||
    (url.port && url.port !== '443')
  ) {
    return false;
  }

  const hostname = url.hostname
    .replace(/^\[|\]$/g, '')
    .toLowerCase();

  if (
    !hostname ||
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local')
  ) {
    return false;
  }

  try {
    const addresses = isIP(hostname)
      ? [{ address: hostname }]
      : await lookup(hostname, {
          all: true,
          verbatim: true,
        });

    return (
      addresses.length > 0 &&
      addresses.every(({ address }) => !isPrivateIp(address))
    );
  } catch {
    return false;
  }
}

// Resolve Google News links before trying to extract article content.
// Cache successful resolutions to avoid repeatedly calling Google.

let activeGoogleResolutions = 0;

const googleResolutionQueue: Array<() => void> = [];

async function withGoogleResolutionLimit<T>(
  job: () => Promise<T>
): Promise<T> {
  if (activeGoogleResolutions >= 2) {
    await new Promise<void>((resolve) => {
      googleResolutionQueue.push(resolve);
    });
  }

  activeGoogleResolutions++;

  try {
    return await job();
  } finally {
    activeGoogleResolutions--;

    const next = googleResolutionQueue.shift();
    next?.();
  }
}

const resolveGooglePublisherUrl = unstable_cache(
  async (googleUrl: string): Promise<string> => {
    return withGoogleResolutionLimit(async () => {
      const result = await resolveGoogleNews(googleUrl, {
        hl: 'en-IN',
        gl: 'IN',
        ceid: 'IN:en',
        timeoutMs: 15000,
        maxBytes: 5000000,
      });

      return result.url;
    });
  },

  ['bharatbrief-google-url-v1'],

  {
    revalidate: 60 * 60 * 24 * 30,
  }
);

export async function extractArticleText(
  articleUrl: string
): Promise<string> {
  try {
    let currentUrl = new URL(articleUrl);

// Google News RSS links are wrappers, not publisher URLs.
if (currentUrl.hostname.toLowerCase() === 'news.google.com') {
  console.info(
    `[BharatBrief Article] Resolving Google News URL: ${currentUrl.hostname}`
  );

  const publisherUrl = await resolveGooglePublisherUrl(
    currentUrl.toString()
  );

  currentUrl = new URL(publisherUrl);

  if (
    currentUrl.hostname === 'news.google.com' ||
    currentUrl.hostname.endsWith('.news.google.com')
  ) {
    throw new Error('Google News URL did not resolve to a publisher.');
  }

  console.info(
    `[BharatBrief Article] Successfully resolved to: ${currentUrl.hostname}`
  );
}

    for (
      let redirectCount = 0;
      redirectCount <= MAX_REDIRECTS;
      redirectCount++
    ) {
      if (!(await isSafePublicUrl(currentUrl))) {
        console.warn(
          `[BharatBrief Article] Blocked unsafe URL: ${currentUrl.hostname}`
        );

        return '';
      }

      const response = await fetch(currentUrl.toString(), {
        method: 'GET',
        redirect: 'manual',

        headers: {
          'User-Agent':
            'Mozilla/5.0 (compatible; BharatBrief/1.0)',
          Accept: 'text/html,application/xhtml+xml',
        },

        next: {
          revalidate: ARTICLE_CACHE_SECONDS,
        },

        signal: AbortSignal.timeout(ARTICLE_TIMEOUT_MS),
      });

      const redirectStatuses = [301, 302, 303, 307, 308];

      if (redirectStatuses.includes(response.status)) {
        const location = response.headers.get('location');

        await response.body?.cancel();

        if (!location) return '';

        currentUrl = new URL(location, currentUrl);
        continue;
      }

      if (!response.ok) {
        console.warn(
          `[BharatBrief Article] HTTP ${response.status}: ${currentUrl.hostname}`
        );

        return '';
      }

      const contentType =
        response.headers.get('content-type') || '';

      if (contentType && !contentType.includes('text/html')) {
        return '';
      }

      const contentLength = Number(
        response.headers.get('content-length') || 0
      );

      if (contentLength > MAX_HTML_CHARS) {
        return '';
      }

      const html = await response.text();

      if (!html) return '';

      const dom = new JSDOM(
        html.slice(0, MAX_HTML_CHARS),
        {
          url: currentUrl.toString(),
        }
      );

      try {
        const article = new Readability(
          dom.window.document
        ).parse();

        const articleText = (
          article?.textContent || ''
        )
          .replace(/\s+/g, ' ')
          .trim();

        const words = countWords(articleText);

        console.info(
          `[BharatBrief Article] ${currentUrl.hostname}: extracted ${words} words.`
        );

        return articleText.slice(0, 12000);
      } finally {
        dom.window.close();
      }
    }

    return '';
  } catch (error) {
    console.error(
      '[BharatBrief Article] Extraction failed:',
      error instanceof Error ? error.message : error
    );

    return '';
  }
}