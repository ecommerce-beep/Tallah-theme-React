import { useDocumentClass } from '@salla.sa/twilight-theme-engine/hooks/useDocumentClass';

export function useScrollLock(active: boolean) {
  useDocumentClass({ body: { class: active ? 'menu-opened' : undefined } });
}
