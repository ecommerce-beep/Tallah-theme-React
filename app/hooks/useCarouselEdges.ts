import { useEffect, useState } from 'react';
import type { RefObject } from 'react';
import { measureEdges, sameEdges, UNMEASURED } from '../lib/carouselScroll';
import type { CarouselEdges } from '../lib/carouselScroll';

export function useCarouselEdges(ref: RefObject<HTMLElement | null>, key: unknown): CarouselEdges {
  const [edges, setEdges] = useState<CarouselEdges>(UNMEASURED);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const next = measureEdges(el);
      setEdges((prev) => (sameEdges(prev, next) ? prev : next));
    };
    update();
    el.addEventListener('scroll', update, { passive: true });
    if (typeof ResizeObserver === 'undefined') return () => el.removeEventListener('scroll', update);
    const observer = new ResizeObserver(update);
    observer.observe(el);
    Array.from(el.children).forEach((child) => observer.observe(child));
    return () => {
      el.removeEventListener('scroll', update);
      observer.disconnect();
    };
  }, [ref, key]);

  return edges;
}
