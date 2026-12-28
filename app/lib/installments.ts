export function hasNoInstallmentProviders(installments: unknown): boolean {
  return Array.isArray(installments) && installments.length === 0;
}
