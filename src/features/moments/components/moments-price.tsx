import { MOMENTS_FULL_PRICE, MOMENTS_PRICE } from '../utils/styles';

/** The price of a video, after the full price it replaces, which is crossed out */
export function MomentsPrice() {
  return (
    <span className="whitespace-nowrap">
      {/* Screen readers rarely announce a strikethrough, so the words say which is which */}
      <span className="sr-only">מחיר רגיל </span>
      <del className="font-normal opacity-75">{MOMENTS_FULL_PRICE}</del>{' '}
      <span className="sr-only">מחיר מבצע </span>
      <span className="font-bold">{MOMENTS_PRICE}</span>
    </span>
  );
}
