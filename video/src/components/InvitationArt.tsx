import { Img, staticFile } from 'remotion';

/** The invitation image the couple uploaded: Kululu's wedding art with their names. */
export const InvitationArt = ({ width }: { width: number }) => {
  const height = Math.round((width * 1152) / 928);
  const u = width / 290;
  return (
    <div style={{ position: 'relative', width, height, overflow: 'hidden' }}>
      <Img src={staticFile('hero-wedding-scene.webp')} style={{ width, height, display: 'block' }} />
      <div
        style={{
          position: 'absolute',
          top: 26 * u,
          left: 0,
          right: 0,
          textAlign: 'center',
          color: '#6b2f57',
          fontFamily: "'Rubik', 'Heebo', sans-serif",
        }}
      >
        <div style={{ fontSize: 12 * u, letterSpacing: 3 * u, fontWeight: 500, opacity: 0.85 }}>מתחתנים</div>
        <div style={{ fontSize: 36 * u, fontWeight: 300, lineHeight: 1.15, marginTop: 4 * u }}>נועה & דניאל</div>
        <div style={{ width: 40 * u, height: 1, background: '#6b2f57', opacity: 0.4, margin: `${8 * u}px auto` }} />
        <div style={{ fontSize: 12 * u, fontWeight: 500, letterSpacing: 1 * u }}>18.06.2026 · גני הדר</div>
      </div>
    </div>
  );
};
