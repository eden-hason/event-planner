/**
 * Uploads the marketing pages' sample videos to the `marketing-videos` bucket.
 *
 *   node scripts/upload-marketing-videos.mjs [folder]
 *
 * The folder defaults to `marketing-videos/` at the repo root, which git
 * ignores. Targets the project in `.env.local`, normally the local stack; run it
 * again after a `db reset`, which empties the bucket. Any other host is refused
 * unless `--allow-remote` is passed.
 *
 * Files are cached for a year, so a name is never overwritten: one that is
 * already uploaded is skipped. To replace a video, upload it as the next version
 * (`beach-720.v2.mp4`) and point the page at it.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

const BUCKET = 'marketing-videos';
const VERSIONED = /^[a-z0-9-]+\.v\d+\.mp4$/;

const args = process.argv.slice(2);
const allowRemote = args.includes('--allow-remote');
const folder = path.resolve(args.find((arg) => !arg.startsWith('--')) ?? BUCKET);

// Variables already set in the shell win over the file's.
if (existsSync('.env.local')) process.loadEnvFile('.env.local');
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const { hostname } = new URL(url);
if (!['127.0.0.1', 'localhost'].includes(hostname) && !allowRemote) {
  console.error(`${hostname} is not the local stack. Pass --allow-remote to upload there`);
  process.exit(1);
}

const files = readdirSync(folder).filter((name) => name.endsWith('.mp4'));
const unversioned = files.filter((name) => !VERSIONED.test(name));
if (files.length === 0 || unversioned.length > 0) {
  console.error(
    files.length === 0
      ? `No .mp4 files in ${folder}`
      : `Names need a version, like beach-720.v1.mp4: ${unversioned.join(', ')}`,
  );
  process.exit(1);
}

console.log(`Uploading ${files.length} files to ${hostname}/${BUCKET}`);
const bucket = createClient(url, key, { auth: { persistSession: false } }).storage.from(BUCKET);

for (const name of files) {
  const { error } = await bucket.upload(name, readFileSync(path.join(folder, name)), {
    contentType: 'video/mp4',
    cacheControl: '31536000',
    upsert: false,
  });
  if (!error) console.log(`  uploaded  ${name}`);
  else if (/already exists/i.test(error.message)) console.log(`  skipped   ${name} (already there)`);
  else {
    console.error(`  failed    ${name}: ${error.message}`);
    process.exitCode = 1;
  }
}
