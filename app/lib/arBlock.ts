import { safeHref } from './localizedSetting';

export const isDefaultLight = (color: unknown) => {
  const value = typeof color === 'string' ? color.trim().toLowerCase() : '';
  return value === '' || value === '#fff' || value === '#ffffff';
};

export const cssUrl = (image: string) => {
  const safe = safeHref(image);
  return safe ? `url("${safe.replace(/["\\\n]/g, (c) => (c === '\n' ? '' : `\\${c}`))}")` : undefined;
};

export const colorVar = (color: unknown) => (typeof color === 'string' && color.trim() ? color.trim() : undefined);

export const plainText = (value: string) => value.replace(/<[^>]*>/g, '').trim();

export interface ArProductsQuery {
  source: 'categories' | 'selected' | 'latest' | 'sales';
  sourceValue?: number[];
}

export function resolveArProducts(
  sourceType: string,
  categories: unknown,
  products: unknown
): ArProductsQuery | undefined {
  if (sourceType === 'latest' || sourceType === 'sales') return { source: sourceType };
  if (sourceType === 'categories' || sourceType === 'selected') {
    const ids = pickerIds(sourceType === 'categories' ? categories : products);
    return ids.length ? { source: sourceType, sourceValue: ids } : undefined;
  }
  return undefined;
}

const idFromUrl = (url: unknown): number | undefined => {
  const match = typeof url === 'string' ? /\/[cp](\d+)(?:[/?#]|$)/.exec(url) : null;
  return match ? Number(match[1]) : undefined;
};

export function pickerIds(value: unknown): number[] {
  const list = Array.isArray(value) ? value : value == null || value === '' ? [] : [value];
  return list
    .map((item) => {
      const raw =
        item && typeof item === 'object' ? ((item as { id?: unknown }).id ?? (item as { value?: unknown }).value) : item;
      const numeric = typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : raw;
      if (typeof numeric === 'number' && Number.isFinite(numeric)) return numeric;
      return item && typeof item === 'object' ? idFromUrl((item as { url?: unknown }).url) : undefined;
    })
    .filter((id): id is number => typeof id === 'number');
}

export function collectionItems<T extends Record<string, unknown>>(value: unknown, collection: string, locale?: string): T[] {
  if (!Array.isArray(value)) return [];
  const prefix = `${collection}.`;
  const strip = (key: string) => (key.startsWith(prefix) ? key.slice(prefix.length) : key);
  return value
    .filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
    .map((item) => {
      const bare: Record<string, unknown> = {};
      for (const [key, v] of Object.entries(item)) {
        const name = strip(key);
        if (!(name in bare) || key === name) bare[name] = v;
      }
      const own = locale ? item[locale] : undefined;
      if (own && typeof own === 'object' && !Array.isArray(own)) {
        for (const [key, v] of Object.entries(own as Record<string, unknown>)) bare[strip(key)] = v;
      }
      return bare as T;
    });
}
