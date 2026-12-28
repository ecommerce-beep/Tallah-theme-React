interface PaymentSettings {
  payments?: string[] | null;
  made_in_ksa?: boolean;
  certificate?: { id?: string | number | null } | null;
}

export function hasPaymentContent(settings: PaymentSettings | null | undefined): boolean {
  return Boolean(settings?.payments?.length || settings?.made_in_ksa || settings?.certificate?.id);
}
