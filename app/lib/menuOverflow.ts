import type { MenuItem } from '@salla.sa/twilight-theme-engine/types';

export const MORE_MENU_ATTR = 'data-more-menu';

export const MORE_MENU_ID = 'more-menu';

export const pruneUntitled = (items: MenuItem[]): MenuItem[] =>
  items
    .filter((item) => item.title != null && item.title !== '')
    .map((item) =>
      item.children?.length ? { ...item, children: pruneUntitled(item.children) } : item
    );

export function menuProductIds(item: MenuItem): number[] {
  const raw = (item as MenuItem & { products?: unknown }).products;
  const list = Array.isArray(raw)
    ? raw
    : typeof raw === 'string'
      ? raw.replace(/[[\]\s]/g, '').split(',')
      : typeof raw === 'number'
        ? [raw]
        : [];
  return list.map(Number).filter((id) => Number.isInteger(id) && id > 0);
}

export function fitCount(
  widths: number[],
  available: number,
  moreWidth: number,
  gap: number
): number {
  const total = widths.reduce((sum, width) => sum + width, 0) + gap * (widths.length - 1);
  if (total <= available) return widths.length;

  let used = moreWidth;
  let count = 0;
  while (count < widths.length && used + gap + widths[count] <= available) {
    used += gap + widths[count];
    count += 1;
  }
  return count;
}

export function splitMenu(items: MenuItem[], fit: number, moreTitle: string): MenuItem[] {
  if (fit >= items.length) return items;
  return [
    ...items.slice(0, fit),
    { id: MORE_MENU_ID, title: moreTitle, url: '#', children: items.slice(fit) },
  ];
}

export const PANEL_ROWS = 8;
export const PANEL_MAX_COLUMNS = 4;

export function panelColumns(count: number): number {
  return Math.min(PANEL_MAX_COLUMNS, Math.max(1, Math.ceil(count / PANEL_ROWS)));
}
