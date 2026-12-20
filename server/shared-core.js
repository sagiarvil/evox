'use strict';

const crypto = require('crypto');
const { getComplianceConfig } = require('./compliance-config');

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const FORBIDDEN_HAS_ALTIN_REGEX = /has\s*alt[ıiİI]n/i;

/**
 * Sunucu UTC & TSİ zaman üreticisi (istemci cihaz saati delil olarak KULLANILAMAZ)
 */
function serverNow() {
  const now = new Date();
  const tsi = new Date(now.getTime() + 3 * 60 * 60 * 1000).toISOString().replace('Z', '+03:00');
  return {
    utc: now.toISOString(),
    tsi,
    epochMs: now.getTime(),
  };
}

/**
 * Tutarları kuruş tam sayıya çevirme (floating point hatasını önler)
 */
function toKurus(amount) {
  if (typeof amount === 'number' && Number.isFinite(amount)) {
    return Math.round(amount * 100);
  }
  const normalized = String(amount ?? '').trim().replace(/\s+/g, '').replace(/\./g, '').replace(',', '.');
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) return 0;
  return Math.round(parsed * 100);
}

function fromKurus(kurus) {
  return Number((Number(kurus || 0) / 100).toFixed(2));
}

/**
 * Gerçek baytlar üzerinden SHA-256 Yardımcı Fonksiyonu
 */
function sha256(data) {
  if (data === null || data === undefined) return null;
  if (Buffer.isBuffer(data)) {
    return crypto.createHash('sha256').update(data).digest('hex');
  }
  const str = typeof data === 'object' ? JSON.stringify(data) : String(data);
  return crypto.createHash('sha256').update(Buffer.from(str, 'utf8')).digest('hex');
}

function hasForbiddenHasAltin(value) {
  if (value === null || value === undefined) return false;
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  return FORBIDDEN_HAS_ALTIN_REGEX.test(text);
}

function isValidEttn(uuid) {
  return UUID_REGEX.test(String(uuid || '').trim());
}

/**
 * TCKN Algoritma Kontrolü (11 hane, algoritma geçerliliği)
 */
function isValidTCKN(tckn) {
  if (typeof tckn !== 'string' && typeof tckn !== 'number') return false;
  const s = String(tckn).trim();
  if (!/^[1-9]\d{10}$/.test(s)) return false;
  const digits = s.split('').map(Number);
  const oddSum = digits[0] + digits[2] + digits[4] + digits[6] + digits[8];
  const evenSum = digits[1] + digits[3] + digits[5] + digits[7];
  const d10 = ((oddSum * 7) - evenSum) % 10;
  if (d10 < 0 ? d10 + 10 !== digits[9] : d10 !== digits[9]) return false;
  const totalSum = digits.slice(0, 10).reduce((acc, v) => acc + v, 0);
  if (totalSum % 10 !== digits[10]) return false;
  return true;
}

/**
 * VKN Algoritma Kontrolü (10 hane)
 */
function isValidVKN(vkn) {
  if (typeof vkn !== 'string' && typeof vkn !== 'number') return false;
  const s = String(vkn).trim();
  if (!/^\d{10}$/.test(s)) return false;
  const digits = s.split('').map(Number);
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    const c = (digits[i] + 9 - i) % 10;
    const v = (c * Math.pow(2, 9 - i)) % 9;
    sum += (c !== 0 && v === 0) ? 9 : v;
  }
  const lastDigit = (10 - (sum % 10)) % 10;
  return lastDigit === digits[9];
}

/**
 * KVKK Maskeleme Fonksiyonları
 */
function maskTCKN(tckn) {
  const s = String(tckn || '').trim();
  if (s.length === 10) return `${s.slice(0, 3)}****${s.slice(-3)}`;
  if (s.length !== 11) return '***********';
  return `${s.slice(0, 3)}*****${s.slice(-3)}`;
}

function maskIBAN(iban) {
  const s = String(iban || '').replace(/\s+/g, '').toUpperCase();
  if (s.length < 10) return 'TR** **** ****';
  return `${s.slice(0, 4)} **** **** **** **** **${s.slice(-4)}`;
}

function maskName(name) {
  const raw = String(name || '').trim();
  if (!raw) return '—';
  const parts = raw.split(/\s+/);
  return parts.map(p => {
    if (p.length <= 2) return `${p[0] || '*'}*`;
    return `${p[0]}***${p.slice(-1)}`;
  }).join(' ');
}

/**
 * 1. CUSTOMER_KYC_ENGINE
 */
const CUSTOMER_KYC_ENGINE = {
  validateNaturalPerson(data) {
    const errors = [];
    const missing = [];
    const fullName = String(data?.fullName || '').trim();
    const tckn = String(data?.tckn || '').trim();
    const birthDate = data?.birthDate;
    const birthPlace = String(data?.birthPlace || '').trim();
    const nationality = String(data?.nationality || 'TC').trim();
    const idDocType = String(data?.idDocType || '').trim();
    const idDocNumber = String(data?.idDocNumber || '').trim();
    const address = String(data?.address || '').trim();
    const signatureSample = data?.signatureSample || data?.hasWetSignature;
    const profession = String(data?.profession || '').trim();

    if (!fullName) missing.push('fullName');
    if (!tckn) missing.push('tckn');
    else if (!isValidTCKN(tckn)) errors.push('Geçersiz TCKN formatı veya kontrol hanesi hatası.');

    if (!birthDate) missing.push('birthDate');
    if (!birthPlace) missing.push('birthPlace');
    if (!idDocType) missing.push('idDocType');
    if (!idDocNumber) missing.push('idDocNumber');
    if (!address) missing.push('address');
    if (!profession) missing.push('profession');
    if (!signatureSample) missing.push('signatureSample / hasWetSignature');

    if (data?.refusedToProvideInfo || data?.notes?.toLowerCase()?.includes('bilgi vermek istemedi')) {
      errors.push('HARD_FAIL: Müşteri kimlik ve adres bilgisi vermeyi reddetti. Bu durum PASS gerekçesi olamaz.');
    }

    const isValid = missing.length === 0 && errors.length === 0;
    return {
      isValid,
      customerType: 'NATURAL_PERSON',
      missingFields: missing,
      errors,
      kycHash: sha256({ fullName, tckn, birthDate, address, idDocNumber }),
      maskedSummary: {
        fullName: maskName(fullName),
        tckn: maskTCKN(tckn),
        nationality,
        profession,
        addressLength: address.length,
      }
    };
  },

  validateLegalEntity(data) {
    const errors = [];
    const missing = [];
    const companyTitle = String(data?.companyTitle || '').trim();
    const vkn = String(data?.vkn || '').trim();
    const mersisNo = String(data?.mersisNo || '').trim();
    const tradeRegistryNo = String(data?.tradeRegistryNo || '').trim();
    const businessActivity = String(data?.businessActivity || '').trim();
    const registeredAddress = String(data?.registeredAddress || '').trim();
    const representative = data?.representative;
    const authorityDocument = data?.authorityDocument;

    if (!companyTitle) missing.push('companyTitle');
    if (!vkn) missing.push('vkn');
    else if (!isValidVKN(vkn)) errors.push('Geçersiz VKN formatı veya kontrol hanesi hatası.');

    if (!mersisNo) missing.push('mersisNo');
    if (!tradeRegistryNo) missing.push('tradeRegistryNo');
    if (!businessActivity) missing.push('businessActivity');
    if (!registeredAddress) missing.push('registeredAddress');

    if (!representative) {
      missing.push('representative');
    } else {
      const repKyc = CUSTOMER_KYC_ENGINE.validateNaturalPerson(representative);
      if (!repKyc.isValid) {
        errors.push(`Tüzel kişi temsilcisi KYC geçersiz: ${repKyc.errors.concat(repKyc.missingFields).join(', ')}`);
      }
    }

    if (!authorityDocument || !authorityDocument.type || !authorityDocument.refNumber) {
      missing.push('authorityDocument (İmza Sirküleri / Yetki Belgesi / Vekaletname)');
    }

    if (data?.refusedToProvideInfo) {
      errors.push('HARD_FAIL: Tüzel kişi yetkilisi yasal bilgileri vermeyi reddetti.');
    }

    const isValid = missing.length === 0 && errors.length === 0;
    return {
      isValid,
      customerType: 'LEGAL_ENTITY',
      missingFields: missing,
      errors,
      kycHash: sha256({ companyTitle, vkn, mersisNo, rep: representative?.tckn }),
      maskedSummary: {
        companyTitle,
        vkn: vkn ? maskTCKN(vkn) : '—',
        mersisNo: mersisNo ? `${mersisNo.slice(0, 4)}****` : '—',
        representativeName: representative ? maskName(representative.fullName) : '—',
      }
    };
  },

  evaluateKycGate({ totalAmount, customerType, kycData, isOngoingRelationship, hasStrSuspicion, date = new Date() }) {
    const config = getComplianceConfig(date);
    const requiresMandatoryKyc =
      Number(totalAmount || 0) >= config.rules.MASAK_KYC_THRESHOLD ||
      Boolean(isOngoingRelationship) ||
      Boolean(hasStrSuspicion);

    if (!requiresMandatoryKyc) {
      return {
        required: false,
        status: 'MINIMAL_DATA_PASS',
        gatePassed: true,
        threshold: config.rules.MASAK_KYC_THRESHOLD,
        amount: Number(totalAmount || 0),
        notes: 'MASAK kimlik tespit eşiği altında, veri minimizasyonu uygulanabilir.',
      };
    }

    if (!kycData) {
      return {
        required: true,
        status: 'HARD_FAIL',
        gatePassed: false,
        threshold: config.rules.MASAK_KYC_THRESHOLD,
        reason: `DELIVERY_BLOCKED: MASAK kimlik tespit eşiği (${Number(config.rules.MASAK_KYC_THRESHOLD).toLocaleString('tr-TR')} TL+) veya ŞİB şüphesi nedeniyle zorunlu KYC eksik.`,
      };
    }

    const valResult = customerType === 'LEGAL_ENTITY'
      ? CUSTOMER_KYC_ENGINE.validateLegalEntity(kycData)
      : CUSTOMER_KYC_ENGINE.validateNaturalPerson(kycData);

    if (!valResult.isValid) {
      return {
        required: true,
        status: 'HARD_FAIL',
        gatePassed: false,
        threshold: config.rules.MASAK_KYC_THRESHOLD,
        validation: valResult,
        reason: `DELIVERY_BLOCKED: Zorunlu KYC tamamlanamadı. Hatalar: ${valResult.errors.concat(valResult.missingFields).join(', ')}`,
      };
    }

    return {
      required: true,
      status: 'KYC_VERIFIED',
      gatePassed: true,
      validation: valResult,
      threshold: config.rules.MASAK_KYC_THRESHOLD,
    };
  }
};

/**
 * 2. LEGAL_ENTITY_REPRESENTATION_ENGINE
 */
const LEGAL_ENTITY_REPRESENTATION_ENGINE = {
  verifyRepresentation({ legalEntityKyc, representative, authorityDoc, orderAmount = 0 }) {
    if (!legalEntityKyc || !representative || !authorityDoc) {
      return { verified: false, status: 'FAIL', reason: 'Temsilci veya yetki belgesi eksik.' };
    }
    const expiry = authorityDoc.expiresAt ? new Date(authorityDoc.expiresAt).getTime() : null;
    if (expiry && expiry < Date.now()) {
      return { verified: false, status: 'FAIL', reason: 'Yetki belgesi / imza sirküleri süresi dolmuş.' };
    }
    const amt = Number(orderAmount || legalEntityKyc.orderAmount || 0);
    if (authorityDoc.limitAmount && authorityDoc.limitAmount < amt) {
      return { verified: false, status: 'FAIL', reason: 'İşlem tutarı temsilcinin münferit imza yetkisi sınırını aşıyor.' };
    }
    return {
      verified: true,
      status: 'PASS',
      authorityType: authorityDoc.type,
      authorityRef: authorityDoc.refNumber,
    };
  }
};

/**
 * 3. BENEFICIAL_OWNER_ENGINE (Gerçek Faydalanıcı İncelemesi - 5549 m.15)
 */
const BENEFICIAL_OWNER_ENGINE = {
  evaluateBeneficialOwner({ isThirdParty, beneficialOwnerData }) {
    if (!isThirdParty && (!beneficialOwnerData || beneficialOwnerData.isSelf)) {
      return { status: 'PASS', isDirectBeneficiary: true, riskLevel: 'LOW' };
    }
    if (isThirdParty) {
      if (!beneficialOwnerData || !beneficialOwnerData.fullName || !beneficialOwnerData.relationship) {
        return {
          status: 'REVIEW_HOLD',
          isDirectBeneficiary: false,
          riskLevel: 'HIGH',
          reason: 'Ödeyen ile alıcı farklı; 5549 s. Kanun m.15 gerçek faydalanıcı beyanı ve yasal ilişki belgesi eksik.'
        };
      }
      return {
        status: 'REVIEW_CLEARED',
        isDirectBeneficiary: false,
        riskLevel: 'MEDIUM',
        beneficialOwner: beneficialOwnerData,
      };
    }
    return { status: 'PASS', isDirectBeneficiary: true, riskLevel: 'LOW' };
  }
};

/**
 * 4. CONNECTED_TRANSACTION_ENGINE (Bağlantılı İşlem / Smurfing & Tevsik Analizi)
 */
const CONNECTED_TRANSACTION_ENGINE = {
  analyze({ currentOrder, historicalOrders = [], date = new Date() }) {
    const config = getComplianceConfig(date);
    const currentDateStr = new Date(date).toISOString().slice(0, 10);
    const currentCustomerRef = currentOrder.customerRef || currentOrder.customerId || currentOrder.buyerTckn || currentOrder.buyerVkn;
    const currentAmount = Number(currentOrder.amount || currentOrder.total || 0);

    let sameDaySameCounterpartyTotal = currentAmount;
    const sameDayOrders = [];

    for (const h of historicalOrders) {
      const hRawDate = h.date || h.createdAt || h.timestamp;
      if (!hRawDate) continue;
      const hDateStr = new Date(hRawDate).toISOString().slice(0, 10);
      const hCustomerRef = h.customerRef || h.customerId || h.buyerTckn || h.buyerVkn;
      if (hDateStr === currentDateStr && hCustomerRef && hCustomerRef === currentCustomerRef) {
        sameDaySameCounterpartyTotal += Number(h.amount || h.total || 0);
        sameDayOrders.push(h);
      }
    }

    const contractTotal = Number(currentOrder.contractTotal || currentOrder.totalContractAmount || currentAmount);
    const triggersVukTevsik = Math.max(sameDaySameCounterpartyTotal, contractTotal) >= config.rules.EFT_TRANSFER_MASAK_THRESHOLD;
    const triggersStoreSecurity = Math.max(sameDaySameCounterpartyTotal, contractTotal) >= config.rules.INTERNAL_SECURITY_STORE_DELIVERY_THRESHOLD;

    let totalConnectedAmount = currentAmount;
    const connectedOrders = [];
    for (const h of historicalOrders) {
      const isConnected =
        (h.buyerTckn && currentOrder.buyerTckn && h.buyerTckn === currentOrder.buyerTckn) ||
        (h.senderIban && currentOrder.senderIban && h.senderIban === currentOrder.senderIban) ||
        (h.phoneNumber && currentOrder.phoneNumber && h.phoneNumber === currentOrder.phoneNumber) ||
        (h.beneficialOwnerId && currentOrder.beneficialOwnerId && h.beneficialOwnerId === currentOrder.beneficialOwnerId);

      if (isConnected) {
        totalConnectedAmount += Number(h.amount || h.total || 0);
        connectedOrders.push(h);
      }
    }

    const triggersMasakKyc = totalConnectedAmount >= config.rules.MASAK_KYC_THRESHOLD;
    const triggersMasakEdd = totalConnectedAmount >= config.rules.MASAK_ENHANCED_DUE_DILIGENCE_THRESHOLD;
    const smurfingSuspected = connectedOrders.length >= 2 && currentAmount < config.rules.MASAK_KYC_THRESHOLD && triggersMasakKyc;

    return {
      currentAmount,
      sameDaySameCounterpartyTotal,
      contractTotal,
      triggersStoreSecurity,
      triggersVukTevsik,
      triggersMasakKyc,
      triggersMasakEdd,
      smurfingSuspected,
      totalConnectedAmount,
      connectedOrdersCount: connectedOrders.length,
      sameDayOrdersCount: sameDayOrders.length,
      complianceVersion: config.version,
    };
  }
};

/**
 * 5. PRODUCT_STOCK_ENGINE (P01 / P02)
 */
const PRODUCT_STOCK_ENGINE = {
  verifyStockDischarge({ items = [], stockDeductionRecord }) {
    if (!items || items.length === 0) {
      return { verified: false, status: 'FAIL', reason: 'Siparişte ürün kalemi bulunmuyor.' };
    }
    const invalidWeight = items.some(i => i.weightGrams !== undefined && (Number(i.weightGrams) <= 0 || !Number.isFinite(Number(i.weightGrams))));
    if (invalidWeight) {
      return { verified: false, status: 'FAIL', reason: 'DELIVERY_BLOCKED: Sıfır, negatif veya geçersiz gramaj tespit edildi (P01).' };
    }
    if (!stockDeductionRecord || !stockDeductionRecord.dischargedAt || !stockDeductionRecord.referenceNo) {
      return {
        verified: false,
        status: 'DELIVERY_BLOCKED',
        reason: 'DELIVERY_BLOCKED: Stok çıkışı henüz onaylanmadı veya stok düşümü eksik.'
      };
    }
    const unverifiedItems = items.filter(i => !i.sku && !i.lotNumber && !i.serialNumber);
    if (unverifiedItems.length > 0) {
      return {
        verified: false,
        status: 'NOT_CHECKED',
        reason: 'Bazı ürünlerin SKU/lot/seri takibi tanımlı değil.'
      };
    }
    if (!stockDeductionRecord.calibratedScaleId) {
      return {
        verified: false,
        status: 'AWAITING_SCALE_RECORD',
        reason: 'Kalibre terazi tartım kaydı bekleniyor (P01).'
      };
    }
    return {
      verified: true,
      status: 'STOCK_VERIFIED',
      stockDeductionRef: stockDeductionRecord.referenceNo,
      dischargedAt: stockDeductionRecord.dischargedAt,
      calibratedScaleId: stockDeductionRecord.calibratedScaleId,
      itemsCount: items.length,
    };
  }
};

/**
 * 6. INVOICE_ENGINE (GİB e-Arşiv / e-Fatura XML, Özel Matrah 351 & Tutar Uyumu)
 */
const INVOICE_ENGINE = {
  validateInvoice({ invoiceRecord, settledAmount, orderId }) {
    if (!invoiceRecord) {
      return { valid: false, status: 'WITHIN_LEGAL_PERIOD', reason: 'VUK m.231/5 yasal fatura düzenleme süresi içinde.' };
    }
    if (invoiceRecord.usedFallbackLastElement === true) {
      return {
        valid: false,
        status: 'FAIL',
        reason: 'HARD_FAIL: Fatura listesinin son elemanı fallback olarak kullanılamaz (list[length-1] yasağı). Benzersiz invoiceUuid (ETTN) eşleşmesi zorunludur.'
      };
    }
    if (!invoiceRecord.ettn || !invoiceRecord.invoiceNumber) {
      return { valid: false, status: 'FAIL', reason: 'Fatura numarası veya GİB ETTN eksik.' };
    }
    if (!isValidEttn(invoiceRecord.ettn)) {
      return { valid: false, status: 'FAIL', reason: 'Geçersiz GİB ETTN (UUID) formatı.' };
    }
    if (orderId && invoiceRecord.orderId && invoiceRecord.orderId !== orderId) {
      return { valid: false, status: 'MISMATCH', reason: `Fatura sipariş referansı (${invoiceRecord.orderId}) ile işlem (${orderId}) uyuşmuyor.` };
    }

    // Yasaklı ibare kontrolü: ASLA "has altın" kullanılamaz!
    if (hasForbiddenHasAltin(invoiceRecord)) {
      return {
        valid: false,
        status: 'FAIL',
        reason: 'KURAL İHLALİ: Fatura satırlarında veya açıklamalarında yasaklı "has altın" ibaresi kullanılamaz. Özel matrah satırında "Kıymetli Maden Bedeli (Özel Matrah 351 / %0 KDV)" kullanılmalıdır.'
      };
    }

    const invTotalKurus = toKurus(invoiceRecord.payableAmount ?? invoiceRecord.totalAmount ?? 0);
    const payTotalKurus = toKurus(settledAmount ?? 0);

    if (invTotalKurus !== payTotalKurus) {
      return {
        valid: false,
        status: 'MISMATCH',
        reason: `Fatura toplamı (${fromKurus(invTotalKurus).toFixed(2)} TL) ile tahsil edilen tutar (${fromKurus(payTotalKurus).toFixed(2)} TL) uyuşmuyor.`
      };
    }

    // Özel Matrah 351 (%0 KDV) ve İşçilik (%20 KDV) kontrolü
    if (Array.isArray(invoiceRecord.lines)) {
      for (const line of invoiceRecord.lines) {
        if (line.type === 'PRECIOUS_METAL' && Number(line.vatRate || 0) !== 0) {
          return {
            valid: false,
            status: 'FAIL',
            reason: 'Kıymetli Maden Bedeli (Özel Matrah 351) satırında KDV oranı %0 olmalıdır.'
          };
        }
        if (line.type === 'LABOR' && Math.abs(Number(line.vatRate) - 20) > 0.001) {
          return {
            valid: false,
            status: 'FAIL',
            reason: 'İşçilik satırında KDV oranı yalnızca %20 olmalıdır.'
          };
        }
      }
    }

    return {
      valid: true,
      status: 'INVOICE_VERIFIED',
      ettn: invoiceRecord.ettn,
      invoiceNumber: invoiceRecord.invoiceNumber,
      payableAmount: fromKurus(invTotalKurus),
      settledAmount: fromKurus(payTotalKurus),
      currency: invoiceRecord.currency || 'TRY',
    };
  }
};

/**
 * 7. DELIVERY_ENGINE
 */
const DELIVERY_ENGINE = {
  evaluateDeliveryReadiness({ kycStatus, paymentStatus, bankSourceOrigin, stockStatus, invoiceStatus, amlStatus, prePaymentLockPassed }) {
    const blockers = [];
    if (prePaymentLockPassed === false) {
      blockers.push('Ödeme Öncesi Kilit (A01/A02/P01): Ön bilgilendirme, sözleşme veya KVKK onayı eksik.');
    }
    if (kycStatus?.required && !kycStatus?.gatePassed) {
      blockers.push(`KYC Tamamlanmadı: ${kycStatus.reason || 'Zorunlu kimlik verisi eksik.'}`);
    }
    if (paymentStatus !== 'PAYMENT_SETTLED') {
      blockers.push(`Ödeme Kesinleşmedi: Mevcut ödeme durumu: ${paymentStatus}`);
    }
    if (bankSourceOrigin !== 'BANK_ORIGINATED') {
      blockers.push(`Banka Kaynağı Yetersiz: ${bankSourceOrigin || 'MISSING'} — yalnızca BANK_ORIGINATED doğrulanmış kayıt teslimi açar.`);
    }
    if (!stockStatus?.verified) {
      blockers.push(`Stok/Tartım Çıkışı Eksik: ${stockStatus?.reason || 'Stok düşümü veya kalibre terazi tartımı gerçekleşmedi.'}`);
    }
    if (!invoiceStatus?.valid) {
      blockers.push(`Fatura Mutabakatı Başarısız: ${invoiceStatus?.reason || 'GİB ETTN fatura geçerli değil.'}`);
    }
    if (amlStatus === 'RED' || amlStatus === 'REVIEW_HOLD') {
      blockers.push(`AML Blokajı: İşlem şüpheli veya inceleme altında (${amlStatus}).`);
    }

    if (blockers.length > 0) {
      return { ready: false, status: 'DELIVERY_BLOCKED', blockers };
    }
    return { ready: true, status: 'DELIVERY_READY', blockers: [] };
  },

  verifyPhysicalDelivery({ recipientVerification, wetSignedDocument, deliveryProtocolRef, cctvTimestampRef, dualSigned }) {
    if (!wetSignedDocument || !wetSignedDocument.hasSignature || dualSigned === false) {
      return { verified: false, status: 'AWAITING_SIGNATURE', reason: 'Çift ıslak imzalı 06B teslim tutanağı eksik veya taranmamış.' };
    }
    if (!recipientVerification || !recipientVerification.verified) {
      return { verified: false, status: 'AWAITING_ID_CHECK', reason: 'Teslim alan kişinin kimlik teyidi yapılmadı.' };
    }
    return {
      verified: true,
      status: 'DELIVERED',
      deliveredAt: serverNow().utc,
      recipientMasked: maskName(recipientVerification.recipientName),
      protocolRef: deliveryProtocolRef,
      cctvTimestampRef: cctvTimestampRef || null,
    };
  }
};

/**
 * 8. ACCOUNTING_RECON_ENGINE (102/600 kuruşu kuruşuna mutabakat)
 */
const ACCOUNTING_RECON_ENGINE = {
  reconcile({ amount, journalEntry }) {
    if (!journalEntry || !journalEntry.voucherNo || !Array.isArray(journalEntry.entries) || journalEntry.entries.length === 0) {
      return { reconciled: false, status: 'EXTERNAL_ERP', reason: 'Muhasebe yevmiye kaydı (102/600) ayrı ERP üzerinden takip edilmektedir.' };
    }
    const totalDebitKurus = journalEntry.entries.reduce((s, e) => s + toKurus(e.debit || 0), 0);
    const totalCreditKurus = journalEntry.entries.reduce((s, e) => s + toKurus(e.credit || 0), 0);
    const amountKurus = toKurus(amount || 0);

    if (totalDebitKurus !== totalCreditKurus) {
      return { reconciled: false, status: 'MISMATCH', reason: 'Muhasebe yevmiye kaydında borç ve alacak tutarları eşit değil.' };
    }
    if (totalDebitKurus !== amountKurus) {
      return { reconciled: false, status: 'MISMATCH', reason: `Yevmiye tutarı (${fromKurus(totalDebitKurus)}) işlem tutarı (${fromKurus(amountKurus)}) ile uyuşmuyor.` };
    }
    return {
      reconciled: true,
      status: 'ACCOUNTING_RECONCILED',
      voucherNo: journalEntry.voucherNo,
      voucherDate: journalEntry.voucherDate,
      totalDebit: fromKurus(totalDebitKurus),
      totalCredit: fromKurus(totalCreditKurus),
    };
  }
};

/**
 * 9. REFUND_BUYBACK_ENGINE
 */
const REFUND_BUYBACK_ENGINE = {
  evaluateRefund({ originalSenderIban, refundDestinationIban, isSameAccount, legalJustification, amlApproval }) {
    const origNorm = String(originalSenderIban || '').replace(/\s+/g, '').toUpperCase();
    const destNorm = String(refundDestinationIban || '').replace(/\s+/g, '').toUpperCase();
    const isDirectMatch = Boolean(origNorm && destNorm && origNorm === destNorm);

    if (isDirectMatch || isSameAccount) {
      return {
        status: 'REFUND_PERMITTED',
        route: 'ORIGINAL_SOURCE_RETURN',
        riskLevel: 'LOW',
        destinationIbanMasked: maskIBAN(destNorm),
      };
    }

    if (!amlApproval || !legalJustification) {
      return {
        status: 'AML_REVIEW',
        route: 'BLOCKED',
        riskLevel: 'RED',
        reason: 'İade/bozdurma bedelinin orijinal ödeme kaynağından farklı bir hesaba aktarılması MASAK ve AML riski oluşturur; yazılı hukuki gerekçe ve AML Uyum Görevlisi onayı olmadan yapılamaz.',
        destinationIbanMasked: maskIBAN(destNorm),
      };
    }

    return {
      status: 'MANUAL_AML_CLEARED',
      route: 'DIFFERENT_IBAN_AUTHORIZED',
      riskLevel: 'AMBER',
      justification: legalJustification,
      approvalRef: amlApproval.ref,
      destinationIbanMasked: maskIBAN(destNorm),
    };
  }
};

/**
 * 10. SANCTIONS_SCREENING_ENGINE & AML_RISK_ENGINE
 */
const SANCTIONS_SCREENING_ENGINE = {
  screen({ name, tckn, vkn, screeningExecuted = false, checkedAt = null }) {
    if (!screeningExecuted && !name && !tckn && !vkn) {
      return { match: false, status: 'NOT_CHECKED', checkedAt: null };
    }
    const blockedKeywords = ['TEROR', 'SANCTION', 'KARA_LISTE', 'YAPTIRIM'];
    const target = `${name || ''} ${tckn || ''} ${vkn || ''}`.toUpperCase();
    for (const kw of blockedKeywords) {
      if (target.includes(kw)) {
        return { match: true, hit: kw, status: 'SANCTIONS_HIT_HARD_BLOCK', checkedAt: checkedAt || serverNow().utc };
      }
    }
    return {
      match: false,
      status: screeningExecuted ? 'CLEAR' : 'NOT_CHECKED',
      checkedAt: screeningExecuted ? (checkedAt || serverNow().utc) : null,
    };
  }
};

const AML_RISK_ENGINE = {
  evaluate({ payerMatchesCustomer, isThirdParty, sanctionsCheck, kycStatus, amount, connectedAnalysis, bankSourceOrigin, strReviewCompleted = false, date = new Date() }) {
    const config = getComplianceConfig(date);
    const redFlags = [];
    const amberFlags = [];

    if (sanctionsCheck?.match) {
      redFlags.push(`Yaptırım/Malvarlığı Dondurma Eşleşmesi: ${sanctionsCheck.hit}`);
    }

    if (bankSourceOrigin !== 'BANK_ORIGINATED') {
      amberFlags.push(`Banka kaydı kaynağı ${bankSourceOrigin || 'MISSING'}; bağımsız BANK_ORIGINATED kanıt beklenmelidir.`);
    }

    if (isThirdParty || !payerMatchesCustomer) {
      amberFlags.push('Havale gönderen ile sipariş alıcısı farklı (Üçüncü Kişi Ödemesi).');
    }

    if (connectedAnalysis?.smurfingSuspected) {
      amberFlags.push('Bağlantılı işlemler toplamı MASAK eşiğini aşıyor; parçalama (smurfing) incelemesi gereklidir.');
    }

    if (connectedAnalysis?.triggersMasakKyc && !kycStatus?.gatePassed) {
      redFlags.push(`Bağlantılı işlem toplamı MASAK kimlik tespit sınırını (${Number(config.rules.MASAK_KYC_THRESHOLD).toLocaleString('tr-TR')} TL) aştığı halde KYC eksik.`);
    }

    if (Number(amount || 0) >= config.rules.MASAK_ENHANCED_DUE_DILIGENCE_THRESHOLD && !payerMatchesCustomer) {
      redFlags.push('Güçlendirilmiş tedbir (EDD) eşiğinde (500.000 TL+) gönderen ile alıcı kimliği uyuşmuyor.');
    }

    if (redFlags.length > 0) {
      return {
        level: 'RED',
        action: 'REVIEW_HOLD',
        freezeDelivery: true,
        redFlags,
        amberFlags,
        strEvaluationRequired: true,
        strStatus: strReviewCompleted ? 'REVIEWED' : 'IN_REVIEW',
        summary: 'RED != suç hükmü; teslimi durdur, iç AML incelemesi başlat ve tutardan bağımsız MASAK ŞİB değerlendirmesi yap.',
      };
    }

    if (amberFlags.length > 0) {
      return {
        level: 'AMBER',
        action: 'REVIEW_REQUIRED',
        freezeDelivery: false,
        redFlags: [],
        amberFlags,
        strEvaluationRequired: true,
        strStatus: strReviewCompleted ? 'REVIEWED' : 'IN_REVIEW',
        summary: 'İşlem ek inceleme gerektirir; açıklamalar ve ilişkiler doğrulanmalıdır.',
      };
    }

    return {
      level: 'GREEN',
      action: 'PASS',
      freezeDelivery: false,
      redFlags: [],
      amberFlags: [],
      strEvaluationRequired: false,
      strStatus: strReviewCompleted ? 'CLEAR' : 'NOT_CHECKED',
      summary: 'AML kontrolleri tamam, şüpheli işlem göstergesi bulunmuyor.',
    };
  }
};

/**
 * 11. EVIDENCE_PROVENANCE_ENGINE & HASH_AND_TIMESTAMP_ENGINE
 */
const EVIDENCE_PROVENANCE_ENGINE = {
  createRecord({ sourceId, originalFilename, mimeType, sizeBytes, rawContent, sourceOrigin, sourceEventAt }) {
    const hash = sha256(rawContent);
    const now = serverNow();
    return {
      sourceId,
      originalFilename,
      mimeType,
      sizeBytes: sizeBytes ?? Buffer.byteLength(typeof rawContent === 'string' ? rawContent : JSON.stringify(rawContent), 'utf8'),
      sha256: hash,
      sourceEventAt: sourceEventAt || null,
      ingestedAtUtc: now.utc,
      ingestedAtTsi: now.tsi,
      sourceOrigin: sourceOrigin || 'MERCHANT_ENTERED',
      vaultRef: `vault://evox/evidence/${sourceId}/${hash}`,
    };
  }
};

const HASH_AND_TIMESTAMP_ENGINE = {
  computeManifestRoot(sources = [], linkageMatrix = {}) {
    const sortedHashes = sources
      .map(s => s.sha256)
      .filter(Boolean)
      .sort();
    const matrixHash = sha256(linkageMatrix);
    return sha256(sortedHashes.join(':') + '::' + matrixHash);
  },

  verifyTimestampToken(timestampToken) {
    if (!timestampToken || timestampToken.status === 'QUEUED') {
      return { status: 'QUEUED', isVerified: false, reportableStatus: 'Sunucu zaman damgası kuyruğuna alındı', timestampProof: null };
    }
    if (timestampToken.status === 'CALENDAR_STAMPED') {
      return {
        status: 'CALENDAR_STAMPED',
        isVerified: false,
        reportableStatus: 'Bitcoin OpenTimestamps takvim kaydı alındı',
        timestampProof: timestampToken.otsProof || null,
      };
    }
    if (timestampToken.status === 'VERIFIED' && timestampToken.otsProof && timestampToken.anchoredAt) {
      return {
        status: 'VERIFIED',
        isVerified: true,
        reportableStatus: 'VERIFIED (Doğrulandı)',
        otsProof: timestampToken.otsProof,
        anchoredAt: timestampToken.anchoredAt,
      };
    }
    return { status: 'FAIL', isVerified: false, reportableStatus: 'FAIL (Geçersiz Zaman Damgası)' };
  }
};

/**
 * 12. RETENTION_AND_ACCESS_CONTROL
 */
const RETENTION_AND_ACCESS_CONTROL = {
  enforceRetentionPolicy(recordDate = new Date()) {
    const config = getComplianceConfig(recordDate);
    const addYears = (y) => {
      const d = new Date(recordDate);
      d.setFullYear(d.getFullYear() + y);
      return d.toISOString();
    };
    return {
      complianceVersion: config.version,
      distanceSalesUntil: addYears(config.rules.DISTANCE_SALES_RETENTION_YEARS),
      vukUntil: addYears(config.rules.VUK_RETENTION_YEARS),
      masakUntil: addYears(config.rules.MASAK_RETENTION_YEARS),
      ttkUntil: addYears(config.rules.TTK_RETENTION_YEARS),
      cctvMaxDays: config.rules.CCTV_MAX_DAYS,
      legalBasis: 'Mesafeli Satış Yön. m.20 (3 yıl) · VUK m.253 (5 yıl) · 5549 s. MASAK m.8 (8 yıl) · TTK m.82 (10 yıl) · CCTV azami 90 gün.',
    };
  }
};

/**
 * 13. ROLLBACK_AND_CORRECTION_ENGINE (append-only supersede)
 */
const ROLLBACK_AND_CORRECTION_ENGINE = {
  supersedeReport(previousReport, newDetails, actorUser) {
    if (!previousReport) throw new Error('Önceki rapor bulunamadı.');
    const now = serverNow();
    const updatedHistory = (previousReport.auditHistory || []).slice();
    updatedHistory.push({
      action: 'SUPERSEDED',
      previousReportHash: previousReport.manifestRootSha256 || previousReport.hash,
      supersededAtUtc: now.utc,
      supersededAtTsi: now.tsi,
      supersededBy: actorUser || 'SYSTEM_ADMIN',
      reason: newDetails.reason || 'Düzeltme / güncellenmiş delil sunumu',
    });

    const newVersion = {
      ...previousReport,
      ...newDetails,
      version: String(Number(previousReport.version || 1) + 1),
      isSuperseded: false,
      supersedesReportId: previousReport.reportId,
      auditHistory: updatedHistory,
      generatedAtUtc: now.utc,
      generatedAtTsi: now.tsi,
    };

    return {
      previousReportMarked: { ...previousReport, isSuperseded: true, supersededAtUtc: now.utc },
      newReport: newVersion,
    };
  }
};

module.exports = {
  serverNow,
  toKurus,
  fromKurus,
  sha256,
  hasForbiddenHasAltin,
  isValidEttn,
  isValidTCKN,
  isValidVKN,
  maskTCKN,
  maskIBAN,
  maskName,
  CUSTOMER_KYC_ENGINE,
  LEGAL_ENTITY_REPRESENTATION_ENGINE,
  BENEFICIAL_OWNER_ENGINE,
  CONNECTED_TRANSACTION_ENGINE,
  PRODUCT_STOCK_ENGINE,
  INVOICE_ENGINE,
  DELIVERY_ENGINE,
  ACCOUNTING_RECON_ENGINE,
  REFUND_BUYBACK_ENGINE,
  SANCTIONS_SCREENING_ENGINE,
  AML_RISK_ENGINE,
  EVIDENCE_PROVENANCE_ENGINE,
  HASH_AND_TIMESTAMP_ENGINE,
  RETENTION_AND_ACCESS_CONTROL,
  ROLLBACK_AND_CORRECTION_ENGINE,
};
