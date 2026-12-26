import type { StaticImageData } from 'next/image';
import type { MomentsOrderFormValues } from './schemas';

/** The styles a Save the Date Video can be made in */
export type MomentsStyleId = 'beach' | 'embroidery' | 'envelope' | 'tray';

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

/** What goes into the WhatsApp message: the form as typed, and the chosen style */
export type MomentsOrder = MomentsOrderFormValues & { style: MomentsStyleId };

/** With the background music, or without it for a song of the couple's own */
export type MomentsVideoVersion = 'music' | 'no-music';

interface MomentsVideoDetails {
  code: string;
  brideName: string;
  groomName: string;
  /** YYYY-MM-DD */
  weddingDate: string;
}

/** What the delivery page shows a couple. A link that is off or wrong has none */
export type MomentsVideoPage =
  | (MomentsVideoDetails & {
      state: 'in-progress';
      style: MomentsStyleId;
      /** The page still says the video will be ready today */
      isPromisedToday: boolean;
    })
  | (MomentsVideoDetails & {
      state: 'ready';
      /** Short-lived links to the private files */
      videoUrl: string;
      posterUrl: string;
      /** The wedding is still ahead, so the discount on managing it is offered */
      hasDiscount: boolean;
    });
