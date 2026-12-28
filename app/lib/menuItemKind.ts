import type { MenuItem } from '@salla.sa/twilight-theme-engine/types';

export type BuiltInMenuKind = 'offers' | 'blog' | 'brands';

const KINDS: readonly BuiltInMenuKind[] = ['offers', 'blog', 'brands'];

const asKind = (value: unknown): BuiltInMenuKind | null =>
  typeof value === 'string' && (KINDS as readonly string[]).includes(value)
    ? (value as BuiltInMenuKind)
    : null;

export function builtInMenuKind(
  item: Pick<MenuItem, 'id' | 'url' | 'attrs'>
): BuiltInMenuKind | null {
  const byId = asKind(item.id);
  if (byId) return byId;
  const byAttrs = asKind(item.attrs?.match(/\bid="([^"]+)"/)?.[1]);
  if (byAttrs) return byAttrs;
  const path = (item.url ?? '').split(/[?#]/)[0].replace(/^[a-z]+:\/\/[^/]+/i, '');
  return asKind(path.split('/').filter(Boolean).pop());
}
