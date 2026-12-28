import type { MouseEvent } from 'react';
import { SallaMenu } from '@salla.sa/twilight-components-react/menu';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { BottomSheet } from '../common';
import { useCloseOnDesktop } from '../../hooks/useCloseOnDesktop';
import { useStaggeredRows } from '../../hooks/useStaggeredRows';

interface ImportantLinksSheetProps {
  open: boolean;
  onClose: () => void;
}

export function ImportantLinksSheet({ open, onClose }: ImportantLinksSheetProps) {
  const { t } = useTranslation();

  useCloseOnDesktop(open, onClose);
  const rowsIn = useStaggeredRows(
    open,
    '.important-links-sheet__menu',
    '.important-links-sheet__menu .s-menu-footer-item'
  );

  const closeOnLink = (e: MouseEvent) => {
    if ((e.target as Element).closest('a[href]:not([target="_blank"])')) onClose();
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={t('blocks.footer.important_links', 'Important links')}
      className="important-links-sheet"
    >
      <div role="presentation" onClick={closeOnLink}>
        <SallaMenu
          source="footer"
          className={`important-links-sheet__menu${rowsIn ? ' is-in' : ''}`}
          suppressHydrationWarning
        />
      </div>
    </BottomSheet>
  );
}
