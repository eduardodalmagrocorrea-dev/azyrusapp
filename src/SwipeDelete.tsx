import { useEffect, useRef, useState, type PointerEvent, type ReactElement } from 'react';
import { Trash2 } from 'lucide-react';

const actionWidth = 88;
const settleDuration = 180;

type Gesture = {
  id: number;
  x: number;
  y: number;
  origin: number;
  horizontal: boolean;
  action: HTMLButtonElement | null;
};

export default function SwipeDelete({ children, onDelete, className = '' }: {
  children: ReactElement;
  onDelete: () => void;
  className?: string;
}) {
  const row = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture>();
  const ignoreClick = useRef(false);
  const releaseClip = useRef<number>();
  const [open, setOpen] = useState(false);

  const settle = (nextOpen: boolean) => {
    const element = row.current;
    if (!element) return;
    window.clearTimeout(releaseClip.current);
    delete element.dataset.swipeDragging;
    element.style.setProperty('--swipe-offset', nextOpen ? `${actionWidth}px` : '0px');
    if (nextOpen) {
      element.dataset.swipeActive = '';
    } else {
      releaseClip.current = window.setTimeout(() => {
        delete element.dataset.swipeActive;
      }, settleDuration);
    }
    setOpen(nextOpen);
  };

  useEffect(() => () => window.clearTimeout(releaseClip.current), []);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: globalThis.PointerEvent) => {
      if (event.target instanceof Node && !row.current?.contains(event.target)) settle(false);
    };
    document.addEventListener('pointerdown', closeOutside, true);
    return () => document.removeEventListener('pointerdown', closeOutside, true);
  }, [open]);

  const start = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary) return;
    ignoreClick.current = false;
    if (event.pointerType !== 'touch') return;
    gesture.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      origin: open ? actionWidth : 0,
      horizontal: false,
      action: open && event.target instanceof Element
        ? event.target.closest<HTMLButtonElement>('.swipe-delete-action')
        : null,
    };
  };

  const move = (event: PointerEvent<HTMLDivElement>) => {
    const current = gesture.current;
    if (!current || current.id !== event.pointerId) return;
    const dx = event.clientX - current.x;
    const dy = event.clientY - current.y;
    if (!current.horizontal) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return;
      if (Math.abs(dx) <= Math.abs(dy) * 1.25 || (!current.origin && dx > 0)) {
        gesture.current = undefined;
        return;
      }
      // Touch already has implicit capture. Transferring it from a child can
      // emit lostpointercapture during the drag.
      current.horizontal = true;
      ignoreClick.current = true;
      window.clearTimeout(releaseClip.current);
      event.currentTarget.dataset.swipeActive = '';
      event.currentTarget.dataset.swipeDragging = '';
    }

    const offset = Math.max(0, Math.min(actionWidth, current.origin - dx));
    event.currentTarget.style.setProperty('--swipe-offset', `${offset}px`);
  };

  const finish = (event: PointerEvent, cancelled = false) => {
    const current = gesture.current;
    if (!current || current.id !== event.pointerId) return;
    gesture.current = undefined;
    if (!current.horizontal) {
      if (!cancelled && current.action && Math.hypot(event.clientX - current.x, event.clientY - current.y) < 8 &&
          current.action.contains(document.elementFromPoint(event.clientX, event.clientY))) {
        ignoreClick.current = true;
        settle(false);
        onDelete();
      }
      return;
    }

    const distance = current.x - event.clientX;
    const wasOpen = current.origin > 0;
    settle(cancelled ? wasOpen : wasOpen ? distance > -28 : distance >= 36);
  };

  return (
    <div
      ref={row}
      className={`swipe-delete ${className}`}
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={event => finish(event)}
      onPointerCancel={event => finish(event, true)}
      onKeyDown={event => { if (event.key === 'Escape' && open) settle(false); }}
      onClickCapture={event => {
        if (!ignoreClick.current || event.detail === 0) return;
        ignoreClick.current = false;
        event.stopPropagation();
        event.preventDefault();
      }}
    >
      {children}
      <button
        type="button"
        className="swipe-delete-action grid content-center justify-items-center gap-1 bg-danger text-on text-xs font-medium"
        data-open={open}
        style={{ width: actionWidth }}
        onFocus={event => { if (event.currentTarget.matches(':focus-visible')) settle(true); }}
        onClick={() => {
          if (!open || gesture.current?.horizontal) return;
          settle(false);
          onDelete();
        }}
      >
        <Trash2 size={18} aria-hidden="true" />
        Excluir
      </button>
    </div>
  );
}
