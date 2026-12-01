// src/extract.js の動作を確かめるテスト。
// ブラウザと同じく Blob を渡して、取り出された音声ファイルの中身を検査する。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openAsBlob } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Input, BufferSource, ALL_FORMATS } from 'mediabunny';

import { outputName, extractAudio } from '../src/extract.js';

const fixtures = join(dirname(fileURLToPath(import.meta.url)), 'fixtures');
const fixture = (name) => openAsBlob(join(fixtures, name));

// 出来上がったファイルを読み直して、トラック構成と長さを調べる
async function inspect(bytes) {
  const input = new Input({ source: new BufferSource(bytes), formats: ALL_FORMATS });
  return {
    videoTracks: (await input.getVideoTracks()).length,
    audioTracks: (await input.getAudioTracks()).length,
    duration: await input.computeDuration(),
  };
}

// ---- 保存名 ----
test('保存名: 拡張子を .m4a に置き換える', () => {
  assert.equal(outputName('IMG_0001.MOV'), 'IMG_0001.m4a');
  assert.equal(outputName('lecture.mp4'), 'lecture.m4a');
});

test('保存名: 名前にドットが複数あっても最後の拡張子だけ置き換える', () => {
  assert.equal(outputName('2026.12.01 meeting.mp4'), '2026.12.01 meeting.m4a');
});

test('保存名: 拡張子がなければ .m4a を付ける', () => {
  assert.equal(outputName('video'), 'video.m4a');
});

// ---- 音声の取り出し ----
for (const name of ['sample.mp4', 'sample.mov']) {
  test(`取り出し: ${name} から映像なしの音声ファイルができる`, async () => {
    const bytes = await extractAudio(await fixture(name));
    assert.ok(bytes instanceof Uint8Array);
    const info = await inspect(bytes);
    assert.equal(info.videoTracks, 0, '映像が残っていてはいけない');
    assert.equal(info.audioTracks, 1, '音声が1つ入っているはず');
    assert.ok(Math.abs(info.duration - 3) < 0.2, `長さが約3秒のはず (実際: ${info.duration})`);
  });
}

test('取り出し: 進み具合(0〜1)を知らせる', async () => {
  const progress = [];
  await extractAudio(await fixture('sample.mp4'), (p) => progress.push(p));
  assert.ok(progress.length > 0, '一度は進み具合が通知されるはず');
  assert.ok(progress.every((p) => p >= 0 && p <= 1));
});

// ---- エラー ----
test('エラー: 音声が入っていない動画', async () => {
  await assert.rejects(
    extractAudio(await fixture('video-only.mp4')),
    { message: 'この動画には音声が入っていません。' },
  );
});

test('エラー: 動画ではないファイル', async () => {
  await assert.rejects(
    extractAudio(await fixture('not-video.txt')),
    { message: 'このファイルは動画として読み込めません。' },
  );
});
