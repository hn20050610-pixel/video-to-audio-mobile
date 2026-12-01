// 画面の動き: 動画を選ぶ → 音声を取り出す → 保存ボタンを出す
import { extractAudio, outputName } from './extract.js';

const $ = (id) => document.getElementById(id);
const picker = $('picker');
const fileInput = $('file-input');
const fileRow = $('file-row');
const fileNameEl = $('file-name');
const fileSizeEl = $('file-size');
const progressSection = $('progress');
const progressFill = $('progress-fill');
const progressText = $('progress-text');
const statusEl = $('status');
const saveBtn = $('save-btn');
const againBtn = $('again-btn');

let result = null; // { file: File, url: string }

function formatSize(bytes) {
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function setStatus(text, kind) {
  statusEl.textContent = text;
  statusEl.className = `status ${kind || ''}`;
  statusEl.hidden = !text;
}

function setProgress(p) {
  const pct = Math.round(p * 100);
  progressFill.style.width = `${pct}%`;
  progressText.textContent = `${pct}%`;
}

function reset() {
  if (result) URL.revokeObjectURL(result.url);
  result = null;
  fileInput.value = '';
  picker.hidden = false;
  fileRow.hidden = true;
  progressSection.hidden = true;
  saveBtn.hidden = true;
  againBtn.hidden = true;
  setStatus('');
}

async function handleFile(file) {
  reset();
  picker.hidden = true;
  fileRow.hidden = false;
  fileNameEl.textContent = file.name;
  fileSizeEl.textContent = formatSize(file.size);
  progressSection.hidden = false;
  setProgress(0);
  setStatus('音声を取り出しています…', 'running');

  try {
    const bytes = await extractAudio(file, setProgress);
    setProgress(1);
    const name = outputName(file.name);
    const audioFile = new File([bytes], name, { type: 'audio/mp4' });
    result = { file: audioFile, url: URL.createObjectURL(audioFile) };
    setStatus(`完了しました（${formatSize(audioFile.size)}）`, 'done');
    saveBtn.hidden = false;
  } catch (err) {
    progressSection.hidden = true;
    setStatus(err instanceof Error ? err.message : '取り出しに失敗しました。', 'error');
  }
  againBtn.hidden = false;
}

async function save() {
  if (!result) return;
  // iPhone では共有メニューから「"ファイル"に保存」を選べる
  if (navigator.canShare && navigator.canShare({ files: [result.file] })) {
    try {
      await navigator.share({ files: [result.file] });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return; // 共有メニューを閉じただけ
    }
  }
  // 共有できない環境（PCなど）では通常のダウンロード
  const a = document.createElement('a');
  a.href = result.url;
  a.download = result.file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

picker.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => {
  const file = fileInput.files && fileInput.files[0];
  if (file) handleFile(file);
});
saveBtn.addEventListener('click', save);
againBtn.addEventListener('click', reset);
