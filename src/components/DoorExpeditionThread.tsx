/**
 * Pure zero-motion warm light gap seam for DoorPage.tsx (v6 Fix 4).
 *
 * Replaces v5's permanent vertical red center line: now renders a subtle 12px
 * warm paper-coloured vertical light gap that widens gently as the doors begin
 * to part and fades out cleanly as progress approaches 1.
 * Zero `motion/react` imports so Door first-paint JS stays < 200 KB gzip.
 */
export function DoorExpeditionThread({
  progress = 0,
  className = '',
}: {
  progress?: number;
  className?: string;
}) {
  const clamped = Math.min(1, Math.max(0, progress));
  const opacity = Math.max(0, Math.min(0.95, 0.78 - clamped * 1.15));
  const widthPx = Math.round(12 + clamped * 28);

  return (
    <div
      aria-hidden="true"
      data-testid="door-light-seam"
      className={className}
      style={{
        width: `${widthPx}px`,
        opacity,
        background:
          'linear-gradient(90deg, rgba(247,246,242,0) 0%, rgba(247,246,242,0.88) 45%, rgba(255,252,244,0.98) 50%, rgba(247,246,242,0.88) 55%, rgba(247,246,242,0) 100%)',
        boxShadow: '0 0 24px rgba(247, 240, 224, 0.55)',
      }}
    />
  );
}
