// ensure_utf8_nobom.js
// Kalite Kapısı 2: Dosya başında UTF-8 BOM (0xEF, 0xBB, 0xBF) varsa otomatik temizler ve LF satır sonunu korur.

'use strict';

const fs = require('fs');

let raw = '';
try {
  raw = fs.readFileSync(0, 'utf8');
} catch (_) {}

if (raw) {
  try {
    const payload = JSON.parse(raw);
    const args = (payload.toolCall && payload.toolCall.args) || {};
    const file = args.TargetFile || args.FilePath || args.AbsolutePath || args.Path;
    if (file && fs.existsSync(file)) {
      const ext = file.split('.').pop().toLowerCase();
      if (['html', 'htm', 'js', 'json', 'css', 'md', 'txt', 'sh'].includes(ext)) {
        const buf = fs.readFileSync(file);
        if (buf.length >= 3 && buf[0] === 0xEF && buf[1] === 0xBB && buf[2] === 0xBF) {
          fs.writeFileSync(file, buf.subarray(3));
        }
      }
    }
  } catch (_) {}
}

process.exit(0);
