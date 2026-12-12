import { interpolate } from 'remotion';
import { BRAND, ease, mix, pop } from '../anim';
import { T } from '../timeline';
import { DeliveryTimeline } from './DeliveryTimeline';

type Status = 'confirmed' | 'pending' | 'declined';

const STATUS: Record<Status, { label: string; fg: string; bg: string; dot: string }> = {
  confirmed: { label: 'אישר', fg: BRAND.greenStrong, bg: BRAND.greenTint, dot: BRAND.green500 },
  pending: { label: 'ממתין', fg: BRAND.amberStrong, bg: BRAND.amberTint, dot: BRAND.amber400 },
  declined: { label: 'סירב', fg: BRAND.redStrong, bg: BRAND.redTint, dot: BRAND.red400 },
};

type Row = { name: string; group: string; amount: number; status: Status; hero?: boolean };

const ROWS: Row[] = [
  { name: 'משפחת כהן', group: 'משפחה של נועה', amount: 4, status: 'confirmed' },
  { name: 'יעל ואורי לוי', group: 'חברים מהעבודה', amount: 2, status: 'pending', hero: true },
  { name: 'דנה מזרחי', group: 'חברות מהצבא', amount: 1, status: 'confirmed' },
  { name: 'יוסי ומיכל פרץ', group: 'משפחה של דניאל', amount: 2, status: 'pending' },
  { name: 'עומר שגיא', group: 'חברים מהעבודה', amount: 1, status: 'declined' },
  { name: 'סבתא רחל', group: 'משפחה של דניאל', amount: 1, status: 'confirmed' },
];

const HERO_INDEX = ROWS.findIndex((row) => row.hero);

/** The host's guest list in Kululu, where the guest's answer lands. */
export const GuestList = ({ frame }: { frame: number }) => {
  const flipped = frame >= T.rowFlip;
  const flip = pop(frame, T.rowFlip, 12);
  const glow = interpolate(frame, [T.rowFlip - 4, T.rowFlip + 6, T.rowFlip + 40], [0, 1, 0.35], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const open = ease(frame, T.expand, 22);
  const confirmed = Math.round(mix(124, 126, ease(frame, T.rowFlip, 14)));
  const pending = Math.round(mix(58, 56, ease(frame, T.rowFlip, 14)));

  return (
    <div
      style={{
        width: 620,
        background: '#fff',
        borderRadius: 28,
        boxShadow: '0 40px 90px -30px rgba(49,26,80,0.45), 0 0 0 1px rgba(49,26,80,0.06)',
        padding: '30px 30px 22px',
        color: BRAND.plum900,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ fontSize: 34, fontWeight: 700 }}>מוזמנים</div>
        <div
          style={{
            fontSize: 20,
            fontWeight: 600,
            color: BRAND.lavender950,
            background: BRAND.lavender300,
            borderRadius: 12,
            padding: '8px 18px',
          }}
        >
          + הוספת אורח
        </div>
      </div>

      <div style={{ display: 'flex', gap: 12, marginTop: 22 }}>
        <Stat label="אישרו" value={confirmed} color={BRAND.green500} bump={glow} />
        <Stat label="ממתינים" value={pending} color={BRAND.amber400} />
        <Stat label="לא מגיעים" value={9} color={BRAND.red400} />
      </div>

      <div style={{ marginTop: 18 }}>
        {ROWS.map((row, index) => {
          const status: Status = row.hero && flipped ? 'confirmed' : row.status;
          const s = STATUS[status];
          const afterHero = index > HERO_INDEX;
          return (
            <div
              key={row.name}
              style={{
                maxHeight: afterHero ? mix(90, 0, open) : undefined,
                opacity: afterHero ? 1 - open : 1,
                overflow: afterHero ? 'hidden' : undefined,
              }}
            >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                padding: '15px 16px',
                margin: '0 -16px',
                borderRadius: 16,
                borderBottom: `1px solid ${BRAND.plum200}`,
                background: row.hero ? `rgba(196,161,255,${0.28 * glow})` : 'transparent',
                boxShadow: row.hero ? `inset 0 0 0 ${2 * glow}px rgba(160,102,238,${glow})` : undefined,
              }}
            >
              <div
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: '50%',
                  background: BRAND.lavender100,
                  color: BRAND.lavender700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  fontSize: 20,
                  flexShrink: 0,
                }}
              >
                {row.name[0]}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 23, fontWeight: 600 }}>{row.name}</div>
                <div style={{ fontSize: 17, color: BRAND.plum500, display: 'flex', gap: 8, alignItems: 'center' }}>
                  {row.group}
                  {row.hero && flipped && (
                    <span
                      style={{
                        background: BRAND.greenTint,
                        color: BRAND.greenStrong,
                        borderRadius: 8,
                        padding: '1px 8px',
                        fontSize: 15,
                        fontWeight: 600,
                        opacity: flip,
                        transform: `scale(${mix(0.6, 1, flip)})`,
                      }}
                    >
                      🚌 הסעה
                    </span>
                  )}
                </div>
              </div>
              <div style={{ fontSize: 21, color: BRAND.plum500, width: 64, textAlign: 'center' }}>
                <span style={{ fontWeight: 700, color: BRAND.plum900 }}>{row.amount}</span> 👤
              </div>
              <div
                style={{
                  width: 96,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 7,
                  borderRadius: 999,
                  padding: '6px 0',
                  fontSize: 18,
                  fontWeight: 600,
                  color: s.fg,
                  background: s.bg,
                  transform: row.hero && flipped ? `scale(${mix(0.7, 1, flip)})` : undefined,
                }}
              >
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: s.dot }} />
                {s.label}
              </div>
            </div>
            {row.hero && <DeliveryTimeline frame={frame} open={open} />}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const Stat = ({ label, value, color, bump = 0 }: { label: string; value: number; color: string; bump?: number }) => (
  <div
    style={{
      flex: 1,
      borderRadius: 16,
      background: BRAND.plum50,
      border: `1px solid ${BRAND.plum200}`,
      padding: '12px 16px',
      transform: `scale(${1 + bump * 0.04})`,
    }}
  >
    <div style={{ fontSize: 17, color: BRAND.plum500, display: 'flex', alignItems: 'center', gap: 8 }}>
      <span style={{ width: 9, height: 9, borderRadius: '50%', background: color }} />
      {label}
    </div>
    <div style={{ fontSize: 34, fontWeight: 700, marginTop: 2 }}>{value}</div>
  </div>
);
