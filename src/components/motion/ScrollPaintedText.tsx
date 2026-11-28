import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { cn } from '../../../lib/utils';

interface ScrollPaintedTextProps {
  children: React.ReactNode;
  className?: string;
  as?: 'p' | 'div';
  dark?: boolean;
}

/**
 * Signature Gesture 3 (197 Historias Ilustradas):
 * Text begins in mist grey and fills top-to-bottom with solid ink as the
 * visitor scrolls (--paint: 0% -> 100%, background-clip: text, 0.8em soft edge).
 * Under prefers-reduced-motion, renders immediately at 100% solid ink.
 */
export function ScrollPaintedText({
  children,
  className,
  as: Tag = 'p',
  dark = false,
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
      setPaint(pct);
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
  }, [reduced]);

  const style: React.CSSProperties | undefined = reduced
    ? undefined
    : dark
      ? ({
          '--paint': `${paint}%`,
          backgroundImage: `linear-gradient(180deg, #f4f3ee 0%, #f4f3ee calc(var(--paint, 100%) - 0.8em), rgba(244, 243, 238, 0.36) calc(var(--paint, 100%) + 0.8em), rgba(244, 243, 238, 0.36) 100%)`,
        } as React.CSSProperties)
      : ({ '--paint': `${paint}%` } as React.CSSProperties);

  return (
    <Tag
      ref={ref}
      className={cn(
        reduced
          ? dark
            ? 'text-[#f4f3ee]'
            : 'text-[var(--color-ink)]'
          : 'scroll-paint-text',
        className
      )}
      style={style}
    >
      {children}
    </Tag>
  );
}

interface PassingBarTitleProps {
  children: React.ReactNode;
  className?: string;
  as?: 'h1' | 'h2' | 'h3';
}

/**
 * 197-inspired passing-bar editorial title reveal.
 */
export function PassingBarTitle({
  children,
  className,
  as: Tag = 'h2',
}: PassingBarTitleProps) {
  const reduced = useReducedMotion();
  return (
    <Tag className={cn('passing-bar-wrap', className)}>
      <span>{children}</span>
      {!reduced && <span aria-hidden="true" className="passing-bar-sweep" />}
    </Tag>
  );
}
