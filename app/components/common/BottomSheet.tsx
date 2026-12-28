import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { CloseIcon } from '../icons';
import { useDialogFocus } from '../../hooks/useDialogFocus';
import { useScrollLock } from '../../hooks/useScrollLock';
import { afterNextPaint } from '../../lib/afterNextPaint';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  header?: ReactNode;
  className?: string;
  children: ReactNode;
}

const TRANSITION_MS = 300;

export function BottomSheet({
  open,
  onClose,
  title,
  header,
  className,
  children,
}: BottomSheetProps) {
  const { t } = useTranslation();
  const sheetRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(open);
  const [entered, setEntered] = useState(false);

  useScrollLock(open);

  useEffect(() => {
    if (open) {
      setMounted(true);
      return;
    }
    setEntered(false);
    const unmount = setTimeout(() => setMounted(false), TRANSITION_MS);
    return () => clearTimeout(unmount);
  }, [open]);

  useEffect(() => {
    if (!mounted || !open) return;
    void sheetRef.current?.offsetWidth;
    return afterNextPaint(() => setEntered(true));
  }, [mounted, open]);

  useDialogFocus(sheetRef, mounted && entered);

  const onCloseEvent = useEffectEvent(onClose);
  useEffect(() => {
    if (!mounted) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseEvent();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [mounted]);

  if (!mounted || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className={`bottom-sheet-root${entered ? ' is-open' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="bottom-sheet__backdrop" role="presentation" onClick={onClose} />

      <div
        ref={sheetRef}
        tabIndex={-1}
        className={`bottom-sheet${className ? ` ${className}` : ''}`}
      >
        <span className="bottom-sheet__handle" aria-hidden="true" />

        {(title != null || header != null) && (
          <div className="bottom-sheet__head">
            {header ?? <h3 className="bottom-sheet__title">{title}</h3>}
            <button
              type="button"
              className="bottom-sheet__close"
              aria-label={t('blocks.header.close', 'Close')}
              onClick={onClose}
            >
              <CloseIcon aria-hidden="true" />
            </button>
          </div>
        )}

        <div className="bottom-sheet__body">{children}</div>
      </div>
    </div>,
    document.body
  );
}
