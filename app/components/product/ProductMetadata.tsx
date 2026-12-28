import { useEffect, useRef } from 'react';
import { SallaMetadata } from '@salla.sa/twilight-components-react/metadata';

interface ProductMetadataProps {
  className?: string;
}

export function ProductMetadata({ className }: ProductMetadataProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    let opened = false;
    const openFirst = () => {
      if (opened) return;
      const first = root.querySelector<HTMLElement>('.s-metadata-box');
      if (!first) return;
      first.classList.add('is-open');
      opened = true;
      observer.disconnect();
    };

    const observer = new MutationObserver(openFirst);
    observer.observe(root, { childList: true, subtree: true });
    openFirst();

    const onClick = (event: MouseEvent) => {
      const header = (event.target as HTMLElement).closest('.s-metadata-box-header');
      if (header && root.contains(header)) {
        header.parentElement?.classList.toggle('is-open');
      }
    };
    root.addEventListener('click', onClick);

    return () => {
      observer.disconnect();
      root.removeEventListener('click', onClick);
    };
  }, []);

  return (
    <div ref={rootRef} className={`product-metadata${className ? ` ${className}` : ''}`}>
      <SallaMetadata />
    </div>
  );
}
