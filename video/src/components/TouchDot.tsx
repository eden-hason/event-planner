import { interpolate } from 'remotion';

export type Tap = { at: number; x: number; y: number; fast?: boolean };

/**
 * A soft touch dot: it fades in over the target, presses at `at`, sends out a
 * ring and fades away. Coordinates are in the phone screen's pixels.
 */
export const TouchDot = ({ frame, tap }: { frame: number; tap: Tap }) => {
  const LEAD = tap.fast ? 6 : 12;
  const TAIL = tap.fast ? 6 : 12;
  const t = frame - tap.at;
  if (t < -LEAD || t > TAIL) return null;

  const opacity = interpolate(t, [-LEAD, -LEAD + LEAD / 2, TAIL - TAIL / 2, TAIL], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const press = interpolate(t, [-4, 0, 5], [1, 0.78, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const ring = interpolate(t, [0, TAIL], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div style={{ position: 'absolute', left: tap.x, top: tap.y, zIndex: 50, pointerEvents: 'none' }}>
      {t >= 0 && (
        <div
          style={{
            position: 'absolute',
            width: 44,
            height: 44,
            left: -22,
            top: -22,
            borderRadius: '50%',
            border: '2px solid rgba(255,255,255,0.9)',
            transform: `scale(${1 + ring * 0.9})`,
            opacity: (1 - ring) * 0.9,
          }}
        />
      )}
      <div
        style={{
          position: 'absolute',
          width: 40,
          height: 40,
          left: -20,
          top: -20,
          borderRadius: '50%',
          background: 'rgba(120, 80, 170, 0.35)',
          border: '2px solid rgba(255,255,255,0.85)',
          boxShadow: '0 4px 14px rgba(49,26,80,0.35)',
          transform: `scale(${press})`,
          opacity,
        }}
      />
    </div>
  );
};

/** Whether a button tapped at `at` should look pressed now. */
export function isPressed(frame: number, at: number | undefined): boolean {
  return at !== undefined && frame >= at - 1 && frame <= at + 5;
}
