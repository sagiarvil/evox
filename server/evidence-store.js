'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { serverNow, sha256 } = require('./shared-core');

const DEFAULT_DATA_DIR = process.env.EVOX_DATA_DIR || path.join(__dirname, '..', 'vps-data');

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true, mode: 0o700 });
  }
}

function appendJsonl(filePath, record) {
  ensureDir(path.dirname(filePath));
  const line = JSON.stringify(record) + '\n';
  fs.appendFileSync(filePath, line, { encoding: 'utf8', mode: 0o600 });
}

function readJsonl(filePath) {
  if (!fs.existsSync(filePath)) return [];
  const raw = fs.readFileSync(filePath, 'utf8');
  return raw
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean)
    .map(l => {
      try { return JSON.parse(l); } catch { return null; }
    })
    .filter(Boolean);
}

class EvidenceStore {
  constructor(dataDir = DEFAULT_DATA_DIR) {
    this.dataDir = path.resolve(dataDir);
    this.sourcesDir = path.join(this.dataDir, 'sources');
    this.dossiersDir = path.join(this.dataDir, 'dossiers');
    this.auditLogPath = path.join(this.dataDir, 'audit-log.jsonl');
    this.workspacePath = path.join(this.dataDir, 'workspace.json');
    this.bankStatementsPath = path.join(this.dataDir, 'bank-statements.jsonl');
    this.otpLogPath = path.join(this.dataDir, 'otp-log.jsonl');
    this.gibInvoicesPath = path.join(this.dataDir, 'gib-invoices.jsonl');
    this.otsQueuePath = path.join(this.dataDir, 'ots-queue.jsonl');

    ensureDir(this.dataDir);
    ensureDir(this.sourcesDir);
    ensureDir(this.dossiersDir);
  }

  getLastAuditHash() {
    const entries = readJsonl(this.auditLogPath);
    if (entries.length === 0) return '0'.repeat(64);
    return entries[entries.length - 1].entryHash || '0'.repeat(64);
  }

  /**
   * Değiştirilemez (append-only) ve SHA-256 zincirli sunucu zamanlı olay kaydı
   */
  appendAuditEvent(eventType, payload = {}, actor = 'SYSTEM') {
    const now = serverNow();
    const prevHash = this.getLastAuditHash();
    const core = {
      id: `AUD-${crypto.randomUUID()}`,
      eventType,
      actor,
      serverUtc: now.utc,
      serverTsi: now.tsi,
      prevHash,
      payload,
    };
    const entryHash = sha256(core);
    const entry = { ...core, entryHash };
    appendJsonl(this.auditLogPath, entry);
    return entry;
  }

  verifyAuditChain() {
    const entries = readJsonl(this.auditLogPath);
    let expectedPrev = '0'.repeat(64);
    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      if (entry.prevHash !== expectedPrev) {
        return {
          valid: false,
          brokenAtIndex: i,
          entryId: entry.id,
          reason: `PREV_HASH_MISMATCH at index ${i}`,
          totalEntries: entries.length,
        };
      }
      const { entryHash, ...core } = entry;
      const computed = sha256(core);
      if (computed !== entryHash) {
        return {
          valid: false,
          brokenAtIndex: i,
          entryId: entry.id,
          reason: `ENTRY_HASH_MISMATCH at index ${i}`,
          totalEntries: entries.length,
        };
      }
      expectedPrev = entryHash;
    }
    return {
      valid: true,
      totalEntries: entries.length,
      headHash: expectedPrev,
    };
  }

  getAuditLog(limit = 200) {
    const entries = readJsonl(this.auditLogPath);
    const safeLimit = Math.max(1, Math.min(1000, Number(limit) || 200));
    return entries.slice(-safeLimit);
  }

  /**
   * Atomik çalışma alanı okuma / yazma (optimistic concurrency via rev)
   */
  loadWorkspace() {
    if (!fs.existsSync(this.workspacePath)) return null;
    try {
      return JSON.parse(fs.readFileSync(this.workspacePath, 'utf8'));
    } catch {
      return null;
    }
  }

  saveWorkspace(data, expectedRev = null, actor = 'PANEL_USER') {
    const current = this.loadWorkspace();
    const currentRev = current ? Number(current.rev || 0) : null;
    if (expectedRev !== null && currentRev !== null && Number(expectedRev) !== currentRev) {
      const err = new Error('Çalışma alanı başka bir oturumda güncellendi. Sayfayı yenileyin.');
      err.code = 'REV_CONFLICT';
      err.statusCode = 409;
      throw err;
    }
    const now = serverNow();
    const nextRev = currentRev !== null ? currentRev + 1 : Number(data.rev ?? 0);
    const snapshot = {
      ...data,
      rev: nextRev,
      _serverSavedAtUtc: now.utc,
      _serverSavedAtTsi: now.tsi,
      _storageBackend: 'EVOX_SERVER_APPEND_ONLY',
    };
    const tmpPath = `${this.workspacePath}.tmp.${process.pid}.${Date.now()}`;
    fs.writeFileSync(tmpPath, JSON.stringify(snapshot, null, 2), { encoding: 'utf8', mode: 0o600 });
    fs.renameSync(tmpPath, this.workspacePath);

    this.appendAuditEvent('WORKSPACE_COMMIT', {
      rev: nextRev,
      rowsCount: Array.isArray(snapshot.rows) ? snapshot.rows.length : 0,
      snapshotSha256: sha256(snapshot),
    }, actor);

    return snapshot;
  }

  /**
   * Ham kaynak evrakı (SOURCE-E01..E11) gerçek baytlarıyla kilitli kasada sakla
   */
  storeRawSource({ buffer, originalFilename, mimeType, sourceId, sourceOrigin, orderId, actor = 'SYSTEM' }) {
    if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
      throw new Error('Boş dosya yüklenemez.');
    }
    const fileSha = sha256(buffer);
    const binPath = path.join(this.sourcesDir, `${fileSha}.bin`);
    const metaPath = path.join(this.sourcesDir, `${fileSha}.json`);
    const now = serverNow();

    if (!fs.existsSync(binPath)) {
      fs.writeFileSync(binPath, buffer, { mode: 0o600 });
    }
    const meta = {
      sourceId: sourceId || 'SOURCE-E01',
      sha256: fileSha,
      sizeBytes: buffer.length,
      originalFilename: String(originalFilename || 'source.bin').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 140),
      mimeType: String(mimeType || 'application/octet-stream'),
      sourceOrigin: sourceOrigin || 'MERCHANT_ENTERED',
      orderId: orderId || null,
      ingestedAtUtc: now.utc,
      ingestedAtTsi: now.tsi,
      vaultRef: `vault://evox/sources/${fileSha}`,
    };
    if (!fs.existsSync(metaPath)) {
      fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2), { encoding: 'utf8', mode: 0o600 });
    }

    this.appendAuditEvent('SOURCE_INGESTED', meta, actor);
    this.enqueueOts(fileSha, 'SOURCE_FILE', { sourceId: meta.sourceId, orderId: meta.orderId });
    return meta;
  }

  readRawSource(fileSha) {
    if (!/^[0-9a-f]{64}$/i.test(String(fileSha || ''))) {
      return null;
    }
    const binPath = path.join(this.sourcesDir, `${fileSha}.bin`);
    const metaPath = path.join(this.sourcesDir, `${fileSha}.json`);
    if (!fs.existsSync(binPath) || !fs.existsSync(metaPath)) return null;
    const buffer = fs.readFileSync(binPath);
    const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
    const actualSha = sha256(buffer);
    return { buffer, meta, integrityOk: actualSha === fileSha.toLowerCase(), actualSha };
  }

  /**
   * Üretilen kanonik delil dosyasını değiştirilemez sürüm olarak kaydet
   */
  saveDossier(dossier, actor = 'SYSTEM') {
    const safeOrderId = String(dossier.orderId || 'unknown').replace(/[^a-zA-Z0-9._-]/g, '_');
    const orderDir = path.join(this.dossiersDir, safeOrderId);
    ensureDir(orderDir);
    const existing = fs.readdirSync(orderDir).filter(f => f.endsWith('.json')).sort();
    const version = existing.length + 1;
    const fileName = `v${String(version).padStart(4, '0')}_${dossier.manifestRootSha256.slice(0, 12)}.json`;
    const filePath = path.join(orderDir, fileName);
    const record = { version, savedAtUtc: serverNow().utc, dossier };
    fs.writeFileSync(filePath, JSON.stringify(record, null, 2), { encoding: 'utf8', mode: 0o600 });

    this.appendAuditEvent('DOSSIER_SEALED', {
      orderId: dossier.orderId,
      version,
      manifestRootSha256: dossier.manifestRootSha256,
      state: dossier.state,
      timestampStatus: dossier.timestampStatus,
    }, actor);

    this.enqueueOts(dossier.manifestRootSha256, 'DOSSIER_MANIFEST', { orderId: dossier.orderId, version });
    return { version, fileName, manifestRootSha256: dossier.manifestRootSha256 };
  }

  listDossiers(orderId) {
    const safeOrderId = String(orderId || '').replace(/[^a-zA-Z0-9._-]/g, '_');
    const orderDir = path.join(this.dossiersDir, safeOrderId);
    if (!fs.existsSync(orderDir)) return [];
    return fs.readdirSync(orderDir)
      .filter(f => f.endsWith('.json'))
      .sort()
      .map(f => JSON.parse(fs.readFileSync(path.join(orderDir, f), 'utf8')));
  }

  appendBankStatement(tx) {
    appendJsonl(this.bankStatementsPath, tx);
    this.appendAuditEvent('BANK_STATEMENT_IMPORTED', {
      bankTransactionReference: tx.bankTransactionReference,
      amountKurus: tx.amountKurus,
      sourceOrigin: tx.sourceOrigin,
    }, 'BANK_SYNC');
    return tx;
  }

  getBankStatements() {
    return readJsonl(this.bankStatementsPath);
  }

  appendOtpLog(entry) {
    appendJsonl(this.otpLogPath, entry);
    this.appendAuditEvent('OTP_PRE_CONSENT_LOGGED', {
      otpLogId: entry.otpLogId,
      orderId: entry.orderId,
      channel: entry.channel,
      docHashes: entry.docHashes,
    }, 'OTP_GATE');
    return entry;
  }

  getOtpLogs(orderId = null) {
    const all = readJsonl(this.otpLogPath);
    return orderId ? all.filter(e => e.orderId === orderId) : all;
  }

  appendGibInvoice(entry) {
    appendJsonl(this.gibInvoicesPath, entry);
    this.appendAuditEvent('GIB_INVOICE_BOUND', {
      orderId: entry.orderId,
      ettn: entry.ettn,
      invoiceNumber: entry.invoiceNumber,
      payableAmountKurus: entry.payableAmountKurus,
    }, 'GIB_GATE');
    return entry;
  }

  getGibInvoices(orderId = null) {
    const all = readJsonl(this.gibInvoicesPath);
    return orderId ? all.filter(e => e.orderId === orderId) : all;
  }

  /**
   * OpenTimestamps kuyruğu — doğrulanana kadar ASLA VERIFIED basılmaz!
   */
  enqueueOts(digestSha256, targetType, meta = {}) {
    const now = serverNow();
    const item = {
      id: `OTS-${crypto.randomUUID()}`,
      digestSha256,
      targetType,
      meta,
      status: 'PENDING',
      isVerified: false,
      queuedAtUtc: now.utc,
      queuedAtTsi: now.tsi,
      otsProof: null,
      anchoredAt: null,
    };
    appendJsonl(this.otsQueuePath, item);
    return item;
  }

  getOtsQueue() {
    return readJsonl(this.otsQueuePath);
  }
}

module.exports = {
  EvidenceStore,
  readJsonl,
  appendJsonl,
  DEFAULT_DATA_DIR,
};
