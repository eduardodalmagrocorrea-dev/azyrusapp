import { useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { Trash2 } from 'lucide-react';

const actionWidth = 88;

export default function SwipeDelete({ children, onDelete }: {
  children: ReactNode;
  onDelete: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [drag, setDrag] = useState<number | null>(null);
  const gesture = useRef<{ id: number; x: number; y: number; horizontal: boolean }>();
  const ignoreClick = useRef(false);
  const offset = drag ?? (open ? actionWidth : 0);

  const start = (event: PointerEvent) => {
    ignoreClick.current = false;
    if (event.pointerType !== 'touch' || !event.isPrimary) return;
    gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY, horizontal: false };
  };

  const move = (event: PointerEvent<HTMLDivElement>) => {
    const current = gesture.current;
    if (!current || current.id !== event.pointerId) return;
    const dx = event.clientX - current.x;
    const dy = event.clientY - current.y;
    if (!current.horizontal) {
      if (Math.abs(dy) >= 10 && Math.abs(dy) >= Math.abs(dx)) {
        gesture.current = undefined;
        return;
      }
      if (Math.abs(dx) < 12 || Math.abs(dx) <= Math.abs(dy) * 1.25) return;
      if (!open && dx > 0) return;
      current.horizontal = true;
      ignoreClick.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    setDrag(Math.max(0, Math.min(actionWidth, (open ? actionWidth : 0) - dx)));
  };

  const finish = (event: PointerEvent, cancelled = false) => {
    const current = gesture.current;
    if (!current || current.id !== event.pointerId) return;
    gesture.current = undefined;
    setDrag(null);
    if (!cancelled && current.horizontal) {
      const distance = current.x - event.clientX;
      setOpen(open ? distance > -28 : distance >= 36);
    }
  };

  return (
    <div className="relative min-w-0 overflow-hidden rounded-[var(--surface-radius)]" onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }} onKeyDown={event => { if (event.key === 'Escape') setOpen(false); }}>
      <div
        className={drag === null ? 'motion-safe:transition-transform' : undefined}
        style={{ touchAction: 'pan-y pinch-zoom', transform: `translateX(-${offset}px)` }}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={event => finish(event)}
        onPointerCancel={event => finish(event, true)}
        onLostPointerCapture={event => finish(event, true)}
        onClickCapture={event => {
          if ((ignoreClick.current && event.detail > 0) || open) {
            event.stopPropagation();
            event.preventDefault();
            if (!ignoreClick.current) setOpen(false);
            ignoreClick.current = false;
          }
        }}
      >
        {children}
      </div>
      <button
        type="button"
        className={`absolute inset-y-0 right-0 grid content-center justify-items-center gap-1 bg-danger text-on text-xs font-medium ${drag === null ? 'motion-safe:transition-transform' : ''}`}
        style={{ width: actionWidth, transform: `translateX(${actionWidth - offset}px)` }}
        onFocus={() => setOpen(true)}
        onClick={() => { setOpen(false); onDelete(); }}
      >
        <Trash2 size={18} aria-hidden="true" />
        Excluir
      </button>
    </div>
  );
}
