import type { MomentsStyle, MomentsStyleId } from '../types';

/** The price of one Save the Date Video */
export const MOMENTS_PRICE = '100 ₪';

/** The full price, shown crossed out beside `MOMENTS_PRICE` */
export const MOMENTS_FULL_PRICE = '200 ₪';

/** What ordering a video takes off managing the event on Kululu. The team applies it by hand */
export const KULULU_DISCOUNT = '50 ₪';

/** The styles, in the order the picker shows them */
export const MOMENTS_STYLES: readonly MomentsStyle[] = [
  {
    id: 'beach',
    name: 'כתוב בחול',
    seconds: 15,
    description:
      'גלים שוטפים את החוף וחושפים את השמות שלכם כתובים בחול, ואחריהם Save the Date והתאריך',
  },
  {
    id: 'embroidery',
    name: 'רקמה ותבליט',
    seconds: 15,
    description:
      'מכונת רקמה תופרת את השמות שלכם על פשתן, ואז המצלמה עוברת לכרטיס בתבליט עדין עם מונוגרמה',
  },
  {
    id: 'envelope',
    name: 'מעטפה וסרט',
    seconds: 10,
    description:
      'ידיים בכפפות תחרה מתירות סרט סאטן ופותחות מעטפה, ושולפות ממנה כרטיס עם השמות והתאריך שלכם',
  },
];

export const DEFAULT_STYLE_ID: MomentsStyleId = 'beach';

export function getMomentsStyle(id: MomentsStyleId): MomentsStyle {
  const style = MOMENTS_STYLES.find((candidate) => candidate.id === id);
  if (!style) throw new Error(`Unknown Kululu Moments style: ${id}`);
  return style;
}
