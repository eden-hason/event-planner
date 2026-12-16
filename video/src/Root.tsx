import { Composition } from 'remotion';
import { WhatsappInvitation } from './WhatsappInvitation';
import { DURATION, FPS } from './timeline';

export const Root = () => (
  <Composition
    id="WhatsappInvitation"
    component={WhatsappInvitation}
    durationInFrames={DURATION}
    fps={FPS}
    width={1080}
    height={1920}
  />
);
