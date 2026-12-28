import { Suspense, useEffect, useState } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import { SallaUserMenu } from '@salla.sa/twilight-components-react/user-menu';
import { Pulse } from '@salla.sa/twilight-components-react/skeletons';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { useUser } from '@salla.sa/twilight-theme-engine/hooks/useUser';
import { Footer } from '@salla.sa/twilight-theme-engine/layout';
import { BottomSheet } from '../common';
import { useCloseOnDesktop } from '../../hooks/useCloseOnDesktop';
import { ROWS_IN_DELAY_MS, useStaggeredRows } from '../../hooks/useStaggeredRows';
import { ArrowLeftIcon, LanguagesIcon, MapPinIcon, Money01Icon } from '../icons';
import { openStoreSwitcher, type StoreSwitcher } from '../../lib/storeSwitchers';

interface MobileAccountSheetProps {
  open: boolean;
  onClose: () => void;
  onOpenImportantLinks: () => void;
}

function openLogin(onClose: () => void) {
  onClose();
  window.salla?.event?.dispatch('login::open');
}

const isUrl = (value: string) => /^https?:\/\//i.test(value);

function telegramHref(value: string): string {
  return isUrl(value) ? value : `https://t.me/${value.replace(/^@/, '')}`;
}

function whatsappHref(value: string): string {
  return isUrl(value) ? value : `https://wa.me/${value.replace(/[\s+-]/g, '')}`;
}

function openSwitcher(switcher: StoreSwitcher, onClose: () => void) {
  onClose();
  openStoreSwitcher(switcher);
}

interface ListRowProps {
  icon: ReactNode;
  label: ReactNode;
  value?: string;
  testId?: string;
}

function ListButton({
  icon,
  label,
  value,
  testId,
  onClick,
}: ListRowProps & { onClick: () => void }) {
  return (
    <button
      type="button"
      className="account-sheet__list-item"
      data-testid={testId}
      onClick={onClick}
    >
      <span className="account-sheet__list-icon">{icon}</span>
      <span className="account-sheet__list-label">{label}</span>
      {value && <span className="account-sheet__list-value">{value}</span>}
      <ArrowLeftIcon className="account-sheet__list-chevron" aria-hidden="true" />
    </button>
  );
}

function UserMenuCard({ open }: { open: boolean }) {
  const rowsIn = useStaggeredRows(
    open,
    '.account-sheet__user-menu',
    '.account-sheet__user-menu .s-user-menu-dropdown-item'
  );

  return (
    <div className="account-sheet__user-menu-card">
      <SallaUserMenu
        inline
        className={`account-sheet__user-menu${rowsIn ? ' is-in' : ''}`}
        suppressHydrationWarning
      />
      <UserMenuPlaceholder />
    </div>
  );
}

function UserMenuPlaceholder() {
  const [rowCount] = useState(() => {
    if (typeof window === 'undefined') return 6;
    const features = (window.salla?.config?.get('store.features') as string[] | undefined) ?? [];
    const canAccessWallet = (window as Window & { can_access_wallet?: boolean }).can_access_wallet;
    return (
      6 +
      (canAccessWallet ? 1 : 0) +
      (features.includes('loyalty-system') ? 1 : 0) +
      (features.includes('salla-account') ? 1 : 0)
    );
  });

  return (
    <ul className="account-sheet__user-menu-placeholder" aria-hidden="true">
      {Array.from({ length: rowCount }, (_, i) => (
        <li key={i} className="account-sheet__user-menu-placeholder-row">
          <Pulse className="h-6 w-6 shrink-0 rounded-full" />
          <Pulse className="h-4 w-28" />
        </li>
      ))}
    </ul>
  );
}

function LoginCard({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();

  return (
    <div className="account-sheet__login-card">
      <p className="account-sheet__login-title">
        {t('blocks.header.login_to_your_account', 'Log in to your store account')}
      </p>
      <button
        type="button"
        className="account-sheet__login"
        data-testid="account-sheet-login"
        onClick={() => openLogin(onClose)}
      >
        {t('blocks.header.login', 'Login')}
      </button>
    </div>
  );
}

function SettingsList({
  onClose,
  onOpenImportantLinks,
}: {
  onClose: () => void;
  onOpenImportantLinks: () => void;
}) {
  const { t, languageName } = useTranslation();
  const { store, currency } = useTwilight();

  const currencyLabel = currency?.name || currency?.symbol || currency?.code || 'SAR';

  const rows: {
    key: StoreSwitcher;
    show: boolean;
    icon: ReactNode;
    label: string;
    value?: string;
  }[] = [
    {
      key: 'language',
      show: !!store?.settings?.is_multilingual,
      icon: <LanguagesIcon aria-hidden="true" />,
      label: t('blocks.header.change_language', 'Change language'),
      value: languageName,
    },
    {
      key: 'currency',
      show: !!store?.settings?.currencies_enabled,
      icon: <Money01Icon aria-hidden="true" />,
      label: t('blocks.header.change_currency', 'Change currency'),
      value: currencyLabel,
    },
    {
      key: 'branch',
      show: !!store?.scope,
      icon: <MapPinIcon aria-hidden="true" />,
      label: t('blocks.header.branches', 'Branch'),
      value: store?.scope?.name,
    },
  ];

  return (
    <div className="account-sheet__list">
      {rows
        .filter((row) => row.show)
        .map((row) => (
          <ListButton
            key={row.key}
            icon={row.icon}
            label={row.label}
            value={row.value}
            onClick={() => openSwitcher(row.key, onClose)}
          />
        ))}

      <ListButton
        icon={<i className="sicon-list" aria-hidden="true" />}
        label={t('blocks.footer.important_links', 'Important links')}
        testId="account-sheet-important-links"
        onClick={onOpenImportantLinks}
      />
    </div>
  );
}

function ContactsList() {
  const { store } = useTwilight();
  const { t } = useTranslation();
  const contacts = store?.contacts;

  const rows = [
    contacts?.telegram
      ? {
          key: 'telegram',
          icon: 'sicon-paper-plane',
          label: t('blocks.footer.telegram', 'Telegram'),
          value: contacts.telegram,
          href: telegramHref(contacts.telegram),
        }
      : null,
    contacts?.email
      ? {
          key: 'email',
          icon: 'sicon-mail-letter',
          label: t('blocks.footer.email', 'Email'),
          value: contacts.email,
          href: `mailto:${contacts.email}`,
        }
      : null,
    contacts?.mobile
      ? {
          key: 'mobile',
          icon: 'sicon-phone',
          label: t('blocks.footer.mobile', 'Mobile'),
          value: contacts.mobile,
          href: `tel:${contacts.mobile}`,
        }
      : null,
    contacts?.phone && contacts.phone !== contacts.mobile
      ? {
          key: 'phone',
          icon: 'sicon-phone',
          label: t('blocks.footer.phone', 'Phone'),
          value: contacts.phone,
          href: `tel:${contacts.phone}`,
        }
      : null,
    contacts?.whatsapp
      ? {
          key: 'whatsapp',
          icon: 'sicon-whatsapp',
          label: t('blocks.footer.whatsapp', 'WhatsApp'),
          value: contacts.whatsapp,
          href: whatsappHref(contacts.whatsapp),
        }
      : null,
  ].filter((row): row is NonNullable<typeof row> => row !== null);

  if (!rows.length) return null;

  return (
    <div className="account-sheet__list account-sheet__contacts">
      {rows.map((row) => {
        const isExternal = row.key === 'telegram' || row.key === 'whatsapp';
        return (
          <a
            key={row.key}
            href={row.href}
            {...(isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            className="account-sheet__contact-item"
          >
            <span className="account-sheet__contact-text">
              <span className="account-sheet__contact-label">{row.label}</span>
              <span className="account-sheet__contact-value unicode">{row.value}</span>
            </span>
            <i className={row.icon} aria-hidden="true" />
          </a>
        );
      })}
    </div>
  );
}

export function MobileAccountSheet({ open, onClose, onOpenImportantLinks }: MobileAccountSheetProps) {
  const { t } = useTranslation();
  const { isLoggedIn } = useUser();

  useCloseOnDesktop(open, onClose);

  const [itemsIn, setItemsIn] = useState(false);
  useEffect(() => {
    if (!open) {
      setItemsIn(false);
      return;
    }
    const stagger = setTimeout(() => setItemsIn(true), ROWS_IN_DELAY_MS);
    return () => clearTimeout(stagger);
  }, [open]);

  const closeOnLink = (e: MouseEvent) => {
    if ((e.target as Element).closest('a[href]:not([target="_blank"])')) onClose();
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={t('common.titles.my_account', 'My Account')}
      className="account-sheet"
    >
      <div
        role="presentation"
        className={`account-sheet__content${itemsIn ? ' is-in' : ''}`}
        onClick={closeOnLink}
      >
        {isLoggedIn ? <UserMenuCard open={open} /> : <LoginCard onClose={onClose} />}
        <SettingsList onClose={onClose} onOpenImportantLinks={onOpenImportantLinks} />
        <ContactsList />
        <Suspense fallback={null}>
          <Footer inSheet />
        </Suspense>
      </div>
    </BottomSheet>
  );
}
