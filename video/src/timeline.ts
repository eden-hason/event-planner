/**
 * Every beat of the video, in frames at 30fps. The storyboard Eden approved:
 *
 * 1. 0-2s     lock screen, the invitation notification drops in and is tapped
 * 2. 2-6s     the chat opens on the invitation
 * 3. 6-8s     "נגיע בשמחה" is tapped
 * 4. 8-11s    "כמה תגיעו?" is answered by typing 2
 * 5. 9-11s    the transportation question, in the hosts' own wording: כן
 * 6. 11-14s   the summary
 * 7. 14-21.5s cut to the host's guest list: the row flips to confirmed, then
 *             opens into the message's timeline, sent to read to confirmed
 * 8. 21.5-24s end card, fading back into the first frame so it loops
 */
export const FPS = 30;
export const DURATION = 726;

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

  askTransport: 276,
  tapTransportYes: 318,

  summary: 340,

  hostIn: 420,
  rowFlip: 458,
  // The confirmed row opens into its delivery timeline, one step at a time.
  expand: 486,
  timelineStep: 508,
  timelineGap: 15,

  endCardIn: 650,
  loopOut: 696,
} as const;
