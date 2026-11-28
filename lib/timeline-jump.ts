/**
 * Pure Timeline Jump-Lock & Monotonic Thumb helpers (v6 Fix 3).
 *
 * Ensures that during a programmatic jump (`jumpToEra`), intermediate scroll
 * events never rewrite `activeEraIdx` backwards, and the linear vertical rail
 * progresses monotonically with scroll without spring overshoot.
 */

export interface TimelineJumpState {
  activeIdx: number;
  jumping: boolean;
  targetIdx: number | null;
}

export function beginTimelineJump(
  totalEras: number,
  targetIdx: number
): TimelineJumpState {
  const clamped = Math.max(0, Math.min(totalEras - 1, Math.round(targetIdx)));
  return {
    activeIdx: clamped,
    jumping: true,
    targetIdx: clamped,
  };
}

export function applyScrollEraReading(
  state: TimelineJumpState,
  scrollDerivedIdx: number
): TimelineJumpState {
  // Suppress scroll-derived era rewrites while a programmatic smooth jump is in flight
  if (state.jumping) {
    return state;
  }
  return {
    ...state,
    activeIdx: scrollDerivedIdx,
  };
}

export function endTimelineJump(state: TimelineJumpState): TimelineJumpState {
  return {
    activeIdx: state.targetIdx ?? state.activeIdx,
    jumping: false,
    targetIdx: null,
  };
}

/**
 * Computes strictly monotonic linear scaleY (`[0.08, 1]`) for the vertical rail
 * directly from normalized scroll progress (`0..1`), with zero spring overshoot.
 */
export function computeLinearRailScale(scrollProgress: number): number {
  const clamped = Math.min(1, Math.max(0, scrollProgress));
  return Number((0.08 + clamped * 0.92).toFixed(4));
}
