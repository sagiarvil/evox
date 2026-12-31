'use strict';

const crypto = require('crypto');
const {
  serverNow,
  toKurus,
  fromKurus,
  sha256,
  isValidEttn,
  hasForbiddenHasAltin,
  maskIBAN,
} = require('./shared-core');

/**
 * Banka MT940 / CSV / JSON Ekstre Ayrıştırıcı ve Doğrulayıcı (BANK_ORIGINATED)
 */
function parseBankStatementRows(payload = {}) {
  const now = serverNow();
  const format = String(payload.format || 'JSON').toUpperCase();
  const records = [];

  if (format === 'MT940' && typeof payload.rawText === 'string') {
    const lines = payload.rawText.split(/\r?\n/);
    let current = null;
    for (const line of lines) {
      if (line.startsWith(':61:')) {
        if (current) records.push(current);
        const body = line.slice(4).trim();
        const match = body.match(/^(\d{6})(?:\d{4})?([CD])R?([\d,]+)/);
        const dateRaw = match ? `20${match[1].slice(0, 2)}-${match[1].slice(2, 4)}-${match[1].slice(4, 6)}T00:00:00.000Z` : now.utc;
        const amountStr = match ? match[3].replace(',', '.') : '0';
        const refMatch = body.match(/\/\/([A-Z0-9_-]+)/i);
        current = {
          bankTransactionReference: refMatch ? refMatch[1] : `MT940-${sha256(body).slice(0, 16)}`,
          bookingTimestamp: dateRaw,
          direction: match && match[2] === 'C' ? 'INCOMING' : 'OUTGOING',
          amountKurus: toKurus(Number(amountStr)),
          amount: Number(amountStr),
          currency: 'TRY',
          senderName: '',
          senderIban: '',
          transactionDescription: '',
          sourceOrigin: 'BANK_ORIGINATED',
          settlementStatus: 'SETTLED',
          ingestedAtUtc: now.utc,
          rawHash: sha256(line),
        };
      } else if (line.startsWith(':86:') && current) {
        const desc = line.slice(4).trim();
        current.transactionDescription = desc;
        const ibanMatch = desc.match(/TR\d{24}/i);
        if (ibanMatch) current.senderIban = ibanMatch[0].toUpperCase();
        const senderMatch = desc.match(/GONDEREN[:\s]+([^;|]+)/i) || desc.match(/SENDER[:\s]+([^;|]+)/i);
        if (senderMatch) current.senderName = senderMatch[1].trim();
      }
    }
    if (current) records.push(current);
    return records;
  }

  const inputList = Array.isArray(payload.transactions) ? payload.transactions : (Array.isArray(payload) ? payload : [payload]);
  for (const tx of inputList) {
    if (!tx || typeof tx !== 'object') continue;
    const amountKurus = tx.amountKurus !== undefined ? Number(tx.amountKurus) : toKurus(tx.amount || 0);
    if (!Number.isSafeInteger(amountKurus) || amountKurus <= 0) continue;
    records.push({
      bankTransactionReference: String(tx.bankTransactionReference || tx.reference || tx.ref || '').trim(),
      bookingTimestamp: tx.bookingTimestamp || tx.valueDate || null,
      direction: String(tx.direction || 'INCOMING').toUpperCase(),
      amountKurus,
      amount: fromKurus(amountKurus),
      currency: String(tx.currency || 'TRY').toUpperCase(),
      senderName: String(tx.senderName || '').trim(),
      senderIban: String(tx.senderIban || '').replace(/\s+/g, '').toUpperCase(),
      senderIbanMasked: maskIBAN(tx.senderIban || ''),
      receivingBank: String(tx.receivingBank || '').trim(),
      merchantIban: String(tx.merchantIban || '').replace(/\s+/g, '').toUpperCase(),
      transactionDescription: String(tx.transactionDescription || tx.description || '').trim(),
      sourceOrigin: tx.sourceOrigin === 'MERCHANT_ENTERED' ? 'MERCHANT_ENTERED' : 'BANK_ORIGINATED',
      settlementStatus: String(tx.settlementStatus || 'SETTLED').toUpperCase(),
      ingestedAtUtc: now.utc,
      ingestedAtTsi: now.tsi,
      rawHash: sha256(tx),
    });
  }
  return records;
}

/**
 * Sipariş ile BANK_ORIGINATED banka ekstresi arasında kuruş tam sayı eşleştirme
 */
function matchBankTransaction({ orderId, expectedAmount, expectedAmountKurus, expectedSenderName, expectedRef, statements = [] }) {
  const targetKurus = expectedAmountKurus !== undefined ? Number(expectedAmountKurus) : toKurus(expectedAmount || 0);
  const candidates = statements.filter(s => s.sourceOrigin === 'BANK_ORIGINATED' && s.settlementStatus === 'SETTLED' && s.direction !== 'OUTGOING');

  const exact = candidates.find(s => {
    const amountOk = Number(s.amountKurus) === targetKurus;
    const refOk = expectedRef ? s.bankTransactionReference === expectedRef : true;
    const orderInDesc = orderId ? String(s.transactionDescription || '').includes(String(orderId)) : true;
    return amountOk && (expectedRef ? refOk : orderInDesc || refOk);
  });

  if (!exact) {
    return {
      matched: false,
      status: 'AWAITING_SETTLEMENT',
      reason: 'Eşleşen doğrulanmış BANK_ORIGINATED banka kaydı bulunamadı.',
      checkedCandidates: candidates.length,
    };
  }

  const senderClean = String(exact.senderName || '').trim().toLowerCase();
  const expectedClean = String(expectedSenderName || '').trim().toLowerCase();
  const payerMatched = Boolean(senderClean && expectedClean && (senderClean === expectedClean || senderClean.includes(expectedClean) || expectedClean.includes(senderClean)));

  return {
    matched: true,
    status: 'PAYMENT_SETTLED',
    payerMatched,
    transaction: exact,
    amountKurus: exact.amountKurus,
  };
}

/**
 * SMS / OTP Ön Bilgilendirme & Sözleşme Onay Kaydı (A01/A02/KVKK)
 */
function createOtpPreConsentRecord(input = {}) {
  const now = serverNow();
  const orderId = String(input.orderId || '').trim();
  if (!orderId) throw new Error('orderId zorunludur.');
  const phoneMasked = input.phone ? String(input.phone).replace(/\d(?=\d{4})/g, '*') : '—';
  const preInfoHash = sha256(input.preInfoContent || input.preInfoHash || '');
  const contractHash = sha256(input.contractContent || input.contractHash || '');
  const kvkkHash = sha256(input.kvkkNoticeContent || input.kvkkNoticeHash || '');

  // KVKK Kurul Kararı 2026/347: Aydınlatma ile açık rıza birbirinden ayrıdır
  return {
    otpLogId: `OTP-${crypto.randomUUID()}`,
    orderId,
    channel: input.channel || 'SMS_OTP',
    phoneMasked,
    verificationStatus: input.otpVerified === true ? 'VERIFIED' : 'AWAITING_OTP',
    preInfoConfirmedAt: input.otpVerified === true ? now.utc : null,
    contractConfirmedAt: input.otpVerified === true ? now.utc : null,
    kvkkNoticeAt: input.kvkkNoticeShown === true ? now.utc : null,
    marketingConsentSeparate: input.marketingConsent === true ? 'OPT_IN' : 'NOT_REQUIRED',
    docHashes: {
      preInfoSha256: preInfoHash,
      contractSha256: contractHash,
      kvkkNoticeSha256: kvkkHash,
    },
    serverUtc: now.utc,
    serverTsi: now.tsi,
    legalBasis: '6502 s. TKHK m.48, Mesafeli Sözleşmeler Yön. m.5 & m.20 (3 yıl), 6698 s. KVKK & Kurul Kararı 2026/347',
  };
}

/**
 * GİB e-Arşiv Benzersiz ETTN Bağlama & Doğrulama (list[length-1] fallback YASAK)
 */
function validateAndBindGibInvoice(input = {}) {
  const now = serverNow();
  if (input.usedFallbackLastElement === true) {
    throw new Error('HARD_FAIL: Fatura listesinin son elemanı fallback olarak kullanılamaz (list[length-1] yasağı).');
  }
  const orderId = String(input.orderId || '').trim();
  const ettn = String(input.ettn || input.invoiceUuid || '').trim();
  const invoiceNumber = String(input.invoiceNumber || '').trim();
  if (!orderId) throw new Error('orderId zorunludur.');
  if (!isValidEttn(ettn)) throw new Error('Geçersiz veya eksik GİB ETTN (UUID).');
  if (!invoiceNumber) throw new Error('Fatura numarası (invoiceNumber) zorunludur.');
  if (hasForbiddenHasAltin(input)) {
    throw new Error('KURAL İHLALİ: Faturada "has altın" ibaresi kesinlikle kullanılamaz.');
  }

  const payableAmountKurus = input.payableAmountKurus !== undefined ? Number(input.payableAmountKurus) : toKurus(input.payableAmount || 0);
  if (!Number.isSafeInteger(payableAmountKurus) || payableAmountKurus <= 0) {
    throw new Error('Geçersiz fatura tutarı.');
  }

  const lines = Array.isArray(input.lines) ? input.lines : [];
  for (const line of lines) {
    if (line.type === 'PRECIOUS_METAL' && Number(line.vatRate || 0) !== 0) {
      throw new Error('Kıymetli Maden Bedeli (Özel Matrah 351) satırında KDV oranı %0 olmalıdır.');
    }
    if (line.type === 'LABOR' && Math.abs(Number(line.vatRate) - 20) > 0.001) {
      throw new Error('İşçilik satırında KDV oranı yalnızca %20 olmalıdır.');
    }
  }

  return {
    orderId,
    ettn,
    invoiceNumber,
    payableAmountKurus,
    payableAmount: fromKurus(payableAmountKurus),
    currency: String(input.currency || 'TRY').toUpperCase(),
    issueDate: input.issueDate || now.utc,
    taxScheme: 'Özel Matrah 351 (%0 KDV) / İşçilik (%20 KDV)',
    lines,
    boundAtUtc: now.utc,
    boundAtTsi: now.tsi,
    rawHash: sha256({ orderId, ettn, invoiceNumber, payableAmountKurus, lines }),
  };
}

module.exports = {
  parseBankStatementRows,
  matchBankTransaction,
  createOtpPreConsentRecord,
  validateAndBindGibInvoice,
};
