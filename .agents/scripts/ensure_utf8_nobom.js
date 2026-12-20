// ensure_utf8_nobom.js
// Kalite Kapısı 2: Dosya başında UTF-8 BOM (0xEF, 0xBB, 0xBF) varsa otomatik temizler ve LF satır sonunu korur.

'use strict';

const fs = require('fs');

function stripBomFile(file) {
  if (!file || !fs.existsSync(file)) return;
  const ext = file.split('.').pop().toLowerCase();
  if (['html', 'htm', 'js', 'json', 'css', 'md', 'txt', 'sh'].includes(ext)) {
    const buf = fs.readFileSync(file);
    if (buf.length >= 3 && buf[0] === 0xEF && buf[1] === 0xBB && buf[2] === 0xBF) {
      fs.writeFileSync(file, buf.subarray(3));
    }
  }
}

if (process.argv.length > 2) {
  for (const arg of process.argv.slice(2)) stripBomFile(arg);
  process.exit(0);
}

let raw = '';
if (!process.stdin.isTTY) {
  try {
    raw = fs.readFileSync(0, 'utf8');
  } catch (_) {}
}

if (raw) {
  try {
    const payload = JSON.parse(raw);
    const args = (payload.toolCall && payload.toolCall.args) || {};
    const file = args.TargetFile || args.FilePath || args.AbsolutePath || args.Path;
    stripBomFile(file);
  } catch (_) {}
}

process.exit(0);
