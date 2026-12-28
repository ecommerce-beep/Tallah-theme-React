import { useRef, useState } from 'react';
import type {
  DragEvent as ReactDragEvent,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
  RefObject,
} from 'react';

const DRAG_THRESHOLD = 3;

export function useDragScroll(ref: RefObject<HTMLDivElement | null>) {
  const state = useRef({
    active: false,
    startX: 0,
    startScroll: 0,
    moved: false,
    pointerId: -1,
  });
  const [dragging, setDragging] = useState(false);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || event.pointerType === 'touch' || event.button !== 0) return;
    state.current = {
      active: true,
      startX: event.clientX,
      startScroll: el.scrollLeft,
      moved: false,
      pointerId: event.pointerId,
    };
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || !state.current.active) return;
    const delta = event.clientX - state.current.startX;

    if (!state.current.moved) {
      if (Math.abs(delta) <= DRAG_THRESHOLD) return;
      state.current.moved = true;
      el.setPointerCapture?.(state.current.pointerId);
      setDragging(true);
    }

    el.scrollLeft = state.current.startScroll - delta;
  };

  const endDrag = () => {
    const el = ref.current;
    if (!state.current.active) return;
    state.current.active = false;
    try {
      el?.releasePointerCapture?.(state.current.pointerId);
    } catch {
      /* pointer was never captured (plain click) */
    }
    setDragging(false);
  };

  const onClickCapture = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (!state.current.moved) return;
    state.current.moved = false;
    event.preventDefault();
    event.stopPropagation();
  };

  const onDragStart = (event: ReactDragEvent<HTMLDivElement>) => event.preventDefault();

  return {
    dragging,
    onPointerDown,
    onPointerMove,
    onPointerUp: endDrag,
    onPointerCancel: endDrag,
    onClickCapture,
    onDragStart,
  };
}
