export type PriceRangeProblem = 'invalid' | 'order';

export interface PriceRangeCheck {
  empty: boolean;
  problem: PriceRangeProblem | null;
  canApply: boolean;
}

function priceOf(raw: string): number | null {
  const text = raw.trim();
  if (text === '') return null;
  return Number(text);
}

export function checkPriceRange(minRaw: string, maxRaw: string): PriceRangeCheck {
  const min = priceOf(minRaw);
  const max = priceOf(maxRaw);
  if (min === null && max === null) return { empty: true, problem: null, canApply: false };

  const bad = (value: number | null) => value !== null && (!Number.isFinite(value) || value < 0);
  if (bad(min) || bad(max)) return { empty: false, problem: 'invalid', canApply: false };
  if (min !== null && max !== null && min > max) return { empty: false, problem: 'order', canApply: false };
  return { empty: false, problem: null, canApply: true };
}
