import type { ReactNode } from 'react';
import { BRAND, ease, mix, pop, WA } from '../anim';
import { T } from '../timeline';
import { DoubleTick } from './Icons';

type Step = { label: string; detail: string; time: string; color: string; icon: (color: string) => ReactNode };

const Outline = ({ color, children }: { color: string; children: ReactNode }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
);

const Send = (color: string) => (
  <Outline color={color}>
    <path d="M21 3 10.5 13.5M21 3l-6.5 18-4-7.5L3 9.5 21 3Z" />
  </Outline>
);

const Check = (color: string) => (
  <Outline color={color}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </Outline>
);

const Bus = (color: string) => (
  <Outline color={color}>
    <rect x="4" y="3" width="16" height="15" rx="3" />
    <path d="M4 11h16M8 18v3M16 18v3M8 14.5h.01M16 14.5h.01" />
  </Outline>
);

const Ticks = (color: string) => (
  <span style={{ display: 'flex', transform: 'scale(1.25)' }}>
    <DoubleTick color={color} />
  </span>
);

const STEPS: Step[] = [
  {
    label: 'ההזמנה נשלחה',
    detail: 'יצאה לוואטסאפ של יעל',
    time: '20:14',
    color: BRAND.lavender500,
    icon: Send,
  },
  {
    label: 'נמסרה',
    detail: 'הגיעה לטלפון',
    time: '20:14',
    color: '#8696a0',
    icon: Ticks,
  },
  {
    label: 'נקראה',
    detail: 'ההזמנה נפתחה',
    time: '20:15',
    color: WA.tick,
    icon: Ticks,
  },
  {
    label: 'אישרו הגעה',
    detail: '2 אורחים · ענו בצ׳אט',
    time: '20:15',
    color: BRAND.green500,
    icon: Check,
  },
  {
    label: 'ביקשו הסעה',
    detail: 'מכיכר רבין, ת״א',
    time: '20:15',
    color: BRAND.amber400,
    icon: Bus,
  },
];

const ROW = 70;
const DOT = 40;

function stepAt(i: number): number {
  return T.timelineStep + i * T.timelineGap;
}

/** The confirmed guest's message history, opening under their row. */
export const DeliveryTimeline = ({ frame, open }: { frame: number; open: number }) => {
  // How far the line has filled, in steps.
  let filled = 0;
  for (let i = 1; i < STEPS.length; i++) filled += ease(frame, stepAt(i) - 8, 10);

  return (
    <div style={{ maxHeight: mix(0, 560, open), overflow: 'hidden', opacity: Math.min(1, open * 1.6) }}>
      <div
        style={{
          margin: '12px 0 6px',
          borderRadius: 20,
          background: `linear-gradient(180deg, ${BRAND.lavender50} 0%, #fff 100%)`,
          border: `1px solid ${BRAND.lavender200}`,
          padding: '20px 22px 14px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 14 }}>
          <div style={{ fontSize: 22, fontWeight: 700, color: BRAND.lavender950 }}>מעקב ההזמנה</div>
          <div style={{ fontSize: 16, color: BRAND.plum500 }}>כל שלב, בזמן אמת</div>
        </div>

        <div style={{ position: 'relative' }}>
          <div
            style={{
              position: 'absolute',
              insetInlineStart: DOT / 2 - 2,
              top: DOT / 2,
              width: 4,
              height: ROW * (STEPS.length - 1),
              borderRadius: 2,
              background: BRAND.plum200,
            }}
          />
          <div
            style={{
              position: 'absolute',
              insetInlineStart: DOT / 2 - 2,
              top: DOT / 2,
              width: 4,
              height: ROW * filled,
              borderRadius: 2,
              background: `linear-gradient(180deg, ${BRAND.lavender500}, ${BRAND.green500})`,
            }}
          />

          {STEPS.map((step, i) => {
            const on = pop(frame, stepAt(i), 13);
            const lit = frame >= stepAt(i);
            return (
              <div key={step.label} style={{ height: ROW, display: 'flex', gap: 16, position: 'relative' }}>
                <div
                  style={{
                    width: DOT,
                    height: DOT,
                    borderRadius: '50%',
                    flexShrink: 0,
                    background: '#fff',
                    border: `2.5px solid ${lit ? step.color : BRAND.plum200}`,
                    boxSizing: 'border-box',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transform: `scale(${lit ? mix(0.5, 1, on) : 0.8})`,
                  }}
                >
                  {lit && <span style={{ display: 'flex', opacity: on }}>{step.icon(step.color)}</span>}
                </div>
                <div
                  style={{
                    flex: 1,
                    paddingTop: 1,
                    opacity: mix(0.28, 1, on),
                    transform: `translateX(${mix(-14, 0, on)}px)`,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <span style={{ fontSize: 21, fontWeight: 700, color: BRAND.plum900 }}>{step.label}</span>
                    <span style={{ fontSize: 17, color: BRAND.plum500, direction: 'ltr' }}>{step.time}</span>
                  </div>
                  <div style={{ fontSize: 16.5, color: BRAND.plum500, marginTop: 1 }}>{step.detail}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
