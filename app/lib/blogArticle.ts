
export interface BlogArticleData {
  id?: string | number;
  name?: string;
  url?: string;
  image?: string;
  promotion_title?: string;
  summary?: string;
  description?: string;
  author?: string | { name?: string; url?: string };
  created_at?: string | number | { date: string; timezone_type: number; timezone: string };
}

export function blogArticleId(item: unknown): string | undefined {
  const raw = item && typeof item === 'object' ? (item as { id?: unknown }).id : item;
  if (typeof raw === 'number') return Number.isFinite(raw) ? String(raw) : undefined;
  if (typeof raw !== 'string' || !raw.trim()) return undefined;
  return raw.match(/(\d+)\s*$/)?.[1] ?? raw.trim();
}

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
};

export function plainText(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(#\d+|#x[\da-f]+|[a-z]+);/gi, (entity, code: string) => {
      if (code[0] !== '#') return ENTITIES[code.toLowerCase()] ?? entity;
      const hex = code[1] === 'x' || code[1] === 'X';
      const point = hex ? parseInt(code.slice(2), 16) : Number(code.slice(1));
      return point >= 0 && point <= 0x10ffff ? String.fromCodePoint(point) : entity;
    })
    .replace(/\s+/g, ' ')
    .trim();
}

export function blogArticleExcerpt(article: BlogArticleData): string {
  const summary = article.promotion_title?.trim() || article.summary?.trim();
  if (summary) return summary;
  return article.description ? plainText(article.description) : '';
}

export function blogArticleAuthor(article: BlogArticleData): string {
  const { author } = article;
  return (typeof author === 'string' ? author : author?.name)?.trim() ?? '';
}
