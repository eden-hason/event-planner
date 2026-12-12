# Kululu videos

Motion videos of the Kululu product, built with [Remotion](https://www.remotion.dev).
A standalone project with its own `package.json`, kept out of the Next.js app's
TypeScript and ESLint runs.

## WhatsApp invitation (`WhatsappInvitation`)

About 37 seconds, 1080x1920, 30fps, with a Hebrew voiceover
(`public/voiceover.mp3`, made on ElevenLabs) and background music
(`public/music.mp3`) mixed low under it. A guest gets the invitation on the
lock screen, opens it, taps "נגיע בשמחה", types how many are coming, says yes to
the hosts' transportation question, and gets the summary. Then the host's guest list flips the row to
confirmed and opens it into the invitation's delivery timeline (sent,
delivered, read, confirmed, transportation), and it ends on the logo card.
The beats in `src/timeline.ts` are timed to the voiceover's sentences: if the
voiceover is regenerated, retime them to the new pauses (`ffmpeg -af silencedetect`).

- `src/timeline.ts` - every beat, in frames
- `src/copy.ts` - the guest-facing text, copied from the app (sources named there).
  Change it there when the app's copy changes, and re-render.
- `src/components/` - phone, lock screen, chat, guest list, end card

## Commands

```
npm install
npm run studio   # preview and scrub in the browser
npm run render   # out/whatsapp-invitation.mp4
npm run poster   # out/whatsapp-invitation-poster.png
```

Renders go to `out/`, which is not committed. In a container without Chrome
downloads, add `--browser-executable=<path to chromium>`.
