import { Config } from '@remotion/cli/config';

Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(95);
Config.setCodec('h264');
Config.setCrf(18);
Config.setPixelFormat('yuv420p');

// One tab renders every frame in order. With several tabs, the measured chat
// layout (see Chat.tsx) came out stale in some of them, and messages flickered
// out of the summary hold. Slower, but every frame is the same chat.
Config.setConcurrency(1);
