'use strict';

/**
 * EVOX OpenTimestamps (OTS) Cron Worker
 * Bekleyen (PENDING) SHA-256 özetlerini public OTS takvim sunucularına gönderir.
 * Kriptografik takvim kanıtı (.ots) doğrulanana kadar durum KESİNLİKLE PENDING kalır;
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

async function processPendingOts(store) {
  const queue = store.getOtsQueue();
  const seen = new Map();
  for (const item of queue) {
    seen.set(item.digestSha256, item);
  }
  const pending = [...seen.values()].filter(i => i.status === 'PENDING' && !i.otsProof);
  const results = [];

  for (const item of pending.slice(0, 20)) {
    const digestBuf = Buffer.from(item.digestSha256, 'hex');
    let submitted = false;
    for (const cal of OTS_CALENDARS) {
      try {
        const resp = await postDigest(cal, digestBuf);
        const otsDir = path.join(store.dataDir, 'ots-proofs');
        fs.mkdirSync(otsDir, { recursive: true, mode: 0o700 });
        const otsPath = path.join(otsDir, `${item.digestSha256}.ots`);
        fs.writeFileSync(otsPath, resp.proof, { mode: 0o600 });
        const updated = {
          ...item,
          status: 'PENDING', // Takvim yanıtı alındı; Bitcoin blok onayı doğrulanana kadar PENDING kalır!
          isVerified: false,
          calendarSubmitted: cal,
          calendarSubmittedAtUtc: serverNow().utc,
          otsProofFile: path.basename(otsPath),
          otsProofBytes: resp.proof.length,
        };
        appendJsonl(store.otsQueuePath, updated);
        results.push({ digestSha256: item.digestSha256, status: 'PENDING_SUBMITTED', calendar: cal });
        submitted = true;
        break;
      } catch {
        // Sonraki takvim sunucusunu dene
      }
    }
    if (!submitted) {
      results.push({ digestSha256: item.digestSha256, status: 'PENDING_RETRY' });
    }
  }
  return results;
}

if (require.main === module) {
  const store = new EvidenceStore();
  processPendingOts(store)
    .then(res => {
      console.log(JSON.stringify({ ok: true, count: res.length, results: res }));
    })
    .catch(err => {
      console.error(JSON.stringify({ ok: false, error: err.message }));
      process.exit(1);
    });
}

module.exports = { processPendingOts, OTS_CALENDARS };
