import type { ReactNode } from 'react';
import { Battery, Signal, Wifi } from './Icons';

/** The phone's screen, in CSS pixels. The scene scales the whole phone up. */
export const SCREEN = { width: 390, height: 844 };
export const STATUS_BAR = 50;
export const HOME_INDICATOR = 30;
const BEZEL = 12;

export const PHONE = {
  width: SCREEN.width + BEZEL * 2,
  height: SCREEN.height + BEZEL * 2,
};

export const StatusBar = ({ dark }: { dark?: boolean }) => {
  const color = dark ? '#fff' : '#000';
  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: STATUS_BAR,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '4px 30px 0 44px',
        direction: 'ltr',
        color,
        fontWeight: 600,
        fontSize: 16,
        zIndex: 20,
      }}
    >
      <span>20:15</span>
      <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
        <Signal color={color} />
        <Wifi color={color} />
        <Battery color={color} />
      </span>
    </div>
  );
};

export const HomeIndicator = ({ dark }: { dark?: boolean }) => (
  <div
    style={{
      position: 'absolute',
      bottom: 8,
      left: '50%',
      width: 134,
      height: 5,
      marginLeft: -67,
      borderRadius: 3,
      background: dark ? '#fff' : '#000',
      zIndex: 30,
    }}
  />
);

export const Phone = ({ children }: { children: ReactNode }) => (
  <div
    style={{
      width: PHONE.width,
      height: PHONE.height,
      borderRadius: 62,
      background: '#121014',
      padding: BEZEL,
      boxShadow:
        '0 0 0 2px #2c2830, 0 40px 80px -20px rgba(49,26,80,0.45), 0 18px 36px -18px rgba(49,26,80,0.35)',
      position: 'relative',
    }}
  >
    <div
      style={{
        width: SCREEN.width,
        height: SCREEN.height,
        borderRadius: 50,
        overflow: 'hidden',
        position: 'relative',
        background: '#000',
        isolation: 'isolate',
      }}
    >
      {children}
      <div
        style={{
          position: 'absolute',
          top: 11,
          left: '50%',
          width: 122,
          height: 35,
          marginLeft: -61,
          borderRadius: 20,
          background: '#000',
          zIndex: 40,
        }}
      />
    </div>
  </div>
);
