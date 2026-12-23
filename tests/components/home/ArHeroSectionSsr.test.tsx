import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, fireEvent, render } from '@testing-library/react';
import { ArHeroSectionSsr } from '../../../app/components/home/ArHeroSectionSsr';

// PROTOTYPE tests: `ArHeroSection`'s behaviour, for the slider whose slides the server renders.

const state = vi.hoisted(() => ({
  locale: 'ar',
  onAfterInit: undefined as undefined | ((swiper: unknown) => void),
  sliderProps: {} as Record<string, unknown>,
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

// Swiper lays slides out from measured widths, which jsdom does not have: keep its props visible instead.
vi.mock('swiper/react', () => ({
  Swiper: (props: Record<string, unknown>) => {
    state.sliderProps = props;
    state.onAfterInit = props.onAfterInit as typeof state.onAfterInit;
    return (
      <div data-testid="slider" className={`swiper ${props.className as string}`}>
        <div className="swiper-wrapper">{props.children as React.ReactNode}</div>
      </div>
    );
  },
  SwiperSlide: ({ className, style, children }: { className?: string; style?: React.CSSProperties; children?: React.ReactNode }) => (
    <div className={`swiper-slide ${className ?? ''}`} style={style}>
      {children}
    </div>
  ),
}));

const banner = (over: Record<string, unknown> = {}) => ({
  desktop_bg: 'https://cdn.example/d.webp',
  mobile_bg: 'https://cdn.example/m.webp',
  items_alignment: [{ value: 'center' }],
  items_alignment_vertical: [{ value: 'center' }],
  block_title: 'اكتشف الفخامة',
  blocktitle_color: '#ffffff',
  subtext: 'إعادة تعريف الأناقة',
  subtext_color: '#ffffff',
  transparent_button: true,
  button_bottom: false,
  button_text: 'تسوق الآن',
  button_text_color: '#FAFAFA',
  button_bg: '#262626',
  url: 'https://store.example/c1',
  ...over,
});

const slides = (c: HTMLElement) => [...c.querySelectorAll('.ar-hero-slider__banner')] as HTMLElement[];

function fakeSwiper(running = true) {
  const handlers: Record<string, () => void> = {};
  const autoplay = {
    running,
    start: vi.fn(() => {
      autoplay.running = true;
      handlers.autoplayStart?.();
    }),
    stop: vi.fn(() => {
      autoplay.running = false;
      handlers.autoplayStop?.();
    }),
  };
  return {
    autoplay,
    params: { autoplay: { delay: 2000 } },
    on: vi.fn((event: string, fn: () => void) => {
      handlers[event] = fn;
    }),
    off: vi.fn((event: string) => {
      delete handlers[event];
    }),
  };
}

function reducedMotion(matches: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: query.includes('reduce') ? matches : false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia;
}

beforeEach(() => {
  state.locale = 'ar';
  reducedMotion(false);
});

afterEach(() => {
  state.onAfterInit = undefined;
});

describe('ArHeroSectionSsr', () => {
  it('renders nothing without banners', () => {
    const { container } = render(<ArHeroSectionSsr data={{}} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders every banner as a slide of the slider, with no separate copy of the first', () => {
    const { container } = render(
      <ArHeroSectionSsr data={{ position: 2, banner: [banner(), banner({ block_title: 'عروض', button_text: 'اكتشف' })] }} />
    );
    expect(container.querySelector('section')?.className).toContain('AR-slider-hero-section-2');
    expect(container.querySelector('.ar-hero-poster')).toBeNull();
    const items = slides(container);
    expect(items).toHaveLength(2);
    expect(items.every((slide) => slide.closest('[data-testid="slider"]'))).toBe(true);
    expect(items[0].className).toContain('swiper-slide');
    expect(items[0].querySelector('h2')?.textContent).toBe('اكتشف الفخامة');
    expect(items[0].querySelector('h2')?.getAttribute('data-swiper-parallax')).toBe('-700');
    expect(items[0].querySelector('p')?.getAttribute('data-swiper-parallax')).toBe('-500');
    expect(items[1].querySelector('h2')?.textContent).toBe('عروض');
    expect(items[1].querySelector('a.button')?.textContent).toBe('اكتشف');
  });

  it('drops the loading placeholder once the page is live', () => {
    const { container } = render(<ArHeroSectionSsr data={{ banner: [banner(), banner()] }} />);
    // (effects have run: `render` mounts the component)
    expect(container.querySelector('.ar-hero-swiper__placeholder')).toBeNull();
    expect(container.querySelector('.s-skeleton-slider')).toBeNull();
  });

  it('gives the slider the classes salla-slider gives itself, so the same rules lay it out', () => {
    const { container } = render(<ArHeroSectionSsr data={{ position: 3, banner: [banner()] }} />);
    const host = container.querySelector('#sub-banner-slider-3')!;
    for (const name of ['subbanner-slider', 's-slider-wrapper', 'carousel-slider', 's-slider-has-notitle', 's-slider-v-centered', 's-slider-horizontal']) {
      expect(host.className).toContain(name);
    }
    expect(host.querySelector('.swiper.s-slider-container')).toBeTruthy();
  });

  it('runs Swiper as salla-slider does (parallax, bullets, autoplay only for several banners), but rewinds instead of looping so no slide node moves', () => {
    render(<ArHeroSectionSsr data={{ position: 4, banner: [banner(), banner()] }} />);
    expect(state.sliderProps).toMatchObject({
      loop: false,
      rewind: true,
      slidesPerView: 'auto',
      centeredSlides: false,
      autoHeight: false,
      parallax: true,
      speed: 1000,
      spaceBetween: 0,
      autoplay: { delay: 2000, disableOnInteraction: false, pauseOnMouseEnter: true },
      pagination: { el: '.AR-slider-hero-section-4 .swiper-pagination', type: 'bullets', clickable: true },
    });
    expect((state.sliderProps.modules as unknown[]).length).toBe(4);
    expect(state.sliderProps.navigation).toBeUndefined();

    render(<ArHeroSectionSsr data={{ banner: [banner()] }} />);
    expect(state.sliderProps.autoplay).toBe(false);
  });

  it('aligns each banner from its own settings; an unknown horizontal value reads as the end', () => {
    const { container } = render(
      <ArHeroSectionSsr
        data={{
          banner: [
            banner(),
            banner({ items_alignment: 'start', items_alignment_vertical: [{ value: 'start' }] }),
            banner({ items_alignment: undefined, items_alignment_vertical: 'end' }),
          ],
        }}
      />
    );
    const wrap = (el: HTMLElement) => el.querySelector('.text-wrapper')?.className ?? '';
    const [a, b, c] = slides(container);
    expect(wrap(a)).toContain('text-center items-center');
    expect(wrap(a)).toContain('justify-center');
    expect(wrap(b)).toContain('text-start items-start');
    expect(wrap(b)).toContain('justify-start');
    expect(wrap(c)).toContain('text-end items-end');
    expect(wrap(c)).toContain('justify-end');
  });

  it('puts the button under the text, or at the bottom of the banner with button_bottom', () => {
    const { container } = render(<ArHeroSectionSsr data={{ banner: [banner(), banner({ button_bottom: true })] }} />);
    const [inline, bottom] = slides(container);
    expect(inline.querySelector('.position a.button')).toBeTruthy();
    expect(bottom.querySelector('.position a.button')).toBeNull();
    expect(bottom.querySelector(':scope > a.button')?.className).toContain('mt-auto');
    expect(bottom.querySelector('a.button')?.className).toContain('ar-hero-slider__cta--bottom');
    expect(inline.querySelector('.ar-hero-slider__cta--bottom')).toBeNull();
  });

  it('keeps per-banner colors, and the mobile scrim only for default light text', () => {
    const { container } = render(
      <ArHeroSectionSsr
        data={{ banner: [banner(), banner({ blocktitle_color: '#112233', button_bg: '#b3261e', transparent_button: false })] }}
      />
    );
    const [a, b] = slides(container);
    expect(a.className).toContain('ar-hero-slider__banner--scrim');
    expect(b.className).not.toContain('ar-hero-slider__banner--scrim');
    expect((b.querySelector('h2') as HTMLElement).style.color).toBe('rgb(17, 34, 51)');
    expect((b.querySelector('a.button') as HTMLElement).style.getPropertyValue('--ar-btn-bg')).toBe('#b3261e');
    expect(b.querySelector('.ar-btn--transparent')).toBeNull();
  });

  it('makes the whole banner the link when it has no button', () => {
    const { container } = render(<ArHeroSectionSsr data={{ banner: [banner({ button_text: '' })] }} />);
    const link = container.querySelector('a') as HTMLAnchorElement;
    expect(container.querySelector('a.button')).toBeNull();
    expect(link.getAttribute('href')).toBe('https://store.example/c1');
    expect(link.getAttribute('aria-label')).toBe('اكتشف الفخامة');
  });

  it('draws the bullets container outside the slider, and reads per-language text', () => {
    state.locale = 'en';
    const { container } = render(
      <ArHeroSectionSsr data={{ banner: [banner({ block_title: { ar: 'عنوان', en: 'Title' } })] }} />
    );
    const bullets = container.querySelector('.swiper-pagination.ar-hero-slider__bullets')!;
    expect(bullets.closest('[data-testid="slider"]')).toBeNull();
    expect(container.querySelector('h2')?.textContent).toBe('Title');
  });
});

describe('ArHeroSectionSsr images', () => {
  const raf = () => vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => (cb(0), 1));

  it('draws the first banner image as an <img> before the slider runs: phone image, desktop one for md and up', () => {
    const { container } = render(<ArHeroSectionSsr data={{ banner: [banner(), banner()], position: 1 }} />);
    const [first, second] = slides(container);
    const media = first.querySelector('picture.ar-hero-poster__media')!;
    expect(first.className).toContain('ar-hero-slider__banner--media');
    expect(media.querySelector('source')?.getAttribute('media')).toBe('(min-width: 768px)');
    expect(media.querySelector('source')?.getAttribute('srcset')).toBe('https://cdn.example/d.webp');
    expect(media.querySelector('img')?.getAttribute('src')).toBe('https://cdn.example/m.webp');
    expect(media.querySelector('img')?.getAttribute('alt')).toBe('');
    expect(media.querySelector('img')?.getAttribute('fetchpriority')).toBe('high');
    expect(first.style.getPropertyValue('--ar-bg-mobile')).toBe('');
    expect(second.querySelector('picture, img')).toBeNull();
  });

  it('keeps a normal priority for a hero further down the page', () => {
    const { container } = render(<ArHeroSectionSsr data={{ banner: [banner()], position: 3 }} />);
    expect(slides(container)[0].querySelector('img')?.hasAttribute('fetchpriority')).toBe(false);
  });

  it('uses a single <img> for one image on every screen, and the desktop image on phones when there is no phone image', () => {
    const same = render(<ArHeroSectionSsr data={{ banner: [banner({ mobile_bg: 'https://cdn.example/d.webp' })] }} />);
    expect(same.container.querySelector('source')).toBeNull();
    expect(same.container.querySelector('img')?.getAttribute('src')).toBe('https://cdn.example/d.webp');
    const noPhone = render(<ArHeroSectionSsr data={{ banner: [banner({ mobile_bg: '' })] }} />);
    expect(noPhone.container.querySelector('img')?.getAttribute('src')).toBe('https://cdn.example/d.webp');
  });

  it('gives the later banners their backgrounds once the page is live, with the desktop image for a missing phone one', () => {
    const { container } = render(<ArHeroSectionSsr data={{ banner: [banner(), banner({ mobile_bg: '' })] }} />);
    // (effects have run: `render` mounts the component)
    const second = slides(container)[1];
    expect(second.style.getPropertyValue('--ar-bg-desktop')).toBe('url("https://cdn.example/d.webp")');
    expect(second.style.getPropertyValue('--ar-bg-mobile')).toBe('url("https://cdn.example/d.webp")');
  });

  it('hands the first banner over to its CSS background once the slider has initialised, and leaves the slides in place', async () => {
    const frames = raf();
    try {
      const { container } = render(<ArHeroSectionSsr data={{ banner: [banner(), banner()], position: 1 }} />);
      const before = slides(container);
      const title = before[0].querySelector('h2');
      await act(async () => state.onAfterInit?.(fakeSwiper()));
      const after = slides(container);
      expect(after[0]).toBe(before[0]);
      expect(after[0].querySelector('h2')).toBe(title);
      expect(after[0].querySelector('picture')).toBeNull();
      expect(after[0].className).not.toContain('ar-hero-slider__banner--media');
      expect(after[0].style.getPropertyValue('--ar-bg-mobile')).toBe('url("https://cdn.example/m.webp")');
      expect(after[0].style.getPropertyValue('--ar-bg-desktop')).toBe('url("https://cdn.example/d.webp")');
    } finally {
      frames.mockRestore();
    }
  });
});

describe('ArHeroSectionSsr pause / play', () => {
  const two = { banner: [banner(), banner()] };

  it('has no control for a single banner', () => {
    const { container } = render(<ArHeroSectionSsr data={{ banner: [banner()] }} />);
    expect(container.querySelector('.hero-autoplay-toggle')).toBeNull();
  });

  it('keeps the control hidden until the slider is up, then offers to pause', () => {
    const { container } = render(<ArHeroSectionSsr data={two} />);
    const button = container.querySelector('.hero-autoplay-toggle') as HTMLButtonElement;
    expect(button.hidden).toBe(true);
    act(() => state.onAfterInit?.(fakeSwiper()));
    expect(button.hidden).toBe(false);
    expect(button.getAttribute('aria-label')).toBe('Pause automatic slide show');
  });

  it('stops and restarts the slide show, and the label follows', () => {
    const swiper = fakeSwiper();
    const { container } = render(<ArHeroSectionSsr data={two} />);
    act(() => state.onAfterInit?.(swiper));
    const button = container.querySelector('.hero-autoplay-toggle') as HTMLButtonElement;

    fireEvent.click(button);
    expect(swiper.autoplay.stop).toHaveBeenCalled();
    expect(button.getAttribute('aria-label')).toBe('Resume automatic slide show');

    fireEvent.click(button);
    expect(swiper.autoplay.start).toHaveBeenCalled();
    expect(button.getAttribute('aria-label')).toBe('Pause automatic slide show');
  });

  it('stops the slide show on load when the system asks for reduced motion', () => {
    reducedMotion(true);
    const swiper = fakeSwiper();
    render(<ArHeroSectionSsr data={two} />);
    act(() => state.onAfterInit?.(swiper));
    expect(swiper.autoplay.stop).toHaveBeenCalled();
  });
});

describe('ArHeroSectionSsr first image preload', () => {
  const links = () =>
    [...document.querySelectorAll('link[rel="preload"][as="image"]')].map((l) => [l.getAttribute('href'), l.getAttribute('media')]);

  it('asks for the first banner image for each screen size when the hero opens the page', () => {
    render(<ArHeroSectionSsr data={{ banner: [banner(), banner()], position: 1 }} />);
    expect(links()).toEqual([
      ['https://cdn.example/d.webp', '(min-width: 768px)'],
      ['https://cdn.example/m.webp', '(max-width: 767px)'],
    ]);
  });

  it('asks for nothing when the hero sits further down the page', () => {
    render(<ArHeroSectionSsr data={{ banner: [banner()], position: 3 }} />);
    expect(links()).toEqual([]);
  });
});
