import { Img, staticFile } from 'remotion';
import { BRAND, mix, pop } from '../anim';
import { TAGLINE } from '../copy';
import { T } from '../timeline';

export const EndCard = ({ frame }: { frame: number }) => {
  const logo = pop(frame, T.endCardIn + 4, 14);
  const line = pop(frame, T.endCardIn + 14, 18);
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 44,
      }}
    >
      <Img
        src={staticFile('kululu-logo-label.svg')}
        style={{
          width: 640,
          opacity: logo,
          transform: `translateY(${mix(30, 0, logo)}px) scale(${mix(0.9, 1, logo)})`,
        }}
      />
      <div
        style={{
          fontSize: 52,
          fontWeight: 600,
          color: BRAND.lavender950,
          textAlign: 'center',
          maxWidth: 900,
          textWrap: 'balance',
          lineHeight: 1.3,
          opacity: line,
          transform: `translateY(${mix(24, 0, line)}px)`,
        }}
      >
        {TAGLINE}
      </div>
    </div>
  );
};
