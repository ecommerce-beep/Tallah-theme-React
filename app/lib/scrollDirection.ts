export function forwardSign(el: HTMLElement): 1 | -1 {
  return getComputedStyle(el).direction === 'rtl' ? -1 : 1;
}
