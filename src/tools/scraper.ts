/**
 * Web Scraper Tool — Extracts clean text content from URLs.
 * 
 * Uses Cheerio (lightweight HTML parser, no headless browser needed).
 * Strips navigation, scripts, styles, ads — keeps only article content.
 */
import * as cheerio from 'cheerio';

export interface ScrapedPage {
  url: string;
  title: string;
  content: string;
  byteSize: number;
}

/**
 * Scrape a URL and extract its main text content.
 * Returns cleaned text, title, and byte size.
 */
export async function scrapePage(url: string, maxChars = 8000): Promise<ScrapedPage | null> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000); // 10s timeout

    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; ResearchAgent/1.0)',
        'Accept': 'text/html,application/xhtml+xml',
      },
    });
    clearTimeout(timeout);

    if (!response.ok) return null;

    const html = await response.text();
    const $ = cheerio.load(html);

    // Remove non-content elements
    $('script, style, nav, footer, header, aside, .sidebar, .menu, .nav, .advertisement, .ad, iframe, noscript').remove();

    // Extract title
    const title = $('title').first().text().trim() || 
                  $('h1').first().text().trim() || 
                  'Untitled';

    // Extract main content (prefer article/main elements, fall back to body)
    let content = '';
    const mainSelectors = ['article', 'main', '[role="main"]', '.content', '.post', '.entry'];
    
    for (const selector of mainSelectors) {
      const el = $(selector).first();
      if (el.length && el.text().trim().length > 200) {
        content = el.text();
        break;
      }
    }

    // Fallback to body
    if (!content) {
      content = $('body').text();
    }

    // Clean up whitespace
    content = content
      .replace(/\s+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
      .slice(0, maxChars);

    return {
      url,
      title,
      content,
      byteSize: Buffer.byteLength(content, 'utf8'),
    };
  } catch (error: any) {
    return null;
  }
}

/**
 * Scrape multiple URLs concurrently.
 * Uses Promise.allSettled for resilience — failed URLs are silently skipped.
 */
export async function parallelScrape(urls: string[], maxChars = 8000): Promise<ScrapedPage[]> {
  const settled = await Promise.allSettled(
    urls.map((url) => scrapePage(url, maxChars))
  );

  return settled
    .filter((r): r is PromiseFulfilledResult<ScrapedPage | null> => r.status === 'fulfilled')
    .map((r) => r.value)
    .filter((page): page is ScrapedPage => page !== null);
}
