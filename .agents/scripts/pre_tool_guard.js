// pre_tool_guard.js
// EVOX PreToolUse Güvenlik ve İzolasyon Kapısı
// Her dosya yazma ve düzenleme aracından önce otomatik çalışır.

'use strict';

const fs = require('fs');

let raw = '';
try {
  raw = fs.readFileSync(0, 'utf8');
} catch (_) {}

if (!raw) {
  process.exit(0);
}

try {
  const payload = JSON.parse(raw);
  const toolCall = payload.toolCall || {};
  const args = toolCall.args || {};
  const targetFile = String(args.TargetFile || args.FilePath || args.AbsolutePath || args.Path || '');
  const lower = targetFile.toLowerCase();

  // 1. Çapraz Proje İzolasyonu: EVOX ajanı Belgin dizinlerine ASLA dokunamaz
  if (lower.includes('/projects/belgin')) {
    console.error('İZOLASYON ENGELİ: EVOX projesi bağımsızdır; Belgin dizinlerine yazma kesinlikle yasaktır.');
    process.exit(1);
  }

  // 2. Korumalı Çekirdek ve Sır Dosyaları Kontrolü
  const SENSITIVE_CORE = ['.env', 'audit_chain.jsonl', 'ots_queue.json', 'package-lock.json'];
  for (const s of SENSITIVE_CORE) {
    if (lower.endsWith('/' + s) || lower === s) {
      console.error('GÜVENLİK ENGELİ: ' + s + ' dosyasına doğrudan yazma yetkiniz kısıtlanmıştır.');
      process.exit(1);
    }
  }
} catch (_) {}

process.exit(0);
