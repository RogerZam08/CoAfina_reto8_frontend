import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { cn } from '../../../lib/utils';
import { latchPaint } from '../../../lib/timeline-boom';

interface ScrollPaintedTextProps {
  children: React.ReactNode;
  className?: string;
  as?: 'p' | 'div';
  /** T-017: once painted, scrolling back up never un-paints (paint only moves forward). */
  once?: boolean;
}

/**
 * Signature Gesture 3 (197 Historias Ilustradas):
 * Text fills top-to-bottom with solid ink as the visitor scrolls.
 * Under prefers-reduced-motion, renders immediately at 100% solid ink.
 */
export function ScrollPaintedText({
  children,
  className,
  as: Tag = 'p',
  once = false,
}: ScrollPaintedTextProps) {
  const ref = useRef<HTMLParagraphElement & HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [paint, setPaint] = useState<number>(reduced ? 100 : 18);

  useEffect(() => {
    if (reduced) {
      setPaint(100);
      return;
    }

    let rafId = 0;
    const update = () => {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const start = vh * 0.92;
      const end = vh * 0.28;
      const raw = (start - rect.top) / Math.max(start - end, 120);
      const pct = Math.min(100, Math.max(18, Math.round(raw * 100)));
      setPaint((prev) => (once ? latchPaint(prev, pct) : pct));
    };

    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        update();
      });
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [reduced, once]);

  const style = reduced ? undefined : ({ '--paint': `${paint}%` } as React.CSSProperties);

  return (
    <Tag
      ref={ref}
      className={cn('scroll-paint-text', className)}
      style={style}
    >
      {children}
    </Tag>
  );
}

interface PassingBarTitleProps {
  children: React.ReactNode;
  className?: string;
  id?: string;
  as?: 'h1' | 'h2' | 'h3';
}

/**
 * 197-inspired passing-bar editorial title reveal.
 */
export function PassingBarTitle({
  children,
  className,
  id,
  as: Tag = 'h2',
}: PassingBarTitleProps) {
  const reduced = useReducedMotion();
  return (
    <Tag id={id} className={cn('passing-bar-wrap', className)}>
      <span>{children}</span>
      {!reduced && <span aria-hidden="true" className="passing-bar-sweep" />}
    </Tag>
  );
}
