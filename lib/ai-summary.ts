
import { unstable_cache } from 'next/cache';

const MODEL = '@cf/google/gemma-4-26b-a4b-it';

const MIN_SOURCE_WORDS = 60;
const MAX_SOURCE_CHARS = 7000;

type CloudflareResult = {
  success?: boolean;
  errors?: Array<{ message?: string }>;
  result?: {
    choices?: Array<{
      message?: {
        content?: string;
      };
    }>;
  };
};

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function validateSummary(value: unknown): string | null {
  if (typeof value !== 'string') return null;

  const summary = value
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/^["'`]+|["'`]+$/g, '')
    .replace(/^(summary|quick summary)\s*:\s*/i, '')
    .replace(/\s+/g, ' ')
    .trim();

  const words = countWords(summary);

  return words >= 50 && words <= 60
    ? summary
    : null;
}

async function requestSummary(
  title: string,
  publisher: string,
  articleText: string,
  retry: boolean
): Promise<string | null> {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;

  if (!accountId || !apiToken) {
    throw new Error('Cloudflare credentials are missing.');
  }

  const endpoint =
    `https://api.cloudflare.com/client/v4/accounts/` +
    `${accountId}/ai/run/${MODEL}`;

  const response = await fetch(endpoint, {
    method: 'POST',

    headers: {
      Authorization: `Bearer ${apiToken}`,
      'Content-Type': 'application/json',
    },

    body: JSON.stringify({
      messages: [
        {
          role: 'system',
          content: `
You are the BharatBrief news editor.

Write a news summary of 50 to 60 words.

Rules:
- Use only information present in the article.
- Preserve names, numbers, dates and important facts.
- Use clear and neutral English.
- Do not invent background or missing information.
- Do not add opinions.
- Do not repeat the headline unnecessarily.
- Return one paragraph only.
- Return INSUFFICIENT_SOURCE if the material
  does not contain enough information.
          `.trim(),
        },
        {
          role: 'user',
          content: `
Publisher: ${publisher}

Headline:
${title}

Original source material:
${articleText}

${retry ? `
IMPORTANT: Your previous answer did not satisfy
the 50–60 word requirement. Rewrite it using
exactly 55 words, while preserving source accuracy.
` : ''}
          `.trim(),
        },
      ],

      max_completion_tokens: 220,
      temperature: 0.1,

      chat_template_kwargs: {
        enable_thinking: false,
      },
    }),

    cache: 'no-store',
    signal: AbortSignal.timeout(30000),
  });

  const responseText = await response.text();

  if (!response.ok) {
    throw new Error(
      `Cloudflare HTTP ${response.status}: ${responseText.slice(0, 350)}`
    );
  }

  let data: CloudflareResult;

  try {
    data = JSON.parse(responseText) as CloudflareResult;
  } catch {
    throw new Error('Cloudflare returned invalid JSON.');
  }

  if (data.success === false) {
    throw new Error(
      data.errors?.map((e) => e.message).join('; ') ||
      'Cloudflare model request failed.'
    );
  }

  const generated =
    data.result?.choices?.[0]?.message?.content || '';

  return validateSummary(generated);
}

// A successful summary is cached for 30 days.
// Failed validation throws, so it can be retried later.
const cachedSummary = unstable_cache(
  async (
    title: string,
    publisher: string,
    articleText: string
  ): Promise<string> => {

    let summary = await requestSummary(
      title,
      publisher,
      articleText,
      false
    );

    // Retry once if the first output is invalid.
    if (!summary) {
      console.warn(
        `[BharatBrief AI] Retrying summary: ${title}`
      );

      summary = await requestSummary(
        title,
        publisher,
        articleText,
        true
      );
    }

    // Failed results are not cached.
    if (!summary) {
      throw new Error(
        'Model failed to produce a valid 50–60 word summary.'
      );
    }

    return summary;
  },

  ['bharatbrief-ai-summary-v4'],

  {
    revalidate: 60 * 60 * 24 * 30,
  }
);

export async function generateAiNewsSummary(
  title: string,
  publisher: string,
  articleText: string
): Promise<string | null> {

  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;

  if (!accountId || !apiToken) {
    console.error('[BharatBrief AI] Missing API credentials.');
    return null;
  }

  const source = articleText
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_SOURCE_CHARS);

  if (countWords(source) < MIN_SOURCE_WORDS) {
    console.info(
      `[BharatBrief AI] Insufficient RSS content: ${title}`
    );
    return null;
  }

  try {
    console.info(
      `[BharatBrief AI] Requesting summary: ${title}`
    );

    const summary = await cachedSummary(
      title.slice(0, 300),
      publisher.slice(0, 150),
      source
    );

    console.info(
      `[BharatBrief AI] Summary ready: ${title}`
    );

    return summary;

  } catch (error) {
    console.error(
      '[BharatBrief AI] Summary error:',
      error instanceof Error ? error.message : error
    );

    return null;
  }
}
