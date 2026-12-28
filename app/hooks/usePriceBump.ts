import { useEffect, useRef, useState } from 'react';

export function usePriceBump(...values: unknown[]): number {
  const signature = values.join('|');
  const [bump, setBump] = useState(0);
  const previous = useRef<string | null>(null);

  useEffect(() => {
    if (previous.current === null) {
      previous.current = signature;
      return;
    }
    if (previous.current !== signature) {
      previous.current = signature;
      setBump((n) => n + 1);
    }
  }, [signature]);

  return bump;
}
