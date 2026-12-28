
export type PriceDirection = 'asc' | 'desc';

export interface PriceSortConfig {
  direction: PriceDirection;
  sort: string;
  saleSort: string;
}

const PRICE_SORTS: Record<string, PriceSortConfig> = {
  priceFromLowToTop: { direction: 'asc', sort: 'priceFromLowToTop', saleSort: 'salePriceFromLowToTop' },
  priceFromTopToLow: { direction: 'desc', sort: 'priceFromTopToLow', saleSort: 'salePriceFromTopToLow' },
};

const SORTABLE_SOURCES = new Set(['categories', 'search']);

export function priceSortFor(sort: string | undefined, sourceType: string | undefined): PriceSortConfig | null {
  if (!sort || !sourceType || !SORTABLE_SOURCES.has(sourceType)) return null;
  return PRICE_SORTS[sort] ?? null;
}

export interface PricedItem {
  id: number | string;
  is_on_sale?: boolean;
  price?: unknown;
  regular_price?: unknown;
  sale_price?: unknown;
  starting_price?: unknown;
}

function amountOf(raw: unknown): number | null {
  const value = typeof raw === 'object' && raw !== null ? (raw as { amount?: unknown }).amount : raw;
  if (value === undefined || value === null || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

export function displayedPrice(item: PricedItem): number | null {
  const raw = item.is_on_sale ? item.sale_price : item.starting_price ? item.starting_price : item.price;
  const amount = amountOf(raw);
  return amount === null || amount === 0 ? null : amount;
}

const showsStartingPrice = (item: PricedItem) => !item.is_on_sale && Boolean(item.starting_price);

export interface PricePage<T> {
  items: T[];
  next: string | null | undefined;
}

export type FetchPricePage<T> = (sort: string, token: string | null) => Promise<PricePage<T>>;

export class PriceOrderUnavailable extends Error {
  constructor() {
    super('The displayed-price order needs more requests than allowed');
    this.name = 'PriceOrderUnavailable';
  }
}

export interface EffectivePriceOptions<T extends PricedItem> {
  fetchPage: FetchPricePage<T>;
  config: PriceSortConfig;
  pageSize?: number;
  maxScanPages?: number;
}

export interface EffectivePriceList<T> {
  next(): Promise<{ items: T[]; done: boolean }>;
  hasSales(): Promise<boolean>;
  exact(): boolean;
}

export function createEffectivePriceList<T extends PricedItem>({
  fetchPage,
  config,
  pageSize = 16,
  maxScanPages = 8,
}: EffectivePriceOptions<T>): EffectivePriceList<T> {
  const { direction, sort, saleSort } = config;

  const key = (value: number | null) => (value === null ? (direction === 'asc' ? Infinity : -Infinity) : value);
  const compare = (a: number, b: number) => (a === b ? 0 : direction === 'asc' ? (a < b ? -1 : 1) : a > b ? -1 : 1);
  const priceKey = (item: T) => key(displayedPrice(item));

  let aBuf: T[] = [];
  let aToken: string | null = null;
  let aDone = false;
  let aBound: number | null = null;
  const aSeen = new Set<T['id']>();
  const aSale = new Map<T['id'], T>();
  let bBuf: T[] = [];
  let bToken: string | null = null;
  let bDone = false;
  const bSeen = new Set<T['id']>();
  const orphaned = new Set<T['id']>();
  let bFrontier: number | null = null;

  let lastKey: number | null = null;
  let inexact = false;
  let saleProbe: Promise<boolean> | null = null;

  const addOrphan = (item: T, from: number) => {
    if (orphaned.has(item.id)) return;
    orphaned.add(item.id);
    const k = priceKey(item);
    let at = bBuf.length;
    for (let i = from; i < bBuf.length; i += 1) {
      if (compare(k, priceKey(bBuf[i])) < 0) {
        at = i;
        break;
      }
    }
    if (lastKey !== null && compare(k, lastKey) < 0) inexact = true;
    bBuf.splice(at, 0, item);
  };

  const reconcile = (from: number) => {
    if (bFrontier === null) return;
    const frontier = bFrontier;
    aSale.forEach((item, id) => {
      if (!bSeen.has(id) && (bDone || compare(priceKey(item), frontier) < 0)) addOrphan(item, from);
    });
  };

  const readB = async () => {
    const page = await fetchPage(saleSort, bToken);
    bToken = page.next ?? null;
    bDone = !page.next;
    page.items.forEach((item) => {
      if (bSeen.has(item.id)) return;
      bSeen.add(item.id);
      bBuf.push(item);
    });
    const last = page.items[page.items.length - 1];
    if (last) bFrontier = priceKey(last);
    else if (bDone) bFrontier = direction === 'asc' ? Infinity : -Infinity;
  };

  const readA = async (from: number) => {
    const page = await fetchPage(sort, aToken);
    aToken = page.next ?? null;
    aDone = !page.next;
    page.items.forEach((item) => {
      if (aSeen.has(item.id)) return;
      aSeen.add(item.id);
      const apiKey = amountOf(item.regular_price) ?? amountOf(item.price);
      if (apiKey !== null) aBound = apiKey;
      if (item.is_on_sale) {
        aSale.set(item.id, item);
        reconcile(from);
      } else {
        aBuf.push(item);
      }
    });
  };

  let queue: Promise<unknown> = Promise.resolve();
  const serial = <R>(task: () => Promise<R>): Promise<R> => {
    const result = queue.then(task, task);
    queue = result.catch(() => undefined);
    return result;
  };

  return {
    exact: () => !inexact,
    hasSales: () => {
      saleProbe ??= serial(async () => {
        if (bBuf.length === 0 && !bDone && bSeen.size === 0) await readB();
        return bBuf.length > 0 || !bDone;
      });
      return saleProbe;
    },
    next: () =>
      serial(async () => {
        const out: T[] = [];
        let a = 0;
        let b = 0;
        let scans = 0;
        while (out.length < pageSize) {
          if (b >= bBuf.length && !bDone) {
            await readB();
            reconcile(b);
            continue;
          }
          const bHead = bBuf[b];
          if (a >= aBuf.length && !aDone) {
            if (bHead && aBound !== null && compare(priceKey(bHead), aBound) <= 0) {
              out.push(bHead);
              b += 1;
              continue;
            }
            scans += 1;
            if (scans > maxScanPages) throw new PriceOrderUnavailable();
            await readA(b);
            continue;
          }
          const aHead = aBuf[a];
          if (!aHead && !bHead) break;
          if (aHead && (!bHead || compare(priceKey(aHead), priceKey(bHead)) <= 0)) {
            out.push(aHead);
            a += 1;
          } else {
            out.push(bHead);
            b += 1;
          }
        }
        aBuf = aBuf.slice(a);
        bBuf = bBuf.slice(b);
        out.forEach((item) => {
          if (showsStartingPrice(item)) inexact = true;
          lastKey = priceKey(item);
        });
        return { items: out, done: aDone && aBuf.length === 0 && bDone && bBuf.length === 0 };
      }),
  };
}
