import { isNativeApp } from '@salla.sa/twilight-theme-engine/native-app';

export type StoreSwitcher = 'language' | 'currency' | 'branch';

interface SallaMobileSheets {
  openLanguages?: () => unknown;
  openCurrencies?: () => unknown;
}

function openNativeSheet(sheet: 'language' | 'currency'): boolean {
  if (!isNativeApp()) return false;
  const salla = window.salla as
    | { mobile?: SallaMobileSheets; event?: { dispatch?: (name: string, data?: unknown) => void } }
    | undefined;
  const open = sheet === 'language' ? salla?.mobile?.openLanguages : salla?.mobile?.openCurrencies;
  if (typeof open === 'function') open.call(salla?.mobile);
  else salla?.event?.dispatch?.(`mobile::${sheet}.open`, {});
  return true;
}

export function openStoreSwitcher(switcher: StoreSwitcher): void {
  if (switcher !== 'branch' && openNativeSheet(switcher)) return;
  window.salla?.event?.dispatch(switcher === 'branch' ? 'scopes::open' : 'localization::open');
}
