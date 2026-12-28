import { useEffect, useState } from 'react';

const VAR = '--app-safe-area-top';

function read(): number {
  const value = parseFloat(document.documentElement.style.getPropertyValue(VAR));
  return Number.isFinite(value) ? value : 0;
}

export function useAppSafeAreaTop(): number {
  const [top, setTop] = useState(0);

  useEffect(() => {
    setTop(read());
    const observer = new MutationObserver(() => setTop(read()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });
    return () => observer.disconnect();
  }, []);

  return top;
}
