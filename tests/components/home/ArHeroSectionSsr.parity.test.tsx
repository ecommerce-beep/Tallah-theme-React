import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { act, render } from '@testing-library/react';
import { ArHeroSection } from '../../../app/components/home/ArHeroSection';
import { ArHeroSectionSsr } from '../../../app/components/home/ArHeroSectionSsr';

// PROTOTYPE test: for many merchant settings, each slide of the server-rendered slider is the same element tree
// (classes, inline styles, content) as the slide `ArHeroSection` hands to `salla-slider`, once both sliders are up.

const state = vi.hoisted(() => ({
  locale: 'ar',
  init: [] as Array<(arg: unknown) => void>,
}));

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
  useTranslation: () => ({ locale: state.locale, t: (_k: string, fb?: string) => fb ?? _k }),
}));

vi.mock('@salla.sa/twilight-theme-engine/common', () => ({
  Link: ({ to, children, ...rest }: { to: string; children?: React.ReactNode }) => (
    <a href={to} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock('@salla.sa/twilight-components-react/slider', () => ({
  SallaSlider: (props: Record<string, unknown>) => {
    state.init.push((swiper) => (props.onAfterInit as (e: { detail: unknown }) => void)({ detail: swiper }));
    return <div data-testid="slider">{props.children as React.ReactNode}</div>;
  },
}));

vi.mock('swiper/react', () => ({
  Swiper: (props: Record<string, unknown>) => {
    state.init.push(props.onAfterInit as (arg: unknown) => void);
    return <div data-testid="slider">{props.children as React.ReactNode}</div>;
  },
  SwiperSlide: ({ className, style, children }: { className?: string; style?: React.CSSProperties; children?: React.ReactNode }) => (
    <div className={`swiper-slide ${className ?? ''}`} style={style}>
      {children}
    </div>
  ),
}));

const fakeSwiper = () => ({ autoplay: { running: true, start() {}, stop() {} }, params: { autoplay: {} }, on() {}, off() {} });

const D = (n: number) => `https://cdn.example/desktop-${n}.webp`;
const M = (n: number) => `https://cdn.example/mobile-${n}.webp`;
const LONG =
  'نص طويل جدا يمتد على عدة أسطر ليختبر التفاف الكلمات داخل الشريحة على الشاشات الصغيرة والكبيرة معا دون أن يخرج عن حدود البانر أو يغطي الزر السفلي';

const base = (n: number, over: Record<string, unknown> = {}) => ({
  desktop_bg: D(n),
  mobile_bg: M(n),
  items_alignment: 'center',
  items_alignment_vertical: 'center',
  block_title: `عنوان ${n}`,
  blocktitle_color: '#ffffff',
  subtext: `وصف ${n}`,
  subtext_color: '#FAFAFA',
  transparent_button: true,
  button_bottom: false,
  button_text: 'تسوق الان',
  button_text_color: '#FAFAFA',
  button_bg: '#262626',
  url: `https://store.example/c${n}`,
  ...over,
});

const CASES: Record<string, { position?: number; locale?: string; banner: Record<string, unknown>[] }> = {
  'one banner': { banner: [base(1)] },
  'two banners, as the demo store': { banner: [base(1, { button_bottom: true }), base(2, { mobile_bg: '' })] },
  'three banners with every alignment': {
    banner: [
      base(1, { items_alignment: [{ value: 'start' }], items_alignment_vertical: [{ value: 'start' }] }),
      base(2, { items_alignment: 'center', items_alignment_vertical: 'center', button_bottom: true }),
      base(3, { items_alignment: 'end', items_alignment_vertical: 'end' }),
    ],
  },
  'five banners with long and short text': {
    banner: [base(1, { subtext: 'قصير' }), base(2, { block_title: LONG, subtext: LONG }), base(3, { subtext: LONG }), base(4, { block_title: '' }), base(5, { subtext: '' })],
  },
  'custom colors, a filled button, and no scrim': {
    banner: [base(1, { blocktitle_color: '#112233', subtext_color: '#445566', transparent_button: false, button_bg: '#b3261e', button_text_color: '#000000' }), base(2)],
  },
  'no button: the banner is the link; and no link at all': { banner: [base(1, { button_text: '' }), base(2, { button_text: '', url: '' }), base(3, { url: 'javascript:alert(1)' })] },
  'image only, and text only': { banner: [base(1, { block_title: '', subtext: '', button_text: '' }), base(2, { desktop_bg: '', mobile_bg: '' })] },
  'phone image only, desktop image only, the same image': {
    banner: [base(1, { desktop_bg: '' }), base(2, { mobile_bg: '' }), base(3, { mobile_bg: D(3) })],
  },
  'first banner without any image': { banner: [base(1, { desktop_bg: '', mobile_bg: '' }), base(2)] },
  'Theme Editor shapes: prefixed keys, image objects, per-language text': {
    locale: 'en',
    banner: [
      { 'banner.desktop_bg': { url: D(1) }, 'banner.mobile_bg': { url: M(1) }, 'banner.block_title': { ar: 'عنوان', en: 'Title' }, 'banner.subtext': 'Text', 'banner.button_text': 'Shop', 'banner.url': { url: 'https://store.example/c1' }, 'banner.items_alignment': [{ value: 'start' }] },
      { ...base(2), en: { block_title: 'Second', subtext: 'Second text', button_text: 'Go' } },
    ],
  },
  'further down the page': { position: 3, banner: [base(1), base(2)] },
};

/** A slide as the browser has it, without the classes Swiper itself adds or the order they come in. */
function normalise(slide: Element) {
  const copy = slide.cloneNode(true) as HTMLElement;
  const classes = copy.className.split(/\s+/).filter(Boolean).sort().join(' ');
  return { classes, style: copy.getAttribute('style') ?? '', html: copy.innerHTML };
}

async function settled(ui: React.ReactElement) {
  state.init = [];
  const raf = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => (cb(0), 1));
  try {
    const view = render(ui);
    await act(async () => {
      state.init.at(-1)?.(fakeSwiper());
    });
    await act(async () => {});
    return view;
  } finally {
    raf.mockRestore();
  }
}

describe('ArHeroSectionSsr slides match ArHeroSection slides', () => {
  for (const [name, data] of Object.entries(CASES)) {
    it(name, async () => {
      state.locale = data.locale ?? 'ar';
      const props = { data: { banner: data.banner, position: data.position ?? 1 } };
      const old = await settled(<ArHeroSection {...props} />);
      const oldSlides = [...old.container.querySelectorAll('[data-testid="slider"] .ar-hero-slider__banner')].map(normalise);
      const oldToggle = old.container.querySelector('.hero-autoplay-toggle')?.outerHTML;
      const oldSection = old.container.querySelector('section')!.className;
      expect(old.container.querySelector('.ar-hero-poster')).toBeNull();
      old.unmount();

      const next = await settled(<ArHeroSectionSsr {...props} />);
      const newSlides = [...next.container.querySelectorAll('[data-testid="slider"] .ar-hero-slider__banner')].map(normalise);
      expect(newSlides).toHaveLength(data.banner.length);
      expect(newSlides).toEqual(oldSlides);
      expect(next.container.querySelector('.hero-autoplay-toggle')?.outerHTML).toBe(oldToggle);
      expect(next.container.querySelector('section')!.className).toBe(oldSection);
      expect(next.container.querySelector('picture')).toBeNull();
      next.unmount();
    });
  }
});
