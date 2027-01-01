'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');

const { getComplianceConfig, EVOX_ENTITY } = require('../compliance-config');
const {
  maskTCKN,
  maskIBAN,
  maskName,
  isValidTCKN,
  isValidVKN,
  toKurus,
  INVOICE_ENGINE,
  HASH_AND_TIMESTAMP_ENGINE,
  hasForbiddenHasAltin,
} = require('../shared-core');
const { BankTransferEngine } = require('../bank-transfer-engine');
const { EvidenceStore } = require('../evidence-store');
const {
  parseBankStatementRows,
  matchBankTransaction,
  createOtpPreConsentRecord,
  validateAndBindGibInvoice,
} = require('../integrations');

test('Compliance config resolves versioned thresholds correctly (2023.01-v1 vs 2026.11-v3.0)', () => {
  const oldCfg = getComplianceConfig('2026-10-06T12:00:00.000Z');
  assert.equal(oldCfg.version, '2023.01-v1');
  assert.equal(oldCfg.rules.MASAK_KYC_THRESHOLD, 185000);

  const v3Cfg = getComplianceConfig('2026-10-07T00:00:00.000Z');
  assert.equal(v3Cfg.version, '2026.11-v3.0');
  assert.equal(v3Cfg.rules.INTERNAL_SECURITY_STORE_DELIVERY_THRESHOLD, 12000);
  assert.equal(v3Cfg.rules.EFT_TRANSFER_MASAK_THRESHOLD, 30000);
  assert.equal(v3Cfg.rules.MASAK_KYC_THRESHOLD, 370000);
  assert.equal(v3Cfg.rules.MASAK_ENHANCED_DUE_DILIGENCE_THRESHOLD, 500000);
  assert.equal(v3Cfg.rules.DISTANCE_SALES_RETENTION_YEARS, 3);
  assert.equal(v3Cfg.rules.VUK_RETENTION_YEARS, 5);
  assert.equal(v3Cfg.rules.MASAK_RETENTION_YEARS, 8);
  assert.equal(v3Cfg.rules.TTK_RETENTION_YEARS, 10);
  assert.equal(v3Cfg.rules.CCTV_MAX_DAYS, 90);
  assert.equal(v3Cfg.rules.ALLOW_CARD_POS, false);
});

test('KVKK masking functions mask TCKN, VKN, IBAN, and names', () => {
  assert.equal(maskTCKN('10000000146'), '100*****146');
  assert.equal(maskTCKN('1234567890'), '123****890');
  assert.equal(maskIBAN('TR140020500001029664300001'), 'TR14 **** **** **** **** **0001');
  assert.equal(maskName('Ahmet Yılmaz'), 'A***t Y***z');
  assert.equal(isValidTCKN('10000000146'), true);
  assert.equal(isValidTCKN('12345678901'), false);
  assert.equal(isValidVKN('123456789'), false);
});

test('MERCHANT_ENTERED bank record never becomes PAYMENT_SETTLED', () => {
  const engine = new BankTransferEngine();
  const res = engine.processOrderEvidence({
    order: { id: 'EVX-001', amount: 50000, customerName: 'Ahmet Yılmaz', items: [{ sku: 'G1', name: '22 Ayar Bilezik', qty: 1, weightGrams: 10 }] },
    bankTransferRaw: {
      sourceOrigin: 'MERCHANT_ENTERED',
      settlementStatus: 'SETTLED',
      amount: 50000,
      senderName: 'Ahmet Yılmaz',
      senderIban: 'TR140020500001029664300001',
      bankTransactionReference: 'REF-1',
      bookingTimestamp: '2026-11-15T10:00:00.000Z',
    },
    evaluationDate: '2026-11-15T10:00:00.000Z',
  });
  assert.equal(res.state, 'AWAITING_SETTLEMENT');
  assert.equal(res.twoStageLocks.preDeliveryLock.passed, false);
  assert.equal(res.linkageMatrix.link04_senderToBankRecord, 'REVIEW');
  assert.equal(res.timestampStatus, 'QUEUED');
  assert.match(res.warnings.join(' '), /MERCHANT_ENTERED/);
});

test('Third-party high-value transfer triggers REVIEW_HOLD', () => {
  const engine = new BankTransferEngine();
  const res = engine.processOrderEvidence({
    order: { id: 'EVX-002', amount: 520000, customerName: 'Ahmet Yılmaz', items: [{ sku: 'G2', name: '24 Ayar Külçe', qty: 1, weightGrams: 100 }] },
    bankTransferRaw: {
      sourceOrigin: 'BANK_ORIGINATED',
      settlementStatus: 'SETTLED',
      amount: 520000,
      senderName: 'Başka Bir Kişi',
      senderIban: 'TR140020500001029664300099',
      bankTransactionReference: 'REF-2',
      bookingTimestamp: '2026-11-15T10:00:00.000Z',
    },
    evaluationDate: '2026-11-15T10:00:00.000Z',
  });
  assert.equal(res.state, 'REVIEW_HOLD');
  assert.equal(res.amlResult.level, 'RED');
  assert.equal(res.linkageMatrix.link03_customerToSender, 'MISMATCH');
});

test('Forbidden wording "has altın" and list[length-1] fallback are strictly blocked', () => {
  assert.equal(hasForbiddenHasAltin('10 gr Has Altın Bedeli'), true);
  assert.equal(hasForbiddenHasAltin('Kıymetli Maden Bedeli (Özel Matrah 351 / %0 KDV)'), false);

  const badWord = INVOICE_ENGINE.validateInvoice({
    orderId: 'EVX-003',
    settledAmount: 10000,
    invoiceRecord: {
      orderId: 'EVX-003',
      invoiceNumber: 'EVX2026000000001',
      ettn: '11111111-2222-4333-8444-555555555555',
      payableAmount: 10000,
      description: 'Has altın satışı',
    },
  });
  assert.equal(badWord.valid, false);
  assert.equal(badWord.status, 'FAIL');

  const badFallback = INVOICE_ENGINE.validateInvoice({
    orderId: 'EVX-003',
    settledAmount: 10000,
    invoiceRecord: {
      orderId: 'EVX-003',
      invoiceNumber: 'EVX2026000000002',
      ettn: '11111111-2222-4333-8444-555555555556',
      payableAmount: 10000,
      usedFallbackLastElement: true,
    },
  });
  assert.equal(badFallback.valid, false);
  assert.equal(badFallback.status, 'FAIL');

  assert.throws(() => validateAndBindGibInvoice({
    orderId: 'EVX-003',
    invoiceNumber: 'EVX2026000000003',
    ettn: '11111111-2222-4333-8444-555555555557',
    payableAmount: 10000,
    lines: [{ type: 'PRECIOUS_METAL', vatRate: 20 }],
  }));
});

test('Real byte SHA-256 hashes match canonical document content and OTS never fakes VERIFIED', () => {
  const engine = new BankTransferEngine();
  const res = engine.processOrderEvidence({
    order: { id: 'EVX-004', amount: 25000, customerName: 'Ayşe Demir', items: [{ sku: 'G4', name: '22 Ayar Bilezik', qty: 1, weightGrams: 4.5 }] },
    timestampToken: { status: 'QUEUED' },
    evaluationDate: '2026-11-15T10:00:00.000Z',
  });
  assert.equal(res.timestampStatus, 'QUEUED');
  const queuedCheck = HASH_AND_TIMESTAMP_ENGINE.verifyTimestampToken({ status: 'QUEUED' });
  assert.equal(queuedCheck.isVerified, false);
  assert.equal(queuedCheck.status, 'QUEUED');

  for (const [code, doc] of Object.entries(res.derivedDocuments)) {
    const actual = crypto.createHash('sha256').update(Buffer.from(doc.content, 'utf8')).digest('hex');
    assert.equal(doc.sha256, actual, `Hash mismatch for ${code}`);
  }
  assert.ok(res.derivedDocuments['BELGE-E07'].content.includes('HMK m.193-200'));
  assert.ok(res.derivedDocuments['BELGE-E07'].content.includes('5549 s. MASAK m.15'));
  assert.ok(res.derivedDocuments['BELGE-E07'].content.includes('TKHK m.15/1-a'));
});

test('MT940 / JSON bank statement parsing and integer kurus matching', () => {
  const rows = parseBankStatementRows({
    format: 'JSON',
    transactions: [{
      bankTransactionReference: 'EFT-999',
      bookingTimestamp: '2026-11-15T11:00:00.000Z',
      amount: 12345.67,
      senderName: 'Ayşe Demir',
      senderIban: 'TR140020500001029664300001',
      transactionDescription: 'Siparis EVX-005 odemesi',
      sourceOrigin: 'BANK_ORIGINATED',
    }],
  });
  assert.equal(rows.length, 1);
  assert.equal(rows[0].amountKurus, toKurus(12345.67));

  const matchOk = matchBankTransaction({
    orderId: 'EVX-005',
    expectedAmount: 12345.67,
    expectedSenderName: 'Ayşe Demir',
    statements: rows,
  });
  assert.equal(matchOk.matched, true);
  assert.equal(matchOk.status, 'PAYMENT_SETTLED');
  assert.equal(matchOk.payerMatched, true);

  const matchFail = matchBankTransaction({
    orderId: 'EVX-005',
    expectedAmount: 12345.68,
    expectedSenderName: 'Ayşe Demir',
    statements: rows,
  });
  assert.equal(matchFail.matched, false);
});

test('EvidenceStore append-only audit chain detects tampering & OTP separates KVKK notice', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'evox-test-'));
  try {
    const store = new EvidenceStore(tmpDir);
    store.appendAuditEvent('TEST_EVENT_1', { a: 1 }, 'TEST');
    const otp = createOtpPreConsentRecord({
      orderId: 'EVX-006',
      phone: '05551234567',
      otpVerified: true,
      kvkkNoticeShown: true,
      marketingConsent: false,
      preInfoContent: 'pre',
      contractContent: 'contract',
      kvkkNoticeContent: 'kvkk',
    });
    assert.equal(otp.verificationStatus, 'VERIFIED');
    assert.equal(otp.marketingConsentSeparate, 'NOT_REQUIRED');
    store.appendOtpLog(otp);

    const srcMeta = store.storeRawSource({
      buffer: Buffer.from('test-receipt-bytes', 'utf8'),
      originalFilename: 'test.txt',
      mimeType: 'text/plain',
      sourceId: 'SOURCE-E01',
      sourceOrigin: 'BANK_ORIGINATED',
      orderId: 'EVX-006',
    });
    const readBack = store.readRawSource(srcMeta.sha256);
    assert.equal(readBack.integrityOk, true);

    assert.equal(store.verifyAuditChain().valid, true);

    // Tamper with audit log
    const raw = fs.readFileSync(store.auditLogPath, 'utf8');
    fs.writeFileSync(store.auditLogPath, raw.replace('"a":1', '"a":2'), 'utf8');
    assert.equal(store.verifyAuditChain().valid, false);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('EVOX corporate structure (5.000.000 TL capital, NACE 47.77.01, non-website-ecommerce, zero Belgin affiliation)', () => {
  assert.equal(EVOX_ENTITY.legalName, 'EVOX KIYMETLİ MADENLER TİCARET LİMİTED ŞİRKETİ');
  assert.equal(EVOX_ENTITY.capitalTry, 5000000);
  assert.equal(EVOX_ENTITY.shareCount, 200000);
  assert.equal(EVOX_ENTITY.shareNominalTry, 25);
  assert.equal(EVOX_ENTITY.capitalPaymentTermMonths, 24);
  assert.equal(EVOX_ENTITY.soleShareholderDirector, 'Semih Sonbahar');
  assert.equal(EVOX_ENTITY.naceCode, '47.77.01');
  assert.equal(EVOX_ENTITY.excludedNaceCodes.includes('47.12.01'), true);
  assert.equal(EVOX_ENTITY.cardPosEnabled, false);
  assert.equal(EVOX_ENTITY.isWebsiteEcommerce, false);
  assert.equal(EVOX_ENTITY.affiliatedWithBelgin, false);
  assert.equal(EVOX_ENTITY.orderBasedSaleArticle, 'Madde 4.3.4');

  const v3Schema = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'legal-engine-v3.json'), 'utf8')).legal_engine;
  const v4Schema = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'legal-engine-v4.json'), 'utf8')).legal_engine;

  for (const schema of [v3Schema, v4Schema]) {
    assert.equal(schema.corporate_capital_try, 5000000);
    assert.equal(schema.card_pos_enabled, false);
    assert.equal(schema.is_website_ecommerce, false);
    assert.equal(schema.affiliated_with_belgin, false);
    assert.equal(schema.sales_channels.includes('ONLINE_DISTANCE'), false);
    assert.equal(schema.sales_channels.includes('MARKETPLACE'), false);
    assert.equal(schema.sales_channels.includes('PHYSICAL_STORE'), true);
    assert.equal(schema.sales_channels.includes('ORDER_BASED_PHYSICAL_SALE'), true);
  }

  const totalWeight = Object.values(v4Schema.weighted_criteria).reduce((sum, c) => sum + c.weight, 0);
  assert.equal(totalWeight, 100);
});

test('Canonical EVOX dossier and client panel contain zero Belgin / card-POS / 3DS leakage', () => {
  const engine = new BankTransferEngine();
  const res = engine.processOrderEvidence({
    order: { id: 'EVX-434', amount: 150000, customerName: 'Mehmet Kaya', items: [{ sku: 'A22-01', name: '22 Ayar Altın Bilezik', qty: 1, weightGrams: 25 }] },
    evaluationDate: '2026-12-20T12:00:00.000Z',
  });

  const allText = Object.values(res.derivedDocuments).map(d => d.content).join('\n');
  assert.equal(/belgin|blg-/i.test(allText), false);
  assert.equal(/kredi kartımdan|3d secure|eci 05|cavv|rrn|sanal pos/i.test(allText), false);
  assert.equal(/pending/i.test(allText), false, 'Derived documents must never contain PENDING');
  assert.equal(allText.includes('Madde 4.3.4'), true);

  const adminPath = path.join(__dirname, '..', '..', 'admin.html');
  const indexHtml = fs.readFileSync(fs.existsSync(adminPath) ? adminPath : path.join(__dirname, '..', '..', 'index.html'), 'utf8');
  assert.equal(/EVOX-6-BLG-COMPAT|belginkuyumculuk/i.test(indexHtml), false);
  assert.equal(/PENDING/.test(indexHtml), false, 'index.html must never contain uppercase PENDING');
  assert.equal(indexHtml.includes('EVOX-V4-CANONICAL'), true);
  assert.equal(indexHtml.includes("connect-src 'self' https://alice.btc.calendar.opentimestamps.org/digest"), true, 'CSP must allow same-origin evox-api requests');
  assert.equal(indexHtml.includes('6563 s. ETK'), false, 'index.html must not contain e-commerce 6563 s. ETK label');
  assert.equal(/Halka \d+ \([^)]*\u2192/.test(indexHtml), false, 'Linkage matrix must not use U+2192 missing from embedded PDF font');
  assert.equal(indexHtml.includes('BELGE-10'), true, 'index.html PDF dossier must include BELGE-10 in Belgin format');

  const bookletHtml = fs.readFileSync(path.join(__dirname, '..', '..', 'hukuki-evrak-yazdir.html'), 'utf8');
  assert.equal(/belginkuyumculuk|BELGİN KUYUMCULUK/i.test(bookletHtml), false, 'hukuki-evrak-yazdir.html must contain zero Belgin branding');
  assert.equal(/PENDING/.test(bookletHtml), false, 'hukuki-evrak-yazdir.html must contain zero uppercase PENDING');
  assert.equal(bookletHtml.includes('EVOX KIYMETLİ MADENLER TİCARET LİMİTED ŞİRKETİ'), true);
  assert.equal(bookletHtml.includes('5.000.000,00 TL'), true);
  assert.equal(bookletHtml.includes('Madde 4.3.4'), true);
  assert.equal(bookletHtml.includes('BELGE-10'), true);
  assert.equal(bookletHtml.includes('BELGE-03B'), true);
  assert.equal(bookletHtml.includes('RESMİ TALİMAT'), true);
  assert.equal(bookletHtml.includes('EK-01'), true);
  assert.equal(bookletHtml.includes('EK-02'), true);
  assert.equal(bookletHtml.includes('legal-forensic-loupe'), true);

  assert.equal(indexHtml.includes('renderKokpit'), true, 'admin.html must contain Belgin-style Kokpit dashboard engine');
  assert.equal(indexHtml.includes('renderFeasibility'), true, 'admin.html must contain Belgin-style Öngörü & Fizibilite engine');
  assert.equal(indexHtml.includes('openBulkInvoiceStudio'), true, 'admin.html must contain Toplu Fatura Sistemi');
  assert.equal(indexHtml.includes('BELGE-03B'), true, 'admin.html PDF dossier must include BELGE-03B');
});

test('EVOX API serves admin.html & hukuki-evrak-yazdir.html and enforces GİB bulk draft/sign/cancel isolation', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'evox-api-test-'));
  const prevDataDir = process.env.EVOX_DATA_DIR;
  const prevToken = process.env.EVOX_API_TOKEN;
  process.env.EVOX_DATA_DIR = tmpDir;
  process.env.EVOX_API_TOKEN = '';
  const apiPath = require.resolve('../evox-api');
  delete require.cache[apiPath];
  const { server, store } = require('../evox-api');

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    // 1. Static HTML endpoints
    const adminRes = await fetch(`${baseUrl}/admin.html`);
    assert.equal(adminRes.status, 200);
    assert.match(adminRes.headers.get('content-type') || '', /text\/html/);
    const bookletRes = await fetch(`${baseUrl}/hukuki-evrak-yazdir.html`);
    assert.equal(bookletRes.status, 200);
    const bookletBody = await bookletRes.text();
    assert.equal(bookletBody.includes('EVOX KIYMETLİ MADENLER TİCARET LİMİTED ŞİRKETİ'), true);

    // 2. Compliance config endpoint exposes 5.000.000 TL entity
    const cfgRes = await fetch(`${baseUrl}/api/compliance/config`);
    assert.equal(cfgRes.status, 200);
    const cfgJson = await cfgRes.json();
    assert.equal(cfgJson.config.entity.capitalTry, 5000000);
    assert.equal(cfgJson.config.entity.naceCode, '47.77.01');
    assert.equal(cfgJson.config.entity.cardPosEnabled, false);

    // 3. Bulk draft: unique RFC-4122 ETTN, forbids "has altın", forbids fallback, enforces "İşçilik"
    const draftRes = await fetch(`${baseUrl}/api/gib/batch-draft`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orders: [
          {
            orderId: 'EVX-9001',
            customerName: 'Mehmet Kaya',
            payableAmount: 85000,
            configType: 'GOLD',
            lines: [
              { type: 'PRECIOUS_METAL', name: '22 Ayar Bilezik (Özel Matrah 351)', vatRate: 0, amount: 80000 },
              { type: 'LABOR', name: 'İşçilik', vatRate: 20, amount: 5000 },
            ],
          },
          {
            orderId: 'EVX-9002',
            customerName: 'Ayşe Demir',
            payableAmount: 120000,
            configType: 'GOLD',
            lines: [
              { type: 'PRECIOUS_METAL', name: 'Has Altın Bedeli', vatRate: 0, amount: 115000 },
              { type: 'LABOR', name: 'İşçilik', vatRate: 20, amount: 5000 },
            ],
          },
          {
            orderId: 'EVX-9003',
            customerName: 'Ali Veli',
            payableAmount: 50000,
            usedFallbackLastElement: true,
            lines: [],
          },
          {
            orderId: 'EVX-9004',
            customerName: 'Zeynep Ak',
            payableAmount: 50000,
            lines: [
              { type: 'LABOR', name: 'Bilezik İşçilik Ücreti', vatRate: 20, amount: 5000 },
            ],
          },
        ],
      }),
    });
    assert.equal(draftRes.status, 201);
    const draftJson = await draftRes.json();
    assert.equal(draftJson.drafts.length, 1);
    assert.equal(draftJson.failed.length, 3);
    const validDraft = draftJson.drafts[0];
    assert.equal(validDraft.orderId, 'EVX-9001');
    assert.match(validDraft.ettn, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);

    // 4. Bulk sign rejects invalid SMS code
    const badSms = await fetch(`${baseUrl}/api/gib/batch-sign`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ smsCode: '123', drafts: [{ orderId: 'EVX-9001', ettn: validDraft.ettn, customerName: 'Mehmet Kaya' }] }),
    });
    assert.equal(badSms.status, 400);

    // 5. Bulk sign blocks mismatched customerName (customer isolation lock)
    const mismatchSign = await fetch(`${baseUrl}/api/gib/batch-sign`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        smsCode: '123456',
        drafts: [{ orderId: 'EVX-9001', ettn: validDraft.ettn, customerName: 'Başka Müşteri' }],
      }),
    });
    assert.equal(mismatchSign.status, 200);
    const mismatchJson = await mismatchSign.json();
    assert.equal(mismatchJson.signedCount, 0);
    assert.equal(mismatchJson.failed.length, 1);
    assert.match(mismatchJson.failed[0].error, /izolasyon/i);

    // 6. Bulk sign succeeds with exact ETTN + orderId + customerName
    const goodSign = await fetch(`${baseUrl}/api/gib/batch-sign`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        smsCode: '654321',
        drafts: [{ orderId: 'EVX-9001', ettn: validDraft.ettn, customerName: 'Mehmet Kaya' }],
      }),
    });
    assert.equal(goodSign.status, 200);
    const goodSignJson = await goodSign.json();
    assert.equal(goodSignJson.signedCount, 1);
    assert.match(goodSignJson.signed[0].gibInvoiceNo, /^EVX\d{4}\d{9}$/);

    // 7. Cancel invoice records audit event and keeps hash chain valid
    const cancelRes = await fetch(`${baseUrl}/api/gib/cancel-invoice`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderId: 'EVX-9001',
        ettn: validDraft.ettn,
        invoiceNumber: goodSignJson.signed[0].gibInvoiceNo,
        reason: 'Müşteri talebi ile tutar düzeltmesi',
      }),
    });
    assert.equal(cancelRes.status, 200);
    assert.equal(store.verifyAuditChain().valid, true);
  } finally {
    if (typeof server.closeAllConnections === 'function') server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    delete require.cache[apiPath];
    if (prevDataDir === undefined) delete process.env.EVOX_DATA_DIR;
    else process.env.EVOX_DATA_DIR = prevDataDir;
    if (prevToken === undefined) delete process.env.EVOX_API_TOKEN;
    else process.env.EVOX_API_TOKEN = prevToken;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('EVOX Admin scrypt password auth, HttpOnly session cookie, logout revocation and brute-force rate limit', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'evox-auth-test-'));
  const prevDataDir = process.env.EVOX_DATA_DIR;
  const prevToken = process.env.EVOX_API_TOKEN;
  const prevHash = process.env.EVOX_ADMIN_PASSWORD_HASH;
  const prevSecret = process.env.EVOX_SESSION_SECRET;
  const apiPath = require.resolve('../evox-api');

  const crypto = require('crypto');
  const salt = crypto.randomBytes(16).toString('hex');
  const testSecret = crypto.randomBytes(32).toString('hex');
  const testPass = 'evox-unit-test-pin-987654';
  const testHash = `scrypt$${salt}$${crypto.scryptSync(testPass, salt, 64).toString('hex')}`;

  delete require.cache[apiPath];
  process.env.EVOX_DATA_DIR = tmpDir;
  process.env.EVOX_API_TOKEN = '';
  process.env.EVOX_ADMIN_PASSWORD_HASH = testHash;
  process.env.EVOX_SESSION_SECRET = testSecret;

  const { server, store, verifyAdminPassword } = require('../evox-api');
  assert.equal(verifyAdminPassword(testPass, testHash), true);
  assert.equal(verifyAdminPassword('000000', testHash), false);

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Health reveals authRequired=true, authenticated=false
    const h0 = await (await fetch(`${baseUrl}/api/health`)).json();
    assert.equal(h0.ok, true);
    assert.equal(h0.authRequired, true);
    assert.equal(h0.authenticated, false);

    // 2. Unauthenticated workspace call is strictly 401
    const unauthWs = await fetch(`${baseUrl}/api/workspace`);
    assert.equal(unauthWs.status, 401);

    // 3. Wrong password returns 401
    const badLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Real-IP': '198.51.100.10' },
      body: JSON.stringify({ password: 'wrong' }),
    });
    assert.equal(badLogin.status, 401);

    // 4. Correct password returns 200 and sets HttpOnly SameSite=Strict cookie
    const goodLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Real-IP': '198.51.100.10' },
      body: JSON.stringify({ password: testPass }),
    });
    assert.equal(goodLogin.status, 200);
    const setCookie = goodLogin.headers.get('set-cookie') || '';
    assert.match(setCookie, /evox_admin_session=v1\./);
    assert.match(setCookie, /HttpOnly/i);
    assert.match(setCookie, /SameSite=Strict/i);
    const cookiePair = setCookie.split(';')[0];

    // 5. Authenticated session accesses /api/workspace & /api/health reports authenticated=true
    const authWs = await fetch(`${baseUrl}/api/workspace`, { headers: { Cookie: cookiePair } });
    assert.equal(authWs.status, 200);
    const h1 = await (await fetch(`${baseUrl}/api/health`, { headers: { Cookie: cookiePair } })).json();
    assert.equal(h1.authenticated, true);

    // 6. Logout revokes token nonce so replaying old cookie fails with 401
    const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: { Cookie: cookiePair },
    });
    assert.equal(logoutRes.status, 200);
    const replayWs = await fetch(`${baseUrl}/api/workspace`, { headers: { Cookie: cookiePair } });
    assert.equal(replayWs.status, 401);

    // 7. Brute-force rate limiter blocks after 8 consecutive wrong attempts
    for (let i = 0; i < 8; i++) {
      const r = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Real-IP': '198.51.100.99' },
        body: JSON.stringify({ password: `bad-${i}` }),
      });
      assert.equal(r.status, 401);
    }
    const blocked = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Real-IP': '198.51.100.99' },
      body: JSON.stringify({ password: testPass }),
    });
    assert.equal(blocked.status, 429);
    assert.equal(store.verifyAuditChain().valid, true);
  } finally {
    if (typeof server.closeAllConnections === 'function') server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    delete require.cache[apiPath];
    if (prevDataDir === undefined) delete process.env.EVOX_DATA_DIR;
    else process.env.EVOX_DATA_DIR = prevDataDir;
    if (prevToken === undefined) delete process.env.EVOX_API_TOKEN;
    else process.env.EVOX_API_TOKEN = prevToken;
    if (prevHash === undefined) delete process.env.EVOX_ADMIN_PASSWORD_HASH;
    else process.env.EVOX_ADMIN_PASSWORD_HASH = prevHash;
    if (prevSecret === undefined) delete process.env.EVOX_SESSION_SECRET;
    else process.env.EVOX_SESSION_SECRET = prevSecret;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
