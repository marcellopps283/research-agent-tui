import fs from 'fs';
import path from 'path';

export interface ResearchEntry {
  id: string;
  timestamp: number;
  type: 'log' | 'search_result' | 'insight' | 'steering';
  content: string;
  metadata?: any;
}

export class ResearchDatabase {
  private filePath: string;

  constructor(filename = 'research_data.jsonl') {
    this.filePath = path.resolve(process.cwd(), filename);
    // Create if not exists
    if (!fs.existsSync(this.filePath)) {
      fs.writeFileSync(this.filePath, '', 'utf8');
    }
  }

  /**
   * Appends a new entry to the JSONL file. Crash resilient.
   */
  public append(entry: Omit<ResearchEntry, 'timestamp'>) {
    const fullEntry: ResearchEntry = {
      ...entry,
      timestamp: Date.now(),
    };
    const line = JSON.stringify(fullEntry) + '\n';
    fs.appendFileSync(this.filePath, line, 'utf8');
  }

  /**
   * Streams all entries (useful for Map-Reduce phase at the end)
   */
  public getAllEntries(): ResearchEntry[] {
    if (!fs.existsSync(this.filePath)) return [];
    
    const content = fs.readFileSync(this.filePath, 'utf8');
    const lines = content.split('\n').filter(line => line.trim() !== '');
    
    return lines.map(line => {
      try {
        return JSON.parse(line) as ResearchEntry;
      } catch (e) {
        return null;
      }
    }).filter(Boolean) as ResearchEntry[];
  }

  /**
   * In-Memory RAG Search (BM25-lite Keyword Scoring)
   * Prevents LLM context overflow by fetching only relevant scraped chunks.
   */
  public searchEntries(query: string, limit: number = 5): ResearchEntry[] {
    const entries = this.getAllEntries().filter(e => e.type === 'search_result' || e.type === 'insight');
    if (!query) return entries.slice(0, limit);

    const keywords = query.toLowerCase().split(/\\s+/).filter(w => w.length > 3);
    
    const scored = entries.map(entry => {
      let score = 0;
      const content = entry.content.toLowerCase();
      for (const kw of keywords) {
        if (content.includes(kw)) score += 1;
        // Boost title/metadata hits
        if (entry.metadata?.title && entry.metadata.title.toLowerCase().includes(kw)) score += 2;
        if (entry.metadata?.subQuestion && entry.metadata.subQuestion.toLowerCase().includes(kw)) score += 3;
      }
      return { entry, score };
    });

    return scored
      .filter(s => s.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(s => s.entry);
  }
}

// Singleton export
export const db = new ResearchDatabase();
