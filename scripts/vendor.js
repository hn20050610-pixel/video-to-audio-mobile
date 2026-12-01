// Mediabunny のブラウザ用ファイルを vendor/ にコピーするスクリプト。
// 外部CDNに頼らず、アプリと一緒にライブラリを置くために使う。 `npm run vendor`
import { copyFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'node_modules', 'mediabunny', 'dist', 'bundles', 'mediabunny.min.mjs');
const destDir = join(root, 'vendor');

mkdirSync(destDir, { recursive: true });
copyFileSync(src, join(destDir, 'mediabunny.mjs'));
console.log('コピー完了: vendor/mediabunny.mjs');
