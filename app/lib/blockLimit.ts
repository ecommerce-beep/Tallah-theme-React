export function blockLimit(value: unknown): number | undefined {
  const limit = typeof value === 'string' ? Number(value.trim()) : value;
  return typeof limit === 'number' && Number.isInteger(limit) && limit > 0 ? limit : undefined;
}
