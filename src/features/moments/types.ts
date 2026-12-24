import type { StaticImageData } from 'next/image';

/** The styles a Save the Date Video can be made in */
export type MomentsStyleId = 'beach' | 'embroidery' | 'envelope';

export interface MomentsStyle {
  id: MomentsStyleId;
  name: string;
  description: string;
  /** Length of the video, in seconds */
  seconds: number;
}

/** The sample video of a style, in the two sizes the page serves */
export interface MomentsSample {
  poster: StaticImageData;
  /** 720p with no sound, for the videos that play by themselves */
  src: string;
  /** 1080p with its music */
  fullScreenSrc: string;
}

/** What goes into the WhatsApp message */
export interface MomentsOrder {
  style: MomentsStyleId;
  brideName: string;
  groomName: string;
  /** As typed; anything `parseWeddingDate` accepts */
  weddingDate: string;
  /** As typed; anything `isValidPhone` accepts */
  phone: string;
}
