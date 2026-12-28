import type { RefObject } from 'react';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';

export interface CarouselDotsProps {
  track: RefObject<HTMLElement | null>;
  visible: number;
  progress: number;
}

export function pageCount(visible: number): number {
  return visible >= 0.99 ? 1 : Math.ceil(1 / visible - 0.05);
}

export function CarouselDots({ track, visible, progress }: CarouselDotsProps) {
  const { t } = useTranslation();
  const pages = pageCount(visible);
  if (pages < 2) return null;

  const active = Math.round(progress * (pages - 1));

  const goTo = (page: number) => {
    const el = track.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const forward = getComputedStyle(el).direction === 'rtl' ? -1 : 1;
    el.scrollTo({ left: forward * (page / (pages - 1)) * max, behavior: 'smooth' });
  };

  return (
    <div className="carousel-dots">
      {Array.from({ length: pages }, (_, page) => (
        <button
          key={page}
          type="button"
          className={`carousel-dots__dot${page === active ? ' is-active' : ''}`}
          aria-label={`${t('blocks.home.slider_page', 'Slide')} ${page + 1}`}
          aria-current={page === active ? 'true' : undefined}
          onClick={() => goTo(page)}
        />
      ))}
    </div>
  );
}
