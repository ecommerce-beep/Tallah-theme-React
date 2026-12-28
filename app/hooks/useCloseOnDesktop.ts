import { useEffect, useEffectEvent } from 'react';
import { MOBILE_QUERY } from './useMobileViewport';

export function useCloseOnDesktop(open: boolean, onClose: () => void): void {
  const onCloseEvent = useEffectEvent(onClose);
  useEffect(() => {
    if (!open) return;
    const mql = window.matchMedia(MOBILE_QUERY);
    const onChange = () => {
      if (!mql.matches) onCloseEvent();
    };
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, [open]);
}
