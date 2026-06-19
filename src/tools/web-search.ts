/**
 * Web Search Tool — Uses DuckDuckGo (no API key required).
 * 
 * This is the primary search tool for the research agent.
 * It scrapes DuckDuckGo's public search results, making it
 * perfect for an open-source portfolio project (zero setup for users).
 */
import { search, SafeSearchType } from 'duck-duck-scrape';
import { tavily } from '@tavily/core';

export interface SearchResult {
  title: string;
  url: string;
  snippet: string;
}

const delay = (ms: number) => new Promise((res) => setTimeout(res, ms));

let lastDdgRequest = 0;

/**
 * Search the web using Tavily AI (Primary) or DuckDuckGo (Fallback).
 */
export async function webSearch(query: string, maxResults = 8, retries = 3): Promise<SearchResult[]> {
  const tavilyKey = process.env.TAVILY_API_KEY;

  if (tavilyKey) {
    try {
      const tvly = tavily({ apiKey: tavilyKey });
      const response = await tvly.search(query, {
        searchDepth: "basic",
        maxResults,
      });

      return response.results.map((r: any) => ({
        title: r.title,
        url: r.url,
        snippet: r.content,
      }));
    } catch (error: any) {
      console.error(`[web_search] Tavily Error: ${error.message}. Falling back to DDG...`);
      // Fall through to DDG
    }
  }

  // Fallback: DuckDuckGo Scraper with Rate Limit Mitigation
  try {
    // Global Debounce for DDG to prevent Anomaly blocks
    const now = Date.now();
    const timeSinceLast = now - lastDdgRequest;
    if (timeSinceLast < 2500) {
      await delay(2500 - timeSinceLast);
    }
    lastDdgRequest = Date.now();

    const response = await search(query, {
      safeSearch: SafeSearchType.OFF,
    });

    if (!response.results || response.results.length === 0) {
      return [];
    }

    return response.results.slice(0, maxResults).map((r) => ({
      title: r.title,
      url: r.url,
      snippet: r.description,
    }));
  } catch (error: any) {
    if (retries > 0) {
      await delay(3000);
      return webSearch(query, maxResults, retries - 1);
    }
    throw new Error(`[web_search] Error: ${error.message}`);
  }
}

/**
 * Run multiple search queries concurrently.
 * Used by executor agents to parallelize research.
 * 
 * @param queries - Array of search query strings
 * @param maxResultsPerQuery - Max results per individual query
 */
export async function parallelSearch(
  queries: string[],
  maxResultsPerQuery = 6
): Promise<Map<string, SearchResult[]>> {
  const results = new Map<string, SearchResult[]>();
  
  // Run all searches concurrently with Promise.allSettled for resilience
  const settled = await Promise.allSettled(
    queries.map((q) => webSearch(q, maxResultsPerQuery))
  );

  settled.forEach((result, index) => {
    if (result.status === 'fulfilled') {
      results.set(queries[index], result.value);
    } else {
      results.set(queries[index], []);
    }
  });

  return results;
}
