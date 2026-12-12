import type { CSSProperties } from 'react';

type P = { size?: number; color?: string; style?: CSSProperties };

export const Signal = ({ color = '#000' }: P) => (
  <svg width="18" height="12" viewBox="0 0 18 12" fill={color}>
    <rect x="0" y="8" width="3" height="4" rx="1" />
    <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
    <rect x="10" y="3" width="3" height="9" rx="1" />
    <rect x="15" y="0" width="3" height="12" rx="1" />
  </svg>
);

export const Wifi = ({ color = '#000' }: P) => (
  <svg width="16" height="12" viewBox="0 0 16 12" fill={color}>
    <path d="M8 2.2c2.3 0 4.4.9 6 2.4l1.2-1.3A10.4 10.4 0 0 0 8 .4 10.4 10.4 0 0 0 .8 3.3L2 4.6a8.6 8.6 0 0 1 6-2.4Z" />
    <path d="M8 5.6c1.4 0 2.7.5 3.7 1.4l1.2-1.3A7.2 7.2 0 0 0 8 3.8a7.2 7.2 0 0 0-4.9 1.9l1.2 1.3c1-.9 2.3-1.4 3.7-1.4Z" />
    <path d="M8 9.1c.5 0 1 .2 1.4.5L8 11.6 6.6 9.6c.4-.3.9-.5 1.4-.5Z" />
  </svg>
);

export const Battery = ({ color = '#000' }: P) => (
  <svg width="27" height="13" viewBox="0 0 27 13" fill="none">
    <rect x="0.5" y="0.5" width="23" height="12" rx="3.5" stroke={color} opacity="0.4" />
    <rect x="2" y="2" width="18" height="9" rx="2" fill={color} />
    <path d="M25 4.5v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2Z" fill={color} opacity="0.5" />
  </svg>
);

/** A plain speech bubble, the notification's app icon. */
export const ChatGlyph = ({ size = 22, color = '#fff' }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <path d="M12 3C6.9 3 3 6.5 3 10.8c0 2.4 1.2 4.5 3.2 6L5.5 20.5l4-2.2c.8.2 1.6.3 2.5.3 5.1 0 9-3.5 9-7.8S17.1 3 12 3Z" />
  </svg>
);

export const ChevronBack = ({ color = WA_LINK }: P) => (
  <svg width="12" height="20" viewBox="0 0 12 20" fill="none" style={{ transform: 'scaleX(-1)' }}>
    <path d="M10 2 2 10l8 8" stroke={color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const VideoIcon = ({ color = WA_LINK }: P) => (
  <svg width="26" height="18" viewBox="0 0 26 18" fill="none" stroke={color} strokeWidth="1.8">
    <rect x="1" y="2" width="16" height="14" rx="3.5" />
    <path d="m17 7.5 6.5-4v11l-6.5-4" strokeLinejoin="round" />
  </svg>
);

export const PhoneIcon = ({ color = WA_LINK }: P) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinejoin="round">
    <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.8 2Z" />
  </svg>
);

export const Plus = ({ color = WA_LINK }: P) => (
  <svg width="22" height="22" viewBox="0 0 22 22" stroke={color} strokeWidth="2" strokeLinecap="round">
    <path d="M11 3v16M3 11h16" />
  </svg>
);

export const Camera = ({ color = WA_LINK }: P) => (
  <svg width="24" height="20" viewBox="0 0 24 20" fill="none" stroke={color} strokeWidth="1.8" strokeLinejoin="round">
    <path d="M3 5h4l2-3h6l2 3h4a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" />
    <circle cx="12" cy="11" r="4" />
  </svg>
);

export const Mic = ({ color = WA_LINK }: P) => (
  <svg width="18" height="24" viewBox="0 0 18 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round">
    <rect x="5" y="1.5" width="8" height="13" rx="4" />
    <path d="M1.5 11a7.5 7.5 0 0 0 15 0M9 18.5V22" />
  </svg>
);

export const SendArrow = ({ size = 18, color = '#fff' }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <path d="M3.4 20.4 21 12 3.4 3.6l-.1 6.5L15 12 3.3 13.9z" style={{ transform: 'scaleX(-1)', transformOrigin: 'center' }} />
  </svg>
);

/** WhatsApp's reply arrow, shown on a quick-reply button. */
export const ReplyArrow = ({ color = WA_LINK }: P) => (
  <svg width="16" height="14" viewBox="0 0 16 14" fill="none" stroke={color} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10 1.5 15 6l-5 4.5" style={{ transform: 'scaleX(-1)', transformOrigin: 'center' }} />
    <path d="M15 6H6.5A5 5 0 0 0 1.5 11v1.5" style={{ transform: 'scaleX(-1)', transformOrigin: 'center' }} />
  </svg>
);

export const ListIcon = ({ color = WA_LINK }: P) => (
  <svg width="18" height="14" viewBox="0 0 18 14" stroke={color} strokeWidth="1.8" strokeLinecap="round">
    <path d="M5 1.5h12M5 7h12M5 12.5h12" />
    <circle cx="1.5" cy="1.5" r="0.6" fill={color} />
    <circle cx="1.5" cy="7" r="0.6" fill={color} />
    <circle cx="1.5" cy="12.5" r="0.6" fill={color} />
  </svg>
);

export const DoubleTick = ({ color = '#53bdeb' }: P) => (
  <svg width="17" height="11" viewBox="0 0 17 11" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="m1 6 3.2 3.2L11 1.5" />
    <path d="m7.5 8.6.6.6L15 1.5" />
  </svg>
);

const WA_LINK = '#027eb5';
