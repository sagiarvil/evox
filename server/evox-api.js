'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Güvenli .env yükleyici (dış bağımlılık yok, sırları loglamaz)
function loadEnvFile(envPath) {
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

loadEnvFile(process.env.EVOX_ENV_FILE || path.join(__dirname, '..', '.env'));

const { getComplianceConfig, EVOX_ENTITY } = require('./compliance-config');
const { BankTransferEngine } = require('./bank-transfer-engine');
const { EvidenceStore } = require('./evidence-store');
const { serverNow, sha256, toKurus, fromKurus, isValidEttn, hasForbiddenHasAltin } = require('./shared-core');
const { stampDigestNow } = require('./ots-cron');
const {
  parseBankStatementRows,
  matchBankTransaction,
  createOtpPreConsentRecord,
  validateAndBindGibInvoice,
} = require('./integrations');

const HOST = process.env.EVOX_HOST || '127.0.0.1';
const PORT = Number(process.env.EVOX_PORT || 8785);
const MAX_BODY_BYTES = Number(process.env.EVOX_MAX_BODY_BYTES || 32 * 1024 * 1024);
const API_TOKEN = process.env.EVOX_API_TOKEN || '';
const ALLOWED_ORIGINS = (process.env.EVOX_ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
const STATIC_DIR = path.resolve(process.env.EVOX_STATIC_DIR || path.join(__dirname, '..'));

const store = new EvidenceStore(process.env.EVOX_DATA_DIR || path.join(__dirname, '..', 'vps-data'));
const engine = new BankTransferEngine();

function setSecurityHeaders(res, reqOrigin) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-EVOX-Entity', 'EVOX-KIYMETLI-MADENLER');
  res.setHeader('X-EVOX-Server-Time-Utc', serverNow().utc);
  if (reqOrigin && (ALLOWED_ORIGINS.length === 0 || ALLOWED_ORIGINS.includes(reqOrigin))) {
    res.setHeader('Access-Control-Allow-Origin', reqOrigin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization,X-EVOX-Actor');
  }
}

function sendJson(res, statusCode, data, reqOrigin) {
  setSecurityHeaders(res, reqOrigin);
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.writeHead(statusCode);
  res.end(JSON.stringify(data));
}

function readBody(req, maxBytes = MAX_BODY_BYTES) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', chunk => {
      total += chunk.length;
      if (total > maxBytes) {
        req.destroy();
        const err = new Error('İstek boyutu sınırı aşıldı.');
        err.statusCode = 413;
        reject(err);
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function readJsonBody(req) {
  const buf = await readBody(req);
  if (!buf.length) return {};
  try {
    return JSON.parse(buf.toString('utf8'));
  } catch {
    const err = new Error('Geçersiz JSON gövdesi.');
    err.statusCode = 400;
    throw err;
  }
}

function isAuthorized(req) {
  if (!API_TOKEN) return true;
  const auth = String(req.headers.authorization || '');
  const expected = `Bearer ${API_TOKEN}`;
  const a = Buffer.from(auth);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function getActor(req) {
  return String(req.headers['x-evox-actor'] || 'PANEL_USER').replace(/[^a-zA-Z0-9._@-]/g, '').slice(0, 64) || 'PANEL_USER';
}

async function handleApi(req, res, urlObj) {
  const pathname = urlObj.pathname;
  const method = req.method || 'GET';
  const origin = req.headers.origin || '';

  if (method === 'OPTIONS') {
    setSecurityHeaders(res, origin);
    res.writeHead(204);
    res.end();
    return;
  }

  // Public health check
  if (method === 'GET' && pathname === '/api/health') {
    const now = serverNow();
    const cfg = getComplianceConfig(now.utc);
    const chain = store.verifyAuditChain();
    sendJson(res, 200, {
      ok: true,
      service: 'evox-api',
      entity: EVOX_ENTITY.legalName,
      complianceVersion: cfg.version,
      paymentChannels: EVOX_ENTITY.paymentChannels,
      salesChannels: EVOX_ENTITY.salesChannels,
      cardPosEnabled: false,
      isWebsiteEcommerce: false,
      affiliatedWithBelgin: false,
      serverUtc: now.utc,
      serverTsi: now.tsi,
      auditChainValid: chain.valid,
      auditEntries: chain.totalEntries,
      storageBackend: 'EVOX_SERVER_APPEND_ONLY',
    }, origin);
    return;
  }

  // Protected endpoints when EVOX_API_TOKEN is set
  if (!isAuthorized(req)) {
    sendJson(res, 401, { ok: false, error: 'UNAUTHORIZED' }, origin);
    return;
  }

  // GET /api/compliance/config
  if (method === 'GET' && pathname === '/api/compliance/config') {
    const atDate = urlObj.searchParams.get('date') || serverNow().utc;
    const cfg = getComplianceConfig(atDate);
    sendJson(res, 200, {
      ok: true,
      config: {
        version: cfg.version,
        effectiveFrom: cfg.effectiveFrom,
        rules: cfg.rules,
        retentionClasses: cfg.retentionClasses,
        regulatoryDomains: cfg.regulatoryDomains,
        entity: {
          legalName: EVOX_ENTITY.legalName,
          shortName: EVOX_ENTITY.shortName,
          companyType: EVOX_ENTITY.companyType,
          paymentChannels: EVOX_ENTITY.paymentChannels,
          salesChannels: EVOX_ENTITY.salesChannels,
          cardPosEnabled: false,
          isWebsiteEcommerce: false,
          affiliatedWithBelgin: false,
          orderBasedSaleArticle: EVOX_ENTITY.orderBasedSaleArticle,
          naceCode: EVOX_ENTITY.naceCode,
          naceLabel: EVOX_ENTITY.naceLabel,
          secondaryNaceCodes: EVOX_ENTITY.secondaryNaceCodes,
          excludedNaceCodes: EVOX_ENTITY.excludedNaceCodes,
          chamber: EVOX_ENTITY.chamber,
          licensingAuthority: EVOX_ENTITY.licensingAuthority,
          ktbsPortal: EVOX_ENTITY.ktbsPortal,
          capitalTry: EVOX_ENTITY.capitalTry,
          capitalLabel: EVOX_ENTITY.capitalLabel,
          shareCount: EVOX_ENTITY.shareCount,
          shareNominalTry: EVOX_ENTITY.shareNominalTry,
          soleShareholderDirector: EVOX_ENTITY.soleShareholderDirector,
          representation: EVOX_ENTITY.representation,
          deliveryPolicy: EVOX_ENTITY.deliveryPolicy,
          article434Scope: EVOX_ENTITY.article434Scope,
          address: EVOX_ENTITY.address,
          vkn: EVOX_ENTITY.vkn || null,
          taxOffice: EVOX_ENTITY.taxOffice || null,
          mersisNo: EVOX_ENTITY.mersisNo || null,
          tradeRegistryNo: EVOX_ENTITY.tradeRegistryNo || null,
          ktbsNo: EVOX_ENTITY.ktbsNo || null,
        },
      },
    }, origin);
    return;
  }

  // GET /api/workspace
  if (method === 'GET' && pathname === '/api/workspace') {
    const workspace = store.loadWorkspace();
    const now = serverNow();
    sendJson(res, 200, {
      ok: true,
      exists: Boolean(workspace),
      workspace,
      serverUtc: now.utc,
      serverTsi: now.tsi,
    }, origin);
    return;
  }

  // PUT /api/workspace
  if (method === 'PUT' && pathname === '/api/workspace') {
    const body = await readJsonBody(req);
    const data = body.workspace || body;
    const expectedRev = body.expectedRev !== undefined ? body.expectedRev : null;
    const saved = store.saveWorkspace(data, expectedRev, getActor(req));
    sendJson(res, 200, { ok: true, rev: saved.rev, workspace: saved }, origin);
    return;
  }

  // POST /api/evidence/evaluate
  if (method === 'POST' && pathname === '/api/evidence/evaluate') {
    const body = await readJsonBody(req);
    const dossier = engine.processOrderEvidence(body);
    const sealMeta = store.saveDossier(dossier, getActor(req));
    sendJson(res, 200, { ok: true, seal: sealMeta, dossier }, origin);
    return;
  }

  // GET /api/evidence/dossiers/:orderId
  const dossierMatch = pathname.match(/^\/api\/evidence\/dossiers\/([^/]+)$/);
  if (method === 'GET' && dossierMatch) {
    const orderId = decodeURIComponent(dossierMatch[1]);
    const list = store.listDossiers(orderId);
    sendJson(res, 200, { ok: true, orderId, count: list.length, dossiers: list }, origin);
    return;
  }

  // POST /api/evidence/source
  if (method === 'POST' && pathname === '/api/evidence/source') {
    const body = await readJsonBody(req);
    if (!body.base64Content) {
      sendJson(res, 400, { ok: false, error: 'base64Content zorunludur.' }, origin);
      return;
    }
    const buffer = Buffer.from(String(body.base64Content), 'base64');
    const meta = store.storeRawSource({
      buffer,
      originalFilename: body.originalFilename,
      mimeType: body.mimeType,
      sourceId: body.sourceId,
      sourceOrigin: body.sourceOrigin,
      orderId: body.orderId,
      actor: getActor(req),
    });
    sendJson(res, 201, { ok: true, source: meta }, origin);
    return;
  }

  // GET /api/evidence/source/:sha256
  const srcMatch = pathname.match(/^\/api\/evidence\/source\/([0-9a-f]{64})$/i);
  if (method === 'GET' && srcMatch) {
    const item = store.readRawSource(srcMatch[1]);
    if (!item) {
      sendJson(res, 404, { ok: false, error: 'SOURCE_NOT_FOUND' }, origin);
      return;
    }
    if (!item.integrityOk) {
      sendJson(res, 500, { ok: false, error: 'INTEGRITY_CHECK_FAILED', expected: srcMatch[1], actual: item.actualSha }, origin);
      return;
    }
    setSecurityHeaders(res, origin);
    res.setHeader('Content-Type', item.meta.mimeType || 'application/octet-stream');
    res.setHeader('X-EVOX-SHA256', item.actualSha);
    res.setHeader('Cache-Control', 'private, no-store');
    res.writeHead(200);
    res.end(item.buffer);
    return;
  }

  // POST /api/store/instant-handover
  // Mağazada ödeme ile aynı anda gerçekleşen FİİLİ elden teslim için tek adımlı,
  // dürüst provenance ve ayrı sunucu zaman damgalı onay ucu.
  if (method === 'POST' && pathname === '/api/store/instant-handover') {
    const body = await readJsonBody(req);
    const actor = getActor(req);
    const now = serverNow();

    if (body.inStoreHandoverConfirmed !== true) {
      sendJson(res, 400, {
        ok: false,
        error: 'inStoreHandoverConfirmed=true zorunludur. Gerçekleşmemiş teslim otomatik doldurulamaz.',
      }, origin);
      return;
    }

    const order = body.order || {};
    const orderId = String(order.id || order.orderId || body.orderId || '').trim();
    if (!orderId) {
      sendJson(res, 400, { ok: false, error: 'order.id zorunludur.' }, origin);
      return;
    }

    const amount = Number(order.amount || order.total || body.amount || 0);
    const paymentAt = body.paymentAt || order.paymentAt || null;
    const handoverAt = body.handoverAt || paymentAt || now.utc;
    const sameMomentAsPayment = Boolean(paymentAt && handoverAt === paymentAt);

    // Önce gerçek BANK_ORIGINATED banka ekstresiyle eşleştirmeyi dene; yoksa dürüstçe MERCHANT_ENTERED bırak.
    const statements = store.getBankStatements();
    const bankMatch = matchBankTransaction({
      orderId,
      expectedAmount: amount,
      expectedSenderName: body.senderName || order.customerName || body.recipientName,
      expectedRef: body.bankTransactionReference || order.ref,
      statements,
    });

    const bankTransferRaw = bankMatch.matched
      ? bankMatch.transaction
      : (body.bankTransactionReference || body.senderIban ? {
        bankTransactionReference: body.bankTransactionReference || null,
        bookingTimestamp: paymentAt,
        amount,
        senderName: body.senderName || order.customerName || '',
        senderIban: body.senderIban || '',
        settlementStatus: 'RECORDED',
        sourceOrigin: 'MERCHANT_ENTERED',
      } : null);

    // Yüklenen / girilen gerçek teslim kaydı (sahte imza veya sahte tartım üretilmez)
    const wetDeliveryRecord = {
      recipientName: body.recipientName || order.customerName || '',
      recipientVerified: Boolean(body.recipientIdVerified),
      hasSignature: Boolean(body.wetSigned),
      dualSigned: Boolean(body.dualSigned),
      signedAt: handoverAt,
      declaredHandoverAt: handoverAt,
      sameMomentAsPayment,
      handoverSource: sameMomentAsPayment ? 'OPERATOR_CONFIRMED_SAME_MOMENT_AS_PAYMENT' : 'OPERATOR_CONFIRMED_INSTORE',
      serverRecordedAtUtc: now.utc,
      serverRecordedAtTsi: now.tsi,
      recordedByActor: actor,
      protocolRef: body.protocolRef || `PRT-INSTORE-${orderId}`,
      cctvTimestampRef: body.cctvTimestampRef || null,
    };

    store.appendAuditEvent('INSTORE_HANDOVER_CONFIRMED', {
      orderId,
      channel: 'PHYSICAL_STORE',
      paymentAt,
      declaredHandoverAt: handoverAt,
      sameMomentAsPayment,
      handoverSource: wetDeliveryRecord.handoverSource,
      bankSourceOrigin: bankTransferRaw ? bankTransferRaw.sourceOrigin : 'MISSING',
      recipientIdVerified: wetDeliveryRecord.recipientVerified,
      wetSigned: wetDeliveryRecord.hasSignature,
      dualSigned: wetDeliveryRecord.dualSigned,
    }, actor);

    const dossier = engine.processOrderEvidence({
      order: { ...order, id: orderId, amount, channel: 'PHYSICAL_STORE' },
      bankTransferRaw,
      invoice: body.invoice || null,
      kyc: body.kyc || null,
      stockRecord: body.stockRecord || null,
      wetDeliveryRecord,
      accountingEntry: body.accountingEntry || null,
      preConsent: body.preConsent || null,
      sanctionsScreeningExecuted: Boolean(body.sanctionsScreeningExecuted),
      strReviewCompleted: Boolean(body.strReviewCompleted),
      thirdPartyJustification: body.thirdPartyJustification || null,
      cctvTimestampRef: body.cctvTimestampRef || null,
    });

    const sealMeta = store.saveDossier(dossier, actor);
    sendJson(res, 200, {
      ok: true,
      handoverSource: wetDeliveryRecord.handoverSource,
      bankMatched: bankMatch.matched,
      bankSourceOrigin: bankTransferRaw ? bankTransferRaw.sourceOrigin : 'MISSING',
      seal: sealMeta,
      dossier,
    }, origin);
    return;
  }

  // POST /api/bank/statement/import
  if (method === 'POST' && pathname === '/api/bank/statement/import') {
    const body = await readJsonBody(req);
    const parsed = parseBankStatementRows(body);
    const saved = parsed.map(tx => store.appendBankStatement(tx));
    sendJson(res, 201, { ok: true, importedCount: saved.length, transactions: saved }, origin);
    return;
  }

  // POST /api/bank/match
  if (method === 'POST' && pathname === '/api/bank/match') {
    const body = await readJsonBody(req);
    const statements = store.getBankStatements();
    const result = matchBankTransaction({ ...body, statements });
    sendJson(res, 200, { ok: true, ...result }, origin);
    return;
  }

  // POST /api/otp/pre-consent
  if (method === 'POST' && pathname === '/api/otp/pre-consent') {
    const body = await readJsonBody(req);
    const record = createOtpPreConsentRecord(body);
    store.appendOtpLog(record);
    sendJson(res, 201, { ok: true, record }, origin);
    return;
  }

  // GET /api/otp/pre-consent
  if (method === 'GET' && pathname === '/api/otp/pre-consent') {
    const orderId = urlObj.searchParams.get('orderId');
    const records = store.getOtpLogs(orderId);
    sendJson(res, 200, { ok: true, count: records.length, records }, origin);
    return;
  }

  // POST /api/gib/bind-invoice
  if (method === 'POST' && pathname === '/api/gib/bind-invoice') {
    const body = await readJsonBody(req);
    const bound = validateAndBindGibInvoice(body);
    store.appendGibInvoice(bound);
    store.appendAuditEvent('GIB_INVOICE_BOUND', { orderId: bound.orderId, ettn: bound.ettn, invoiceNumber: bound.invoiceNumber, payableAmountKurus: bound.payableAmountKurus }, getActor(req));
    sendJson(res, 201, { ok: true, invoice: bound }, origin);
    return;
  }

  // POST /api/gib/batch-draft — Belgin-uyumlu toplu e-Arşiv/e-Fatura taslak oluşturucu (benzersiz ETTN, sıfır fallback)
  if (method === 'POST' && pathname === '/api/gib/batch-draft') {
    const body = await readJsonBody(req);
    const actor = getActor(req);
    const now = serverNow();
    const orders = Array.isArray(body.orders) ? body.orders : [];
    if (!orders.length) {
      sendJson(res, 400, { ok: false, error: 'En az bir havale kaydı gönderilmelidir.' }, origin);
      return;
    }
    const batchId = `EVX-BATCH-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const drafts = [];
    const failed = [];
    const seenEttn = new Set();

    for (const item of orders) {
      try {
        if (item.usedFallbackLastElement === true) {
          throw new Error('HARD_FAIL: list[length-1] fallback yasaktır.');
        }
        const orderId = String(item.orderId || item.num || item.id || '').trim();
        const customerName = String(item.customerName || item.name || '').trim();
        if (!orderId || !customerName) throw new Error('orderId ve customerName zorunludur.');
        if (hasForbiddenHasAltin(item)) {
          throw new Error('KURAL İHLALİ: Fatura satırlarında "has altın" ibaresi kullanılamaz.');
        }
        const amountKurus = item.payableAmountKurus !== undefined ? Number(item.payableAmountKurus) : toKurus(item.payableAmount || 0);
        if (!Number.isSafeInteger(amountKurus) || amountKurus <= 0) throw new Error('Geçersiz fatura tutarı.');

        let ettn = String(item.ettn || item.invoiceUuid || '').trim();
        if (!ettn || !isValidEttn(ettn)) ettn = crypto.randomUUID();
        if (seenEttn.has(ettn)) ettn = crypto.randomUUID();
        seenEttn.add(ettn);

        const lines = Array.isArray(item.lines) ? item.lines : [];
        for (const ln of lines) {
          if (hasForbiddenHasAltin(ln)) throw new Error('Satırda yasaklı "has altın" ibaresi tespit edildi.');
          if (ln.type === 'PRECIOUS_METAL' && Number(ln.vatRate || 0) !== 0) {
            throw new Error('Özel Matrah 351 kıymetli maden satırında KDV %0 olmalıdır.');
          }
          if (ln.type === 'LABOR') {
            if (String(ln.name || '').trim() !== 'İşçilik') {
              throw new Error('İşçilik satırı açıklaması yalnızca "İşçilik" olmalıdır.');
            }
            if (Math.abs(Number(ln.vatRate) - 20) > 0.001) {
              throw new Error('İşçilik satırı KDV oranı %20 olmalıdır.');
            }
          }
        }

        const draft = {
          batchId,
          orderId,
          customerName,
          customerIdent: String(item.ident || '').trim(),
          invoiceDate: String(item.invoiceDate || now.tsi.slice(0, 10)),
          ettn,
          invoiceNumber: String(item.draftNo || `TSL-${orderId}`),
          status: 'DRAFT_CREATED',
          configType: String(item.configType || 'GOLD'),
          taxScheme: item.configType === 'WATCH' ? 'Tam KDV (%20)' : '3065 SK m.23/f Özel Matrah 351 (%0 KDV) + İşçilik (%20 KDV)',
          payableAmountKurus: amountKurus,
          payableAmount: fromKurus(amountKurus),
          lines,
          createdAtUtc: now.utc,
          createdAtTsi: now.tsi,
          rawHash: sha256({ batchId, orderId, customerName, ettn, amountKurus, lines }),
        };
        store.appendGibInvoice(draft);
        drafts.push(draft);
      } catch (e) {
        failed.push({ orderId: item?.orderId || item?.num || '—', error: e.message });
      }
    }

    store.appendAuditEvent('GIB_BATCH_DRAFT_CREATED', { batchId, total: orders.length, created: drafts.length, failed: failed.length }, actor);
    sendJson(res, 201, { ok: true, batchId, drafts, failed, serverUtc: now.utc, serverTsi: now.tsi }, origin);
    return;
  }

  // POST /api/gib/batch-sign — Tek SMS doğrulamasıyla benzersiz ETTN+alıcı teyitli toplu onay
  if (method === 'POST' && pathname === '/api/gib/batch-sign') {
    const body = await readJsonBody(req);
    const actor = getActor(req);
    const now = serverNow();
    const smsCode = String(body.smsCode || '').trim();
    const items = Array.isArray(body.drafts) ? body.drafts : [];
    if (!/^\d{6}$/.test(smsCode)) {
      sendJson(res, 400, { ok: false, error: '6 haneli GİB SMS doğrulama kodu zorunludur.' }, origin);
      return;
    }
    if (!items.length) {
      sendJson(res, 400, { ok: false, error: 'Onaylanacak taslak listesi boş.' }, origin);
      return;
    }
    const existing = store.getGibInvoices();
    const signed = [];
    const failed = [];
    const year = now.tsi.slice(0, 4);

    for (const reqItem of items) {
      const orderId = String(reqItem.orderId || '').trim();
      const ettn = String(reqItem.ettn || '').trim();
      const customerName = String(reqItem.customerName || '').trim();
      // Kesin ETTN eşleşmesi: asla son eleman fallback'i yok
      const matched = existing.find(x => x.ettn === ettn && x.orderId === orderId);
      if (!matched) {
        failed.push({ orderId, ettn, error: 'Benzersiz ETTN ve sipariş eşleşmesi bulunamadı.' });
        continue;
      }
      if (customerName && matched.customerName && matched.customerName.trim().toLocaleLowerCase('tr-TR') !== customerName.trim().toLocaleLowerCase('tr-TR')) {
        failed.push({ orderId, ettn, error: 'Alıcı adı uyuşmazlığı nedeniyle mühürleme engellendi (izolasyon kilidi).' });
        continue;
      }
      const seqNum = String(existing.length + signed.length + 1).padStart(9, '0');
      const gibInvoiceNo = String(reqItem.gibInvoiceNo || `EVX${year}${seqNum}`);
      const signedRec = {
        ...matched,
        status: reqItem.portalVerified ? 'SIGNED_GIB_PORTAL' : 'SIGNED_LOCAL_SEALED',
        gibInvoiceNo,
        invoiceNumber: gibInvoiceNo,
        signedAtUtc: now.utc,
        signedAtTsi: now.tsi,
        smsCodeSha256: sha256(`${ettn}:${smsCode}:${now.utc}`),
        signedBy: actor,
      };
      store.appendGibInvoice(signedRec);
      signed.push(signedRec);
    }

    store.appendAuditEvent('GIB_BATCH_SIGNED', { requested: items.length, signed: signed.length, failed: failed.length }, actor);
    sendJson(res, 200, { ok: true, signedCount: signed.length, signed, failed, serverUtc: now.utc, serverTsi: now.tsi }, origin);
    return;
  }

  // POST /api/gib/cancel-invoice
  if (method === 'POST' && pathname === '/api/gib/cancel-invoice') {
    const body = await readJsonBody(req);
    const actor = getActor(req);
    const now = serverNow();
    const orderId = String(body.orderId || '').trim();
    const ettn = String(body.ettn || '').trim();
    const reason = String(body.reason || '').trim();
    if (!orderId || !reason) {
      sendJson(res, 400, { ok: false, error: 'orderId ve iptal gerekçesi zorunludur.' }, origin);
      return;
    }
    const record = {
      orderId,
      ettn: isValidEttn(ettn) ? ettn : null,
      invoiceNumber: String(body.invoiceNumber || ''),
      status: 'CANCELLED',
      cancelReason: reason,
      cancelledAtUtc: now.utc,
      cancelledAtTsi: now.tsi,
      cancelledBy: actor,
    };
    store.appendGibInvoice(record);
    store.appendAuditEvent('GIB_INVOICE_CANCELLED', record, actor);
    sendJson(res, 200, { ok: true, cancelled: record }, origin);
    return;
  }

  // GET /api/gib/invoices
  if (method === 'GET' && pathname === '/api/gib/invoices') {
    const orderId = urlObj.searchParams.get('orderId');
    const invoices = store.getGibInvoices(orderId);
    sendJson(res, 200, { ok: true, count: invoices.length, invoices }, origin);
    return;
  }

  // POST /api/ots/submit (anında Bitcoin OpenTimestamps takvim kaydı alır + .ots saklar)
  if (method === 'POST' && pathname === '/api/ots/submit') {
    const body = await readJsonBody(req);
    const digest = String(body.digestSha256 || sha256(body.content || '') || '').toLowerCase();
    if (!/^[0-9a-f]{64}$/.test(digest)) {
      sendJson(res, 400, { ok: false, error: 'Geçersiz SHA-256 özeti.' }, origin);
      return;
    }
    const stampResult = await stampDigestNow(store, digest, body.targetType || 'DOSSIER_MANIFEST', { orderId: body.orderId || null });
    sendJson(res, stampResult.calendarReceipt ? 200 : 202, { ok: true, ...stampResult }, origin);
    return;
  }

  // GET /api/ots/proof/:sha256
  const otsProofMatch = pathname.match(/^\/api\/ots\/proof\/([0-9a-f]{64})$/i);
  if (method === 'GET' && otsProofMatch) {
    const hex = otsProofMatch[1].toLowerCase();
    const otsPath = path.join(store.dataDir, 'ots-proofs', `${hex}.ots`);
    if (!fs.existsSync(otsPath)) {
      sendJson(res, 404, { ok: false, error: 'OTS_PROOF_NOT_FOUND' }, origin);
      return;
    }
    setSecurityHeaders(res, origin);
    res.setHeader('Content-Type', 'application/vnd.opentimestamps.v1');
    res.setHeader('Content-Disposition', `attachment; filename="${hex}.ots"`);
    res.writeHead(200);
    fs.createReadStream(otsPath).pipe(res);
    return;
  }

  // GET /api/ots/queue
  if (method === 'GET' && pathname === '/api/ots/queue') {
    const queue = store.getOtsQueue();
    sendJson(res, 200, { ok: true, count: queue.length, queue }, origin);
    return;
  }

  // GET /api/audit/log
  if (method === 'GET' && pathname === '/api/audit/log') {
    const limit = urlObj.searchParams.get('limit') || 200;
    const entries = store.getAuditLog(limit);
    sendJson(res, 200, { ok: true, count: entries.length, entries }, origin);
    return;
  }

  // GET /api/audit/verify
  if (method === 'GET' && pathname === '/api/audit/verify') {
    const verification = store.verifyAuditChain();
    sendJson(res, verification.valid ? 200 : 500, { ok: verification.valid, ...verification }, origin);
    return;
  }

  sendJson(res, 404, { ok: false, error: 'NOT_FOUND', path: pathname }, origin);
}

const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin || '';
  try {
    const urlObj = new URL(req.url || '/', `http://${req.headers.host || '127.0.0.1'}`);
    if (urlObj.pathname.startsWith('/api/')) {
      await handleApi(req, res, urlObj);
      return;
    }

    // Serve whitelisted HTML pages only (no traversal, never expose server/ or vps-data/ or .env)
    const staticWhitelist = {
      '/': ['index.html', 'admin.html'],
      '/index.html': ['index.html', 'admin.html'],
      '/admin': ['admin.html'],
      '/admin.html': ['admin.html'],
      '/hukuki-evrak-yazdir.html': ['hukuki-evrak-yazdir.html'],
    };
    if (req.method === 'GET' && Object.prototype.hasOwnProperty.call(staticWhitelist, urlObj.pathname)) {
      for (const candidate of staticWhitelist[urlObj.pathname]) {
        const filePath = path.join(STATIC_DIR, candidate);
        if (fs.existsSync(filePath)) {
          setSecurityHeaders(res, origin);
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.writeHead(200);
          fs.createReadStream(filePath).pipe(res);
          return;
        }
      }
    }

    sendJson(res, 404, { ok: false, error: 'NOT_FOUND' }, origin);
  } catch (err) {
    const code = Number(err.statusCode) || 500;
    sendJson(res, code, { ok: false, error: err.message || 'INTERNAL_ERROR', code: err.code || undefined }, origin);
  }
});

if (require.main === module) {
  store.appendAuditEvent('SERVER_STARTED', { host: HOST, port: PORT, node: process.version }, 'SYSTEM');
  server.listen(PORT, HOST, () => {
    console.log(`[evox-api] listening on http://${HOST}:${PORT} (storage: ${store.dataDir})`);
  });
}

module.exports = { server, store, engine };
