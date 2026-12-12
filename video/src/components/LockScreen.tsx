import { Img, interpolate, staticFile } from 'remotion';
import { mix, pop } from '../anim';
import { NOTIFICATION_BODY, SENDER } from '../copy';
import { T } from '../timeline';
import { HomeIndicator, SCREEN, StatusBar } from './Phone';
import { WhatsAppGlyph } from './Icons';
import { TouchDot, type Tap } from './TouchDot';

const CARD_TOP = 318;
const CARD_HEIGHT = 92;

export const NOTIFICATION_TAP: Tap = {
  at: T.notificationTap,
  x: SCREEN.width / 2 + 30,
  y: CARD_TOP + CARD_HEIGHT / 2,
};

export const LockScreen = ({ frame }: { frame: number }) => {
  const enter = pop(frame, T.notificationIn, 14);
  const pressed = interpolate(frame, [T.notificationTap - 3, T.notificationTap, T.notificationTap + 5], [1, 0.96, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(120% 70% at 20% 10%, #b48be8 0%, transparent 60%), radial-gradient(120% 80% at 90% 90%, #f0a7c4 0%, transparent 55%), linear-gradient(170deg, #5b2d91 0%, #8a4fc9 45%, #d79acb 100%)',
        }}
      />
      <StatusBar dark />
      <div style={{ position: 'absolute', top: 92, width: '100%', textAlign: 'center', color: '#fff' }}>
        <div style={{ fontSize: 20, fontWeight: 500, opacity: 0.9 }}>יום שני, 15 בדצמבר</div>
        <div style={{ fontSize: 96, fontWeight: 600, lineHeight: 1, marginTop: 2, letterSpacing: -2, direction: 'ltr' }}>
          20:15
        </div>
      </div>

      <div
        style={{
          position: 'absolute',
          top: CARD_TOP,
          left: 12,
          right: 12,
          height: CARD_HEIGHT,
          borderRadius: 22,
          background: 'rgba(250, 246, 255, 0.78)',
          boxShadow: '0 10px 30px rgba(30, 10, 60, 0.25)',
          padding: '13px 14px',
          display: 'flex',
          gap: 11,
          alignItems: 'flex-start',
          opacity: enter,
          transform: `translateY(${mix(70, 0, enter)}px) scale(${mix(0.92, 1, enter) * pressed})`,
        }}
      >
        <div style={{ position: 'relative', width: 40, height: 40, flexShrink: 0 }}>
          <Img src={staticFile('kululu-logo-mark.svg')} style={{ width: 40, height: 40, borderRadius: '50%' }} />
          <div
            style={{
              position: 'absolute',
              bottom: -4,
              left: -4,
              width: 22,
              height: 22,
              borderRadius: 6,
              // WhatsApp's own brand green.
              background: '#25d366',
              border: '1.5px solid #f6f2fb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <WhatsAppGlyph size={12} />
          </div>
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <span style={{ fontWeight: 700, fontSize: 16, color: '#111' }}>{SENDER}</span>
            <span style={{ fontSize: 13, color: '#55505c' }}>עכשיו</span>
          </div>
          <div
            style={{
              fontSize: 15,
              lineHeight: 1.35,
              color: '#1c1a20',
              marginTop: 2,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {NOTIFICATION_BODY}
          </div>
        </div>
      </div>

      <div
        style={{
          position: 'absolute',
          bottom: 52,
          left: 0,
          right: 0,
          display: 'flex',
          justifyContent: 'space-between',
          padding: '0 46px',
        }}
      >
        {[0, 1].map((i) => (
          <div
            key={i}
            style={{
              width: 50,
              height: 50,
              borderRadius: '50%',
              background: 'rgba(255,255,255,0.18)',
            }}
          />
        ))}
      </div>
      <HomeIndicator dark />
      <TouchDot frame={frame} tap={NOTIFICATION_TAP} />
    </div>
  );
};
