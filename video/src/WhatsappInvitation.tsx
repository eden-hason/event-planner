import { useEffect, useState } from 'react';
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame } from 'remotion';
import { BRAND, ease, FONT, mix, pop } from './anim';
import { Chat } from './components/Chat';
import { EndCard } from './components/EndCard';
import { GuestList } from './components/GuestList';
import { LockScreen } from './components/LockScreen';
import { Phone, PHONE } from './components/Phone';
import { DURATION, T } from './timeline';

// Music sits about 20dB under the voiceover so the narration stays clear.
const MUSIC_LEVEL = 0.1;

const FONTS: Array<[string, string]> = [
  ['Heebo', 'heebo-variable.woff2'],
];

function useFonts(): boolean {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender('Loading fonts'));
  useEffect(() => {
    Promise.all(
      FONTS.map(async ([family, file]) => {
        const face = new FontFace(family, `url(${staticFile(file)}) format('woff2')`, { weight: '100 900' });
        await face.load();
        document.fonts.add(face);
      }),
    ).then(() => {
      setReady(true);
      continueRender(handle);
    });
  }, [handle]);
  return ready;
}

const SCALE = 2;
const PHONE_LEFT = (1080 - PHONE.width * SCALE) / 2;
const PHONE_TOP = (1920 - PHONE.height * SCALE) / 2;

export const WhatsappInvitation = () => {
  const frame = useCurrentFrame();
  const fontsReady = useFonts();

  // Camera: lean in on the chat's action, back out for the host cut.
  const zoom = 1 + 0.12 * ease(frame, T.zoomIn, 30) * (1 - ease(frame, T.hostIn - 24, 26));

  // Host cut: the phone steps aside and the guest list slides in.
  const aside = pop(frame, T.hostIn, 20);
  const cardIn = pop(frame, T.hostIn + 8, 17);
  const expand = ease(frame, T.expand, 22);

  // End card.
  const outro = ease(frame, T.endCardIn, 14);

  const appOpen = ease(frame, T.appOpen, 12);
  const showLock = frame < T.appOpen + 12;

  const phoneX = mix(0, -270, aside);
  const phoneY = mix(0, 40, aside);
  const phoneScale = SCALE * zoom * mix(1, 0.62, aside) * mix(1, 0.85, outro);
  const phoneDim = mix(1, 0.35, ease(frame, T.expand, 22));

  return (
    <AbsoluteFill style={{ fontFamily: FONT, direction: 'rtl', overflow: 'hidden' }}>
      <Background />
      <Audio src={staticFile('voiceover.mp3')} />
      {/* Background music, kept well under the narration: a short fade in,
          then a 2s fade out into the last frame. */}
      <Audio
        src={staticFile('music.mp3')}
        volume={(f) =>
          MUSIC_LEVEL * Math.min(1, f / 15, Math.max(0, (DURATION - f) / 60))
        }
      />
      {fontsReady && (
        <>
          {frame < T.endCardIn + 16 && (
            <div
              style={{
                position: 'absolute',
                left: PHONE_LEFT,
                top: PHONE_TOP,
                width: PHONE.width * SCALE,
                height: PHONE.height * SCALE,
                transformOrigin: '50% 78%',
                transform: `translate(${phoneX}px, ${phoneY}px) scale(${phoneScale / SCALE})`,
                opacity: (1 - outro) * phoneDim,
              }}
            >
              <div style={{ position: 'absolute', left: 0, top: 0, transform: `scale(${SCALE})`, transformOrigin: 'top left' }}>
                <Phone>
                  {showLock && <LockScreen frame={frame} />}
                  {frame >= T.appOpen && (
                    <div
                      style={{
                        position: 'absolute',
                        inset: 0,
                        opacity: Math.min(1, appOpen * 2.5),
                        transform: `scale(${mix(0.3, 1, appOpen)})`,
                        transformOrigin: '50% 43%',
                        borderRadius: mix(40, 0, appOpen),
                        overflow: 'hidden',
                      }}
                    >
                      <Chat frame={frame} />
                    </div>
                  )}
                </Phone>
              </div>
            </div>
          )}

          {frame >= T.hostIn && frame < T.endCardIn + 16 && (
            <div
              style={{
                position: 'absolute',
                right: mix(40, 168, expand),
                top: mix(560, 400, expand),
                opacity: cardIn * (1 - outro),
                transform: `translateX(${mix(760, 0, cardIn)}px) scale(${mix(1.1, 1.2, expand) * mix(1, 0.9, outro)})`,
                transformOrigin: 'right center',
              }}
            >
              <GuestList frame={frame} />
            </div>
          )}

          {frame >= T.endCardIn && (
            <div style={{ position: 'absolute', inset: 0 }}>
              <EndCard frame={frame} />
            </div>
          )}

        </>
      )}
    </AbsoluteFill>
  );
};

const Background = () => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(60% 40% at 85% 12%, ${BRAND.lavender300}88 0%, transparent 70%), radial-gradient(55% 35% at 10% 88%, #f5b8d0aa 0%, transparent 70%), linear-gradient(180deg, ${BRAND.lavender100} 0%, ${BRAND.lavender200} 100%)`,
    }}
  />
);
