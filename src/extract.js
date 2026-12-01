// 動画ファイルから音声だけを取り出して m4a にする処理。
// 音声は作り直さず（再エンコードせず）そのままコピーするので、速くて音質も落ちない。
// ファイルは端末の中だけで処理され、どこにも送信されない。
import {
  Input,
  Output,
  BlobSource,
  BufferTarget,
  Mp4OutputFormat,
  Conversion,
  ALL_FORMATS,
} from 'mediabunny';

/** 保存するファイル名を作る（拡張子を .m4a にする） */
export function outputName(fileName) {
  const dot = fileName.lastIndexOf('.');
  const stem = dot > 0 ? fileName.slice(0, dot) : fileName;
  return `${stem}.m4a`;
}

/**
 * 動画（File / Blob）から音声を取り出し、m4a のバイト列を返す。
 * @param {Blob} file
 * @param {(progress: number) => void} [onProgress] 0〜1 の進み具合
 * @returns {Promise<Uint8Array>}
 */
export async function extractAudio(file, onProgress) {
  // BlobSource はファイルを必要な部分だけ少しずつ読むので、長い動画でもメモリを圧迫しにくい
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });

  try {
    let audioTrack;
    try {
      audioTrack = await input.getPrimaryAudioTrack();
    } catch {
      throw new Error('このファイルは動画として読み込めません。');
    }
    if (!audioTrack) {
      throw new Error('この動画には音声が入っていません。');
    }
    if (audioTrack.codec !== 'aac') {
      // AAC 以外だと作り直しが必要になり、iPhone では遅く失敗しやすいので対象外にする
      throw new Error('この動画の音声形式には対応していません。');
    }

    const output = new Output({
      format: new Mp4OutputFormat(),
      target: new BufferTarget(),
    });

    const conversion = await Conversion.init({
      input,
      output,
      video: { discard: true }, // 映像は捨てる
      audio: (track) => (track === audioTrack ? {} : { discard: true }), // メインの音声1本だけ残す
    });
    if (!conversion.isValid) {
      throw new Error('この動画の音声形式には対応していません。');
    }

    if (onProgress) conversion.onProgress = (p) => onProgress(Math.min(1, Math.max(0, p)));
    await conversion.execute();

    return new Uint8Array(output.target.buffer);
  } finally {
    input.dispose?.();
  }
}
