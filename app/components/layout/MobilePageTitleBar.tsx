import { useEffect, useState } from 'react';
import { useRouterState } from '@tanstack/react-router';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { ArrowRightIcon } from '../icons';
import { HOME_ROUTE_ID, PRODUCT_ROUTE_ID } from '../../lib/routeIds';

type MaybePage = { page?: { title?: string } };
type Match = { routeId: string; loaderData?: unknown };

function routePageTitle(state: { matches: Match[] }): string | undefined {
  for (let i = state.matches.length - 1; i >= 0; i--) {
    const title = (state.matches[i].loaderData as MaybePage | undefined)?.page?.title;
    if (title) return title;
  }
  return undefined;
}

function pageTitleState(state: { matches: Match[] }): {
  title?: string;
  isProductPage: boolean;
  isHomePage: boolean;
} {
  return {
    title: routePageTitle(state),
    isProductPage: state.matches.some((m) => m.routeId === PRODUCT_ROUTE_ID),
    isHomePage: state.matches.some((m) => m.routeId === HOME_ROUTE_ID),
  };
}

function cleanDocumentTitle(): string {
  if (typeof document === 'undefined') return '';
  return document.title.split(/\s+[|–—-]\s+/)[0].trim();
}

export function MobilePageTitleBar() {
  const { t } = useTranslation();
  const {
    title: routeTitle,
    isProductPage,
    isHomePage,
  } = useRouterState({ select: pageTitleState });
  const [docTitle, setDocTitle] = useState('');

  useEffect(() => {
    setDocTitle(routeTitle ? '' : cleanDocumentTitle());
  }, [routeTitle]);

  if (isProductPage || isHomePage) return null;

  const title = routeTitle || docTitle;
  if (!title) return null;

  return (
    <div className="mobile-page-title">
      <button
        type="button"
        className="mobile-page-title__back"
        onClick={() => {
          if (window.history.length > 1) window.history.back();
          else window.location.assign('/');
        }}
        aria-label={t('blocks.header.back', 'Back')}
      >
        <ArrowRightIcon aria-hidden="true" />
      </button>
      <h1 className="mobile-page-title__text">{title}</h1>
    </div>
  );
}
