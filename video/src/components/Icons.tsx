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

/** WhatsApp's mark, the notification's app icon (the same path the home page uses). */
export const WhatsAppGlyph = ({ size = 22, color = '#fff' }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <path d="M.057 24l1.687-6.163a11.867 11.867 0 01-1.587-5.946C.16 5.335 5.495 0 12.05 0a11.82 11.82 0 018.413 3.488 11.82 11.82 0 013.48 8.414c-.003 6.555-5.338 11.89-11.893 11.89a11.9 11.9 0 01-5.688-1.448L.057 24zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884a9.86 9.86 0 001.512 5.26l.213.341-1.001 3.656 3.765-.956z" />
    <path d="M17.47 14.38c-.3-.15-1.77-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.08.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35z" />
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

export const DoubleTick = ({ color = '#53bdeb' }: P) => (
  <svg width="17" height="11" viewBox="0 0 17 11" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="m1 6 3.2 3.2L11 1.5" />
    <path d="m7.5 8.6.6.6L15 1.5" />
  </svg>
);

const WA_LINK = '#027eb5';
