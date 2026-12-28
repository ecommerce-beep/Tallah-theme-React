import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import type { ProductOption } from '@salla.sa/twilight-theme-engine/types';

const SELECT_SELECTOR = '[data-option-type="single-option"] select';

const CONTENT_SELECTOR = '.s-product-options-option-content';

interface Choice {
  value: string;
  text: string;
  disabled: boolean;
}

function readChoices(select: HTMLSelectElement): Choice[] {
  return Array.from(select.options)
    .filter((option) => option.value.trim() !== '')
    .map((option) => ({ value: option.value, text: option.text.trim(), disabled: option.disabled }));
}

function apiOrder(select: HTMLSelectElement, options: ProductOption[] | undefined): string[] {
  const optionId = /^options\[(\d+)\]/.exec(select.name)?.[1];
  if (!optionId || !options) return [];
  const option = options.find((candidate) => String(candidate.id) === optionId);
  return (option?.details ?? option?.values ?? []).map((value) => String((value as { id: number }).id));
}

export function orderChoices(choices: Choice[], order: string[]): Choice[] {
  if (order.length === 0) return choices;
  const rank = new Map(order.map((value, index) => [value, index]));
  return choices
    .map((choice, index) => ({ choice, index }))
    .sort(
      (a, b) =>
        (rank.get(a.choice.value) ?? Number.POSITIVE_INFINITY) - (rank.get(b.choice.value) ?? Number.POSITIVE_INFINITY) ||
        a.index - b.index
    )
    .map(({ choice }) => choice);
}

const sameChoices = (a: Choice[], b: Choice[]) =>
  a.length === b.length && a.every((choice, i) => choice.value === b[i].value && choice.text === b[i].text && choice.disabled === b[i].disabled);

function SingleOptionRow({
  select,
  container,
  options,
}: {
  select: HTMLSelectElement;
  container: Element;
  options: ProductOption[] | undefined;
}) {
  const [value, setValue] = useState(select.value);
  const [choices, setChoices] = useState(() => readChoices(select));
  const order = useMemo(() => apiOrder(select, options), [select, options]);

  useEffect(() => {
    const sync = () => {
      setValue(select.value);
      setChoices((previous) => {
        const next = readChoices(select);
        return sameChoices(previous, next) ? previous : next;
      });
    };
    const observer = new MutationObserver(sync);
    observer.observe(select, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['disabled', 'label'],
    });
    select.dataset.tallahButtons = 'true';
    select.tabIndex = -1;
    select.setAttribute('aria-hidden', 'true');
    select.addEventListener('change', sync);
    sync();
    return () => {
      observer.disconnect();
      select.removeEventListener('change', sync);
      delete select.dataset.tallahButtons;
      select.removeAttribute('aria-hidden');
      select.removeAttribute('tabindex');
    };
  }, [select]);

  const pick = useCallback(
    (next: string) => {
      select.value = next;
      select.dispatchEvent(new Event('input', { bubbles: true }));
      select.dispatchEvent(new Event('change', { bubbles: true }));
      setValue(select.value);
    },
    [select]
  );

  const shown = orderChoices(choices, order);

  return createPortal(
    <div className="tallah-size-options" role="radiogroup" aria-label={select.getAttribute('aria-label') ?? undefined}>
      {shown.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          disabled={option.disabled}
          className={`tallah-size-option${value === option.value ? ' is-active' : ''}`}
          onClick={() => pick(option.value)}
        >
          {option.text}
        </button>
      ))}
    </div>,
    container
  );
}

export function SingleOptionButtons({ rootId, options }: { rootId: string; options?: ProductOption[] }) {
  const [selects, setSelects] = useState<HTMLSelectElement[]>([]);

  useEffect(() => {
    const host = document.getElementById(rootId);
    if (!host) return;
    let frame = 0;
    const scan = () => {
      const found = Array.from(host.querySelectorAll<HTMLSelectElement>(SELECT_SELECTOR));
      setSelects((prev) => (prev.length === found.length && prev.every((s, i) => s === found[i]) ? prev : found));
    };
    const observer = new MutationObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(scan);
    });
    observer.observe(host, { childList: true, subtree: true });
    scan();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [rootId]);

  return (
    <>
      {selects.map((select) => {
        const container = select.closest(CONTENT_SELECTOR);
        return container ? (
          <SingleOptionRow key={select.name || select.id} select={select} container={container} options={options} />
        ) : null;
      })}
    </>
  );
}
