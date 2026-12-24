/**
 * The page's entrance animations (keyframes in globals.css). They fill
 * backwards only, so once done they leave no transform behind and never
 * override the gallery's own. Stagger with an inline `animationDelay`.
 */
export const RISE = 'animate-[moments-rise_.8s_cubic-bezier(.22,.8,.24,1)_backwards]';

/** A gallery card's entrance: grows from the middle out to its own place */
export const FAN_OUT = 'animate-[moments-fan-out_1s_cubic-bezier(.22,.8,.24,1)_backwards]';
