/**
 * Every beat of the video, in frames at 30fps. The storyboard Eden approved:
 *
 * 1. 0-2s     lock screen, the invitation notification drops in and is tapped
 * 2. 2-6s     the chat opens on the invitation
 * 3. 6-8s     "נגיע בשמחה" is tapped
 * 4. 8-11s    "כמה תגיעו?" is answered by typing 2
 * 5. 11-15s   special meal: כן, טבעונית, then 1 and "זהו, סיימנו" sped up
 * 6. 15-18s   the summary
 * 7. 18-21.5s cut to the host's guest list, the row flips to confirmed
 * 8. 21.5-24s end card, fading back into the first frame so it loops
 */
export const FPS = 30;
export const DURATION = 720;

export const T = {
  notificationIn: 10,
  notificationTap: 44,
  appOpen: 52,

  invitation: 62,
  tapComing: 186,

  askCount: 212,
  tapInput: 236,
  typed: 246,
  tapSend: 256,

  askMeal: 276,
  tapMealYes: 302,

  askMealType: 320,
  tapListButton: 340,
  sheetOpen: 344,
  tapVegan: 360,
  tapSheetSend: 372,
  sheetClose: 376,

  // The sped-up stretch: two taps in about a second.
  askMealCount: 392,
  tapCountButton: 400,
  sheetOpen2: 401,
  tapOne: 411,
  tapSheetSend2: 416,
  sheetClose2: 420,
  askMore: 426,
  tapDone: 436,

  summary: 452,

  hostIn: 540,
  rowFlip: 578,

  endCardIn: 645,
  loopOut: 690,
} as const;
