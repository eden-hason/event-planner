import { cn } from '@/lib/utils';
import {
  KULULU_DISCOUNT,
  MOMENTS_FULL_PRICE,
  MOMENTS_PRICE,
} from '../utils/styles';

const OFFERS = [
  `מבצע השקה: סרטון Save the Date ב־${MOMENTS_PRICE} במקום ${MOMENTS_FULL_PRICE}`,
  `מזמינים סרטון ומקבלים ${KULULU_DISCOUNT} הנחה על ניהול האירוע ב־Kululu`,
];

/** Copies of the offers in each half of the track, so a half outspans a wide screen */
const COPIES_PER_HALF = 6;

/**
 * The offers, running across the top of the page and leading to the order form.
 * The track is two equal halves and moves by exactly one, so the loop has no
 * seam. With reduced motion, one copy stands still and wraps if it has to.
 */
export function OfferBar() {
  return (
    <a
      href="#order"
      className="group block overflow-hidden bg-primary text-[15px] font-medium text-primary-foreground focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-primary-foreground"
    >
      <span className="flex w-max animate-[moments-offers_100s_linear_infinite] py-2.5 group-hover:[animation-play-state:paused] group-focus-visible:[animation-play-state:paused] motion-reduce:w-full motion-reduce:animate-none motion-reduce:justify-center">
        {Array.from({ length: COPIES_PER_HALF * 2 }, (_, copy) => (
          <span
            key={copy}
            aria-hidden={copy > 0 || undefined}
            className={cn(
              'flex shrink-0 motion-reduce:shrink motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:text-center',
              copy > 0 && 'motion-reduce:hidden',
            )}
          >
            {OFFERS.map((offer) => (
              <span key={offer} className="flex items-center">
                <span className="px-5">{offer}</span>
                <span aria-hidden className="motion-reduce:hidden">
                  ✦
                </span>
              </span>
            ))}
          </span>
        ))}
      </span>
    </a>
  );
}
