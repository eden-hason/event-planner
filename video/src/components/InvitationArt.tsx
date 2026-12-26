import { Img, staticFile } from 'remotion';

/** The invitation image the couple uploaded, as the message's header. Square. */
export const InvitationArt = ({ width }: { width: number }) => (
  <Img
    src={staticFile('invitation-noa-daniel.webp')}
    style={{ width, height: width, display: 'block', objectFit: 'cover' }}
  />
);
