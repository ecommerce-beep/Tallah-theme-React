import { useEffect, useState } from 'react';
import { afterNextPaint } from '../lib/afterNextPaint';

export const ROWS_IN_DELAY_MS = 350;

export function useStaggeredRows(
  open: boolean,
  containerSelector: string,
  rowSelector: string
): boolean {
  const [rowsIn, setRowsIn] = useState(false);

  useEffect(() => {
    if (!open) {
      setRowsIn(false);
      return;
    }

    let timer: ReturnType<typeof setTimeout> | undefined;
    let cancelPaint: (() => void) | undefined;
    let observer: MutationObserver | undefined;

    const release = () => {
      timer = setTimeout(() => {
        void document.querySelector<HTMLElement>(containerSelector)?.offsetWidth;
        cancelPaint = afterNextPaint(() => setRowsIn(true));
      }, ROWS_IN_DELAY_MS);
    };

    if (document.querySelector(rowSelector)) {
      release();
    } else {
      observer = new MutationObserver(() => {
        if (document.querySelector(rowSelector)) {
          observer?.disconnect();
          release();
        }
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }

    return () => {
      observer?.disconnect();
      clearTimeout(timer);
      cancelPaint?.();
    };
  }, [open, containerSelector, rowSelector]);

  return rowsIn;
}
