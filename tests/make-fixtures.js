// テスト用の短い動画ファイルを ffmpeg で生成するスクリプト。
// 使い方: 環境変数 FFMPEG_PATH に ffmpeg.exe の場所を入れてから `npm run fixtures`
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ffmpeg = process.env.FFMPEG_PATH;
if (!ffmpeg) {
  console.error('環境変数 FFMPEG_PATH が設定されていません。');
  process.exit(1);
}

const outDir = join(dirname(fileURLToPath(import.meta.url)), 'fixtures');
mkdirSync(outDir, { recursive: true });

// 映像: テスト模様 / 音声: 440Hzのサイン波 / 長さ: 3秒
const videoIn = ['-f', 'lavfi', '-i', 'testsrc=size=320x240:rate=30:duration=3'];
const audioIn = ['-f', 'lavfi', '-i', 'sine=frequency=440:duration=3'];
const videoCodec = ['-c:v', 'libx264', '-pix_fmt', 'yuv420p'];
const audioCodec = ['-c:a', 'aac', '-b:a', '128k'];

function run(args, name) {
  execFileSync(ffmpeg, ['-y', '-loglevel', 'error', ...args, join(outDir, name)]);
  console.log('作成:', name);
}

run([...videoIn, ...audioIn, ...videoCodec, ...audioCodec, '-shortest'], 'sample.mp4');
run([...videoIn, ...audioIn, ...videoCodec, ...audioCodec, '-shortest'], 'sample.mov');
run([...videoIn, ...videoCodec, '-an'], 'video-only.mp4');
writeFileSync(join(outDir, 'not-video.txt'), 'これは動画ではありません');
console.log('作成: not-video.txt');
