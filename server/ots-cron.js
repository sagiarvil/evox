'use strict';

/**
 * EVOX OpenTimestamps (OTS) Cron Worker
 * Kuyruktaki (QUEUED) SHA-256 özetlerini public OTS takvim sunucularına gönderir.
 * Kriptografik takvim kanıtı (.ots) doğrulanana kadar durum QUEUED / CALENDAR_STAMPED kalır;
 * asla sahte VERIFIED basılmaz.
 */

const https = require('https');
const fs = require('fs');
const path = require('path');
const { EvidenceStore, appendJsonl } = require('./evidence-store');
const { serverNow } = require('./shared-core');

const OTS_CALENDARS = [
  'https://a.pool.opentimestamps.org/digest',
  'https://b.pool.opentimestamps.org/digest',
  'https://alice.btc.calendar.opentimestamps.org/digest',
];

function postDigest(urlStr, digestBuf, timeoutMs = 10000) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlStr);
    const req = https.request({
      hostname: url.hostname,
      path: url.pathname,
      method: 'POST',
      timeout: timeoutMs,
      headers: {
        'Content-Type': 'application/octet-stream',
        'Content-Length': digestBuf.length,
        'User-Agent': 'EVOX-Evidence-Vault/1.0',
      },
    }, (res) => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => {
        const body = Buffer.concat(chunks);
        if (res.statusCode >= 200 && res.statusCode < 300 && body.length > 0) {
          resolve({ statusCode: res.statusCode, proof: body, calendar: urlStr });
        } else {
          reject(new Error(`HTTP ${res.statusCode} from ${urlStr}`));
        }
      });
    });
    req.on('timeout', () => { req.destroy(new Error(`Timeout ${urlStr}`)); });
    req.on('error', reject);
    req.write(digestBuf);
    req.end();
  });
}

async function stampDigestNow(store, digestSha256, targetType = 'DOSSIER_MANIFEST', meta = {}) {
  const cleanHex = String(digestSha256 || '').trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(cleanHex)) {
    throw new Error('Geçersiz SHA-256 özeti.');
  }
  const otsDir = path.join(store.dataDir, 'ots-proofs');
  fs.mkdirSync(otsDir, { recursive: true, mode: 0o700 });
  const otsPath = path.join(otsDir, `${cleanHex}.ots`);
  const metaPath = path.join(otsDir, `${cleanHex}.json`);

  if (fs.existsSync(otsPath)) {
    const stat = fs.statSync(otsPath);
    let savedMeta = null;
    if (fs.existsSync(metaPath)) {
      try { savedMeta = JSON.parse(fs.readFileSync(metaPath, 'utf8')); } catch {}
    }
    const fallbackTime = new Date(stat.mtimeMs);
    const fallbackTsi = new Date(stat.mtimeMs + 3 * 3600 * 1000).toISOString().replace('Z', '+03:00');
    return {
      calendarReceipt: true,
      cached: true,
      digestSha256: cleanHex,
      calendar: savedMeta?.calendar || OTS_CALENDARS[0],
      stampedAtUtc: savedMeta?.stampedAtUtc || fallbackTime.toISOString(),
      stampedAtTsi: savedMeta?.stampedAtTsi || fallbackTsi,
      otsProofFile: path.basename(otsPath),
      otsProofBytes: stat.size,
    };
  }

  const digestBuf = Buffer.from(cleanHex, 'hex');
  for (const cal of OTS_CALENDARS) {
    try {
      const resp = await postDigest(cal, digestBuf, 4500);
      const now = serverNow();
      fs.writeFileSync(otsPath, resp.proof, { mode: 0o600 });
      const receiptMeta = {
        digestSha256: cleanHex,
        targetType,
        meta,
        calendar: cal,
        stampedAtUtc: now.utc,
        stampedAtTsi: now.tsi,
        otsProofFile: path.basename(otsPath),
        otsProofBytes: resp.proof.length,
      };
      fs.writeFileSync(metaPath, JSON.stringify(receiptMeta, null, 2), { encoding: 'utf8', mode: 0o600 });
      appendJsonl(store.otsQueuePath, {
        id: `OTS-${cleanHex.slice(0, 16)}`,
        ...receiptMeta,
        status: 'CALENDAR_STAMPED',
        isVerified: false,
      });
      store.appendAuditEvent('OTS_CALENDAR_STAMPED', {
        digestSha256: cleanHex,
        targetType,
        orderId: meta?.orderId || null,
        calendar: cal,
        otsProofBytes: resp.proof.length,
      }, 'OTS_GATE');
      return {
        calendarReceipt: true,
        cached: false,
        ...receiptMeta,
      };
    } catch {
      // Sonraki takvim sunucusunu dene
    }
  }

  const queued = store.enqueueOts(cleanHex, targetType, meta);
  return {
    calendarReceipt: false,
    cached: false,
    digestSha256: cleanHex,
    queued,
  };
}

async function processQueuedOts(store) {
  const queue = store.getOtsQueue();
  const seen = new Map();
  for (const item of queue) {
    seen.set(item.digestSha256, item);
  }
  const queuedItems = [...seen.values()].filter(i => !i.otsProof && !i.otsProofFile && i.status !== 'CALENDAR_STAMPED' && i.status !== 'VERIFIED');
  const results = [];

  for (const item of queuedItems.slice(0, 20)) {
    const res = await stampDigestNow(store, item.digestSha256, item.targetType, item.meta);
    if (res.calendarReceipt) {
      results.push({ digestSha256: item.digestSha256, status: 'CALENDAR_STAMPED', calendar: res.calendar });
    } else {
      results.push({ digestSha256: item.digestSha256, status: 'QUEUED_RETRY' });
    }
  }
  return results;
}

if (require.main === module) {
  const store = new EvidenceStore();
  processQueuedOts(store)
    .then(res => {
      console.log(JSON.stringify({ ok: true, count: res.length, results: res }));
    })
    .catch(err => {
      console.error(JSON.stringify({ ok: false, error: err.message }));
      process.exit(1);
    });
}

module.exports = { processQueuedOts, stampDigestNow, OTS_CALENDARS };
