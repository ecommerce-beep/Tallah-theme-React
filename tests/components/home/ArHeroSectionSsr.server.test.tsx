// @vitest-environment node
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { ArHeroSectionSsr } from '../../../app/components/home/ArHeroSectionSsr';

// PROTOTYPE test: the real Swiper component, rendered as the server renders it (no browser).

// The shared setup mocks this package without the skeletons; this is the markup of its `BackgroundSliderSkeleton`.
vi.mock('@salla.sa/twilight-components-react', () => ({
  BackgroundSliderSkeleton: () => (
    <div className="s-skeleton-slider ">
      <div className="s-skeleton-pulse rounded-md s-skeleton-slider-image" />
      <div className="s-skeleton-thumbs-centered">
        {[1, 2, 3].map((i) => (
          <div key={i} className="s-skeleton-pulse rounded-md s-skeleton-bgslider-dot" />
        ))}
      </div>
    </div>
  ),
}));

vi.mock('@salla.sa/twilight-theme-engine/i18n', () => ({
  useTranslation: () => ({ locale: 'ar', t: (_k: string, fb?: string) => fb ?? _k }),
}));

vi.mock('@salla.sa/twilight-theme-engine/common', () => ({
  Link: ({ to, children, ...rest }: { to: string; children?: React.ReactNode }) => (
    <a href={to} {...rest}>
      {children}
    </a>
  ),
}));

const banner = (over: Record<string, unknown> = {}) => ({
  desktop_bg: 'https://cdn.example/d.webp',
  mobile_bg: 'https://cdn.example/m.webp',
  items_alignment: 'center',
  items_alignment_vertical: 'center',
  block_title: 'اكتشف الفخامة',
  subtext: 'إعادة تعريف الأناقة',
  button_text: 'تسوق الآن',
  url: 'https://store.example/c1',
  ...over,
});

describe('ArHeroSectionSsr on the server', () => {
  const html = renderToString(
    <ArHeroSectionSsr data={{ position: 1, banner: [banner(), banner({ block_title: 'عروض', mobile_bg: 'https://cdn.example/m2.webp' })] }} />
  );

  it('sends every slide inside the slider, in order, with its text', () => {
    const wrapper = html.split('class="swiper-wrapper"')[1];
    expect(wrapper).toBeTruthy();
    expect(html.match(/class="swiper-slide /g)).toHaveLength(2);
    expect(wrapper.indexOf('اكتشف الفخامة')).toBeGreaterThan(-1);
    expect(wrapper.indexOf('عروض')).toBeGreaterThan(wrapper.indexOf('اكتشف الفخامة'));
    expect(html).not.toContain('ar-hero-poster"');
  });

  it('sends the loading placeholder before the slider, not inside it', () => {
    const placeholder = html.indexOf('class="ar-hero-swiper__placeholder" aria-hidden="true"');
    expect(placeholder).toBeGreaterThan(-1);
    expect(placeholder).toBeLessThan(html.indexOf('id="sub-banner-slider-1"'));
    expect(html.split('id="sub-banner-slider-1"')[1]).not.toContain('s-skeleton');
    expect(html.match(/s-skeleton-slider /g)).toHaveLength(1);
  });

  it('sends the first banner image as a high-priority <img>, and no image for the banners that are off screen', () => {
    expect(html).toMatch(/<img[^>]+src="https:\/\/cdn\.example\/m\.webp"[^>]+fetchPriority="high"/);
    expect(html).not.toContain('m2.webp');
    expect(html).not.toContain('--ar-bg-mobile');
  });

  it('sends the bullets container and the hidden pause button', () => {
    expect(html).toContain('class="swiper-pagination ar-hero-slider__bullets"');
    expect(html).toMatch(/class="hero-autoplay-toggle"[^>]*hidden=""/);
  });
});
