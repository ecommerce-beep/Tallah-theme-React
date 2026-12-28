export interface CarouselEdges {
  scrollable: boolean;
  atStart: boolean;
  atEnd: boolean;
}

export const UNMEASURED: CarouselEdges = { scrollable: true, atStart: false, atEnd: false };

export function measureEdges(el: HTMLElement): CarouselEdges {
  if (!el.scrollWidth && !el.clientWidth) return UNMEASURED;
  const max = el.scrollWidth - el.clientWidth;
  const pos = Math.abs(el.scrollLeft);
  return { scrollable: max > 1, atStart: pos <= 1, atEnd: pos >= max - 1 };
}

export function slideStep(el: HTMLElement, fallbackWidth = el.clientWidth * 0.8): number {
  const first = el.firstElementChild as HTMLElement | null;
  const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
  return (first?.offsetWidth || fallbackWidth) + gap;
}

export const sameEdges = (a: CarouselEdges, b: CarouselEdges) =>
  a.scrollable === b.scrollable && a.atStart === b.atStart && a.atEnd === b.atEnd;
