import { memo, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { A11y, Autoplay, Pagination, Parallax } from 'swiper/modules';
import { BackgroundSliderSkeleton } from '@salla.sa/twilight-components-react';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { dropdownSetting, imageSetting, linkSetting, localizedSetting } from '../../lib/localizedSetting';
import { collectionItems, colorVar, cssUrl, isDefaultLight, plainText } from '../../lib/arBlock';
import { ArButton } from './ArButton';
import type { ArHeroBanner, ArHeroSectionProps } from './ArHeroSection';

/*
  PROTOTYPE (local experiment, not approved for production): `ArHeroSection` with its slides rendered by the server.

  `ArHeroSection` draws the slider with the `salla-slider` web component, which only exists once the SDK has loaded, so
  the server sends a copy of the first banner and the slider later draws the banners again in new elements. Here the
  slides are in the server's HTML and Swiper (the library inside `salla-slider`) takes those same elements over, with
  the configuration `salla-slider` runs with. To go back: bind `AR-Hero-section` to `ArHeroSection` in `router.tsx`.
*/

/** The part of a Swiper instance the pause / play control uses. */
interface SwiperLike {
  autoplay?: { running: boolean; start: () => void; stop: () => void };
  params: { autoplay?: unknown };
  on: (event: string, handler: () => void) => void;
  off: (event: string, handler: () => void) => void;
}

const ALIGN_X = (value: string) =>
  value === 'center' ? 'text-center items-center' : value === 'start' ? 'text-start items-start' : 'text-end items-end';
const ALIGN_Y = (value: string) => (value === 'start' ? 'justify-start' : value === 'end' ? 'justify-end' : 'justify-center');

const MODULES = [A11y, Autoplay, Pagination, Parallax];

/** Pause / play for the automatic slide change (WCAG 2.2.2): `ArHeroSection`'s, unchanged. */
function useAutoplayControl(api: SwiperLike | null) {
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(true);
  const pausedByUser = useRef(false);

  useEffect(() => {
    if (!api?.autoplay || !api.params.autoplay) return;
    const autoplay = api.autoplay;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const sync = () => setPlaying(autoplay.running);
    api.on('autoplayStart', sync);
    api.on('autoplayStop', sync);

    const applyMotionPreference = () => {
      if (reduced?.matches) autoplay.stop();
      else if (!pausedByUser.current) autoplay.start();
    };
    if (reduced?.matches) autoplay.stop();
    reduced?.addEventListener?.('change', applyMotionPreference);

    sync();
    setReady(true);
    return () => {
      api.off('autoplayStart', sync);
      api.off('autoplayStop', sync);
      reduced?.removeEventListener?.('change', applyMotionPreference);
    };
  }, [api]);

  const toggle = useCallback(() => {
    const autoplay = api?.autoplay;
    if (!autoplay) return;
    if (autoplay.running) {
      pausedByUser.current = true;
      autoplay.stop();
    } else {
      pausedByUser.current = false;
      autoplay.start();
    }
  }, [api]);

  return { ready, playing, toggle };
}

export const ArHeroSectionSsr = memo(function ArHeroSectionSsr({ data }: ArHeroSectionProps) {
  const { t, locale } = useTranslation();
  const banners = collectionItems<ArHeroBanner>(data.banner, 'banner', locale);
  const position = data.position ?? 1;
  const many = banners.length > 1;
  const [api, setApi] = useState<SwiperLike | null>(null);
  // The banners after the first are off screen until the slider runs. Their images wait for it, as they do behind
  // `salla-slider`, so they do not compete with the first banner's image for the first paint.
  const [live, setLive] = useState(false);
  useEffect(() => setLive(true), []);
  // The first banner's image is an <img> until the slider runs, then the slide's own CSS background, as it is behind
  // `salla-slider` (where the <img> belonged to the first-paint copy). 'both' draws the background under the <img>
  // first, so nothing shows between the two.
  const [image, setImage] = useState<'img' | 'both' | 'background'>('img');
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    if (image !== 'both') return;
    let alive = true;
    const finish = () => requestAnimationFrame(() => requestAnimationFrame(() => alive && setImage('background')));
    const src = section.current?.querySelector<HTMLImageElement>('.ar-hero-poster__img')?.currentSrc;
    if (src) {
      const loaded = new Image();
      loaded.src = src;
      loaded.decode().then(finish, finish);
    } else finish();
    return () => {
      alive = false;
    };
  }, [image]);
  const { ready, playing, toggle } = useAutoplayControl(api);

  // What `salla-slider` passes to Swiper for this block (`type="carousel"`, no arrows, the block's `sliderConfig`).
  const params = useMemo(
    () => ({
      modules: MODULES,
      // Not `salla-slider`'s `loop: true`: a looping Swiper moves slide nodes in the DOM and offsets them with a transform
      // to hide it, which Chrome reports as a layout shift (about 0.1 CLS, once, when autoplay first wraps). `rewind`
      // gives the same endless show without moving a node: after the last banner it slides back to the first.
      loop: false,
      rewind: many,
      slidesPerView: 'auto' as const,
      centeredSlides: false,
      autoHeight: false,
      spaceBetween: 0,
      speed: 1000,
      parallax: true,
      pagination: {
        el: `.AR-slider-hero-section-${position} .swiper-pagination`,
        type: 'bullets' as const,
        clickable: true,
      },
      autoplay: many ? { delay: 2000, disableOnInteraction: false, pauseOnMouseEnter: true } : false,
    }),
    [position, many]
  );
  const onAfterInit = useCallback((swiper: unknown) => {
    setApi(swiper as SwiperLike);
    setImage((now) => (now === 'img' ? 'both' : now));
  }, []);

  if (!banners.length) return null;

  const first = position === 1 ? banners[0] : undefined;
  const firstDesktop = first ? imageSetting(first.desktop_bg, locale) : '';
  const firstMobile = first ? imageSetting(first.mobile_bg, locale) || firstDesktop : '';

  return (
    <section
      ref={section}
      className={`AR-slider-hero-section AR-slider-hero-section-${position}${many ? ' ar-hero-slider--many' : ''}`}
      suppressHydrationWarning
    >
      {firstDesktop && firstDesktop === firstMobile ? (
        <link rel="preload" as="image" href={firstDesktop} fetchPriority="high" />
      ) : (
        <>
          {firstDesktop && <link rel="preload" as="image" href={firstDesktop} fetchPriority="high" media="(min-width: 768px)" />}
          {firstMobile && <link rel="preload" as="image" href={firstMobile} fetchPriority="high" media="(max-width: 767px)" />}
        </>
      )}
      <div className="wrapper">
        <div className="relative">
          {/* The loading placeholder `salla-slider` shows until the page is live, behind the first banner: it is what
              shows through until the banner's image has arrived, as it does behind the first-paint copy. */}
          {!live && (
            <div className="ar-hero-swiper__placeholder" aria-hidden="true">
              <BackgroundSliderSkeleton />
            </div>
          )}
          {/* The classes `salla-slider` gives itself for this block, so the same rules lay the slider out. */}
          <div
            id={`sub-banner-slider-${position}`}
            className="subbanner-slider ar-hero-swiper s-slider-wrapper carousel-slider s-slider-has-notitle s-slider-v-centered s-slider-horizontal"
          >
            {/* A new slider when banners are added or removed (a live edit): Swiper does not take up a changed
                slide show setting on a running instance. */}
            <Swiper key={banners.length} className="s-slider-container" {...params} onAfterInit={onAfterInit}>
              {banners.map((item, index) => {
                const title = localizedSetting(item.block_title, locale).trim();
                const subtext = localizedSetting(item.subtext, locale).trim();
                const buttonText = localizedSetting(item.button_text, locale).trim();
                const href = linkSetting(item.url, locale);
                const alignX = ALIGN_X(dropdownSetting(item.items_alignment));
                const alignY = ALIGN_Y(dropdownSetting(item.items_alignment_vertical));
                const desktopUrl = imageSetting(item.desktop_bg, locale);
                // A banner with no phone image uses its desktop one, as in `ArHeroSection`.
                const mobileUrl = imageSetting(item.mobile_bg, locale) || desktopUrl;
                const scrim =
                  Boolean(title || subtext) &&
                  (!title || isDefaultLight(item.blocktitle_color)) &&
                  (!subtext || isDefaultLight(item.subtext_color));
                // Until the slider runs the first banner draws its image as an `<img>`, as its first-paint copy did: `bootClient` (the engine)
                // holds the app's scripts back until every `img[fetchpriority="high"]` has loaded. `object-fit: cover`
                // centred is the slide's `background: center / cover`; the phone's dark layer is drawn over it by CSS.
                const media = index === 0 && image !== 'background' && Boolean(desktopUrl || mobileUrl);
                const backgrounds =
                  (media && image === 'img') || (index > 0 && !live)
                    ? undefined
                    : ({ '--ar-bg-desktop': cssUrl(desktopUrl), '--ar-bg-mobile': cssUrl(mobileUrl) } as CSSProperties);
                const button = buttonText && (
                  <ArButton
                    text={buttonText}
                    href={href}
                    color={item.button_text_color}
                    bg={item.button_bg}
                    transparent={item.transparent_button}
                    className={`block text-center rounded-md px-4 py-2 text-[clamp(0.75rem,0.6447rem+0.4493vw,1.094rem)] transition-all sm:px-7 ${
                      item.button_bottom ? 'ar-hero-slider__cta--bottom z-2 mt-auto self-center' : 'mt-2'
                    }`}
                  />
                );

                return (
                  <SwiperSlide
                    // The banners have no ids of their own; their order is their identity.
                    key={index}
                    className={`banner banner-${index + 1} ar-hero-slider__banner${scrim ? ' ar-hero-slider__banner--scrim' : ''}${
                      media ? ` ar-hero-slider__banner--media${image === 'both' ? ' ar-hero-slider__banner--media-under' : ''}` : ''
                    } relative flex h-[100svh] flex-col overflow-hidden px-2 py-16 md:h-[90vh] md:px-4`}
                    style={backgrounds}
                  >
                    {media && (
                      <picture className="ar-hero-poster__media">
                        {desktopUrl && desktopUrl !== mobileUrl && <source media="(min-width: 768px)" srcSet={desktopUrl} />}
                        <img
                          className={`ar-hero-poster__img${desktopUrl ? '' : ' ar-hero-poster__img--phone-only'}`}
                          src={mobileUrl || desktopUrl}
                          alt=""
                          decoding="async"
                          fetchPriority={position === 1 ? 'high' : undefined}
                        />
                      </picture>
                    )}
                    {!buttonText && href && (
                      <Link
                        to={href}
                        className="absolute inset-0 z-[5] h-full w-full"
                        aria-label={plainText(title || subtext) || undefined}
                      />
                    )}
                    <div className={`text-wrapper container relative z-2 mx-auto flex h-full flex-col ${alignX} ${alignY}`}>
                      <div className={`position flex flex-col gap-2 sm:gap-4 ${alignX}`}>
                        {title && (
                          <h2
                            data-swiper-parallax="-700"
                            className="blocktitle text-background text-[clamp(1.5rem,1.0408rem+1.9592vw,3rem)] font-medium leading-snug transition-all duration-700 ease-in-out"
                            style={{ color: colorVar(item.blocktitle_color) }}
                          >
                            {title}
                          </h2>
                        )}
                        {subtext && (
                          <p
                            data-swiper-parallax="-500"
                            className="subtext text-background text-[clamp(0.875rem,0.7602rem+0.4898vw,1.25rem)] font-light transition-all duration-700 ease-in-out"
                            style={{ color: colorVar(item.subtext_color) }}
                          >
                            {subtext}
                          </p>
                        )}
                        {!item.button_bottom && button}
                      </div>
                    </div>
                    {item.button_bottom && button}
                  </SwiperSlide>
                );
              })}
            </Swiper>
          </div>

          <div className="swiper-pagination ar-hero-slider__bullets" />

          {many && (
            <button
              type="button"
              className="hero-autoplay-toggle"
              hidden={!ready}
              aria-label={playing ? t('hero.pause_autoplay', 'Pause automatic slide show') : t('hero.resume_autoplay', 'Resume automatic slide show')}
              onClick={toggle}
            >
              {playing ? (
                <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" focusable="false">
                  <rect x="3" y="2" width="3.5" height="12" rx="1" />
                  <rect x="9.5" y="2" width="3.5" height="12" rx="1" />
                </svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" focusable="false">
                  <path d="M4 2.5v11a1 1 0 0 0 1.5.86l9-5.5a1 1 0 0 0 0-1.72l-9-5.5A1 1 0 0 0 4 2.5z" />
                </svg>
              )}
            </button>
          )}
        </div>
      </div>
    </section>
  );
});
