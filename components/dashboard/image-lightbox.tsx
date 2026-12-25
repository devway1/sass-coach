'use client';

/**
 * Shared image lightbox (Ahmed's edit 3, 25 Dec 2026): clicking any wired
 * uploaded image opens it centered over a dark backdrop with zoom in/out,
 * rotate right/left (90°), reset, drag-to-pan while zoomed, wheel zoom,
 * double-click toggle, and pinch zoom on touch. Close via X, backdrop
 * click, or Esc. Transform resets on every open.
 *
 * Usage — one line per surface, existing in-place styling unchanged:
 *   <LightboxImage src={url} alt="إثبات الدفع" className="w-24 h-24 object-cover rounded-xl" />
 * Or controlled, when the caller manages open state / extra controls:
 *   <ImageLightbox src={url} alt={name} title={name} open={open} onClose={...} extra={...} />
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Maximize, RotateCcw, RotateCw, X, ZoomIn, ZoomOut } from 'lucide-react';
import { cn } from '@/lib/utils';

const MIN_SCALE = 0.5;
const MAX_SCALE = 4;
const clampScale = (s: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, s));

export function ImageLightbox({
  src,
  alt,
  title,
  open,
  onClose,
  extra,
}: {
  src: string | null | undefined;
  alt: string;
  title?: React.ReactNode;
  open: boolean;
  onClose: () => void;
  /** Extra controls rendered above the toolbar (e.g. start/end toggle). */
  extra?: React.ReactNode;
}) {
  const [scale, setScale] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [tx, setTx] = useState(0);
  const [ty, setTy] = useState(0);
  const [dragging, setDragging] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinchDist = useRef<number | null>(null);
  const downPos = useRef<{ x: number; y: number; onBackdrop: boolean } | null>(null);

  const reset = useCallback(() => {
    setScale(1);
    setRotation(0);
    setTx(0);
    setTy(0);
  }, []);

  // Fresh transform on every open / image switch.
  useEffect(() => {
    if (open) reset();
  }, [open, src, reset]);

  // Esc to close + lock body scroll while open.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  // Wheel zoom — needs a non-passive listener to preventDefault.
  useEffect(() => {
    const el = stageRef.current;
    if (!open || !el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setScale((s) => clampScale(s * (e.deltaY < 0 ? 1.15 : 1 / 1.15)));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [open ]);

  if (!open || !src || typeof document === 'undefined') return null;

  const zoomBy = (factor: number) => setScale((s) => clampScale(s * factor));
  const rotatedSideways = ((rotation % 180) + 180) % 180 === 90;

  const onPointerDown = (e: React.PointerEvent) => {
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    downPos.current = { x: e.clientX, y: e.clientY, onBackdrop: e.target === stageRef.current };
    if (pointers.current.size === 2) {
      const [a, b] = Array.from(pointers.current.values());
      pinchDist.current = Math.hypot(a.x - b.x, a.y - b.y);
    }
    setDragging(true);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2 && pinchDist.current) {
      const [a, b] = Array.from(pointers.current.values());
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (dist > 0) {
        setScale((s) => clampScale(s * (dist / pinchDist.current!)));
        pinchDist.current = dist;
      }
    } else if (pointers.current.size === 1 && scale > 1) {
      setTx((v) => v + dx);
      setTy((v) => v + dy);
    }
  };

  const endPointer = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinchDist.current = null;
    if (pointers.current.size === 0) {
      setDragging(false);
      // Backdrop click (not a drag) closes.
      const d = downPos.current;
      if (d?.onBackdrop && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) onClose();
      downPos.current = null;
    }
  };

  const btnCls =
    'inline-flex items-center justify-center h-11 w-11 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors disabled:opacity-40 disabled:pointer-events-none';

  return createPortal(
    <div
      className="fixed inset-0 z-[100] bg-black/90 flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label={alt}
    >
      {/* Top bar: title + close */}
      <div className="flex items-center justify-between gap-3 px-4 py-3 shrink-0">
        <p className="text-white font-bold text-sm sm:text-base truncate">{title ?? alt}</p>
        <button type="button" className={btnCls} onClick={onClose} aria-label="إغلاق" title="إغلاق">
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Stage */}
      <div
        ref={stageRef}
        className={cn(
          'flex-1 min-h-0 flex items-center justify-center overflow-hidden touch-none select-none px-3',
          scale > 1 ? (dragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-zoom-in'
        )}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endPointer}
        onPointerCancel={endPointer}
        onDoubleClick={() => {
          if (scale > 1) reset();
          else setScale(2.5);
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          draggable={false}
          className="object-contain rounded-lg shadow-2xl"
          style={{
            maxWidth: rotatedSideways ? 'calc(100dvh - 170px)' : '94vw',
            maxHeight: rotatedSideways ? '94vw' : 'calc(100dvh - 170px)',
            transform: `translate(${tx}px, ${ty}px) rotate(${rotation}deg) scale(${scale})`,
            transition: dragging ? 'none' : 'transform 0.2s ease',
          }}
        />
      </div>

      {/* Extra caller controls (e.g. library start/end toggle) */}
      {extra && <div className="shrink-0 flex justify-center gap-2 px-4 pb-2">{extra}</div>}

      {/* Toolbar */}
      <div className="shrink-0 flex items-center justify-center gap-2 px-4 pb-5 pt-1" dir="ltr">
        <button
          type="button"
          className={btnCls}
          onClick={() => zoomBy(1 / 1.3)}
          disabled={scale <= MIN_SCALE}
          aria-label="تصغير"
          title="تصغير"
        >
          <ZoomOut className="w-5 h-5" />
        </button>
        <span className="text-white text-sm font-bold w-14 text-center tabular-nums">
          {Math.round(scale * 100)}%
        </span>
        <button
          type="button"
          className={btnCls}
          onClick={() => zoomBy(1.3)}
          disabled={scale >= MAX_SCALE}
          aria-label="تكبير"
          title="تكبير"
        >
          <ZoomIn className="w-5 h-5" />
        </button>
        <span className="w-px h-6 bg-white/20 mx-1" />
        <button
          type="button"
          className={btnCls}
          onClick={() => setRotation((r) => r - 90)}
          aria-label="تدوير لليسار"
          title="تدوير لليسار"
        >
          <RotateCcw className="w-5 h-5" />
        </button>
        <button
          type="button"
          className={btnCls}
          onClick={() => setRotation((r) => r + 90)}
          aria-label="تدوير لليمين"
          title="تدوير لليمين"
        >
          <RotateCw className="w-5 h-5" />
        </button>
        <span className="w-px h-6 bg-white/20 mx-1" />
        <button
          type="button"
          className={btnCls}
          onClick={reset}
          aria-label="إعادة تعيين العرض"
          title="إعادة تعيين العرض"
        >
          <Maximize className="w-5 h-5" />
        </button>
      </div>
    </div>,
    document.body
  );
}

/**
 * Drop-in replacement for an uploaded-image <img>: same in-place styling,
 * click opens the shared lightbox. Click does not bubble to parent cards.
 */
export function LightboxImage({
  src,
  alt,
  className,
  title,
  loading,
}: {
  src: string;
  alt: string;
  className?: string;
  /** Lightbox heading; defaults to alt. */
  title?: React.ReactNode;
  loading?: 'lazy' | 'eager';
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading={loading}
        className={cn(className, 'cursor-zoom-in')}
        title="اضغط لعرض الصورة بحجم الشاشة"
        onClick={(e) => {
          e.stopPropagation();
          e.preventDefault();
          setOpen(true);
        }}
      />
      <ImageLightbox src={src} alt={alt} title={title} open={open} onClose={() => setOpen(false)} />
    </>
  );
}
