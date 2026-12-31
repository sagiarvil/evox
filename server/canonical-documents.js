'use strict';

const crypto = require('crypto');
const { maskTCKN, maskIBAN, maskName, serverNow, fromKurus, toKurus, hasForbiddenHasAltin } = require('./shared-core');
const { getComplianceConfig, EVOX_ENTITY } = require('./compliance-config');

function computeSha256(content) {
  const buf = Buffer.isBuffer(content) ? content : Buffer.from(String(content), 'utf8');
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function sanitizeLabel(text) {
  const s = String(text || '—');
  if (hasForbiddenHasAltin(s)) {
    return '[YASAKLI İBARE ENGELLENDİ — Kıymetli Maden Bedeli (Özel Matrah 351 / %0 KDV) kullanılmalıdır]';
  }
  return s;
}

/**
 * EVOX BANK TRANSFER DOSSIER RENDERER
 * (BELGE-E01..E12, EK-E01, EK-E02 — Kanonik 12 Halkalı Matrix & Tam Delil Seti)
 */
function renderBankTransferDossier(data = {}) {
  const rawOrder = data.order || {};
  const rawBank = data.bankTransferRaw || {};
  const rawInvoice = data.invoice || {};
  const rawKyc = data.kyc || {};
  const rawStock = data.stockRecord || {};
  const rawDelivery = data.wetDeliveryRecord || {};
  const rawAccounting = data.accountingEntry || {};
  const rawConnected = data.connectedAnalysis || {};
  const rawAml = data.amlResult || {};
  const rawMatrix = data.matrix || {};
  const rawTimestamp = data.timestampVerification || {};
  const rawSanctions = data.sanctionsResult || {};
  const rawPreConsent = data.preConsent || null;
  const rawSources = Array.isArray(data.ingestedSources) ? data.ingestedSources : [];
  const thirdPartyJustification = data.thirdPartyJustification || null;
  const refundRecord = data.refundRecord || null;
  const twoStageLocks = data.twoStageLocks || {};

  const orderId = rawOrder.id || rawOrder.orderId || 'EVX-TRF-PENDING';
  const orderAmount = Number(rawOrder.amount || rawOrder.total || rawBank.amount || 0);
  const buyerName = rawOrder.customerName || rawOrder.buyerName || rawKyc.fullName || '—';
  const senderName = rawBank.senderName || '';
  const receivingBank = rawBank.receivingBank || EVOX_ENTITY.bankName || 'PENDING';
  const merchantIban = rawBank.merchantIban || EVOX_ENTITY.iban || '';
  const senderIban = rawBank.senderIban || '';
  const srvTime = serverNow();
  const reportTimeUtc = data.reportTimeUtc || srvTime.utc;
  const reportTimeTsi = data.reportTimeTsi || srvTime.tsi;
  const eventDate = rawOrder.createdAt || rawBank.bookingTimestamp || reportTimeUtc;
  const config = getComplianceConfig(eventDate);

  const payerMatchStatus = !senderName
    ? 'NOT_CHECKED'
    : (String(senderName).trim().toLowerCase() === String(buyerName).trim().toLowerCase()
      ? 'EXACT'
      : (thirdPartyJustification ? 'AUTHORIZED' : 'THIRD_PARTY'));

  const bankSourceOrigin = rawBank.sourceOrigin || (Object.keys(rawBank).length ? 'MERCHANT_ENTERED' : 'NOT_CHECKED');
  const settlementLabel = rawBank.settlementStatus === 'SETTLED' && bankSourceOrigin === 'BANK_ORIGINATED'
    ? 'VERIFIED (SETTLED / BANK_ORIGINATED)'
    : (rawBank.settlementStatus === 'SETTLED' ? 'REVIEW (SETTLED ama BANK_ORIGINATED değil)' : 'PENDING');

  const invTotalKurus = rawInvoice.payableAmount !== undefined ? toKurus(rawInvoice.payableAmount) : null;
  const bankTotalKurus = rawBank.amount !== undefined ? toKurus(rawBank.amount) : null;
  const kurusDiff = (invTotalKurus !== null && bankTotalKurus !== null) ? (invTotalKurus - bankTotalKurus) : null;
  const forbiddenInInvoice = hasForbiddenHasAltin(rawInvoice) || hasForbiddenHasAltin(rawOrder.items || []);

  const kycThreshold = config.rules.MASAK_KYC_THRESHOLD;
  const eddThreshold = config.rules.MASAK_ENHANCED_DUE_DILIGENCE_THRESHOLD;
  const vukThreshold = config.rules.EFT_TRANSFER_MASAK_THRESHOLD;
  const secThreshold = config.rules.INTERNAL_SECURITY_STORE_DELIVERY_THRESHOLD;

  const documents = {};

  // BELGE-E01: İşlem ve Delil Kayıt Tutanağı
  documents['BELGE-E01'] = {
    code: 'BELGE-E01',
    canonicalRef: 'BELGE-01',
    title: 'İşlem ve Delil Kayıt Tutanağı',
    package: 'PAKET B',
    legalBasis: '6098 s. TBK m.207 vd., 6100 s. HMK m.193-200, 5549 s. MASAK Kanunu m.5',
    content: `
================================================================================
${EVOX_ENTITY.legalName} — İŞLEM VE DELİL KAYIT TUTANAĞI (BELGE-E01)
================================================================================
Tüzel Kişilik / Tür    : ${EVOX_ENTITY.legalName} · ${EVOX_ENTITY.companyType}
Merkez Adresi          : ${EVOX_ENTITY.address}
Oda / Ana NACE / KTBS  : ${EVOX_ENTITY.chamber} · NACE ${EVOX_ENTITY.naceCode} (${EVOX_ENTITY.naceLabel}) · ${EVOX_ENTITY.licensingAuthority}
Esas Sermaye / Temsil  : ${EVOX_ENTITY.capitalLabel} · Müdür: ${EVOX_ENTITY.soleShareholderDirector} (${EVOX_ENTITY.representation})
Sipariş Referansı      : ${orderId}
Mevzuat Sürümü         : ${config.version} (Yürürlük: ${config.effectiveFrom.slice(0, 10)})
Olay Zamanı (Kaynak)   : ${rawOrder.createdAt || 'PENDING'}
Rapor Zamanı (UTC/TSİ) : ${reportTimeUtc} / ${reportTimeTsi}
Ödeme Kanalı           : YALNIZCA BANKA HAVALESİ / EFT / FAST (Kart/POS Yok)
Tahsilat Tutarı        : ${orderAmount.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} TRY
Müşteri / Alıcı        : ${maskName(buyerName)}
Havale Gönderen        : ${senderName ? maskName(senderName) : 'NOT_CHECKED'}
Alıcı Banka / IBAN     : ${receivingBank} (${merchantIban ? maskIBAN(merchantIban) : 'PENDING'})
Gönderen IBAN (Maskeli): ${senderIban ? maskIBAN(senderIban) : 'PENDING'}
Banka İşlem Ref No     : ${rawBank.bankTransactionReference || 'PENDING'}
Takas & Kesinleşme     : ${settlementLabel}
Ödeme Öncesi Kilit     : ${twoStageLocks.prePaymentLock?.passed ? 'PASS' : 'PENDING'} (${(twoStageLocks.prePaymentLock?.requiredControls || ['A01', 'A02', 'P01']).join('/')})
Teslim Öncesi Kilit    : ${twoStageLocks.preDeliveryLock?.passed ? 'PASS' : 'PENDING'} (${(twoStageLocks.preDeliveryLock?.requiredControls || ['B01', 'C01', 'P01', 'P02', 'V01']).join('/')})
Hukuki Statü           : 6100 s. HMK m.193-200 delil sözleşmesi kapsamında sunucu taraflı değiştirilemez kayıttır.
================================================================================
`.trim()
  };

  // BELGE-E02: KYC / Temsil / Gerçek Faydalanıcı Raporu
  documents['BELGE-E02'] = {
    code: 'BELGE-E02',
    canonicalRef: 'BELGE-04',
    title: 'KYC / Temsil / Gerçek Faydalanıcı Raporu',
    package: 'PAKET B',
    legalBasis: '5549 s. MASAK Kanunu m.4, m.5, m.8, m.15; Tedbirler Yönetmeliği m.6-18',
    content: `
================================================================================
${EVOX_ENTITY.legalName} — KYC & GERÇEK FAYDALANICI RAPORU (BELGE-E02)
================================================================================
Müşteri Adı Soyadı     : ${maskName(buyerName)}
TCKN / VKN (Maskeli)   : ${rawKyc.tckn ? maskTCKN(rawKyc.tckn) : (rawKyc.vkn ? maskTCKN(rawKyc.vkn) : 'PENDING')}
Doğum Tarihi / Yeri    : ${rawKyc.birthDate || 'PENDING'} / ${rawKyc.birthPlace || 'PENDING'}
Uyruk / Belge Türü     : ${rawKyc.nationality || 'NOT_CHECKED'} / ${rawKyc.idDocType || 'PENDING'}
Meslek / Faaliyet      : ${rawKyc.profession || 'PENDING'}
Tüzel Kişi Bilgisi     : ${rawKyc.companyTitle || 'Bireysel Müşteri'}
Temsil Yetki Belgesi   : ${rawKyc.authorityDocument?.type || 'Doğrudan Asil'} (${rawKyc.authorityDocument?.refNumber || 'N/A'})
Gerçek Faydalanıcı     : ${rawKyc.beneficialOwner?.fullName ? maskName(rawKyc.beneficialOwner.fullName) : (rawKyc.ownAccountConfirmed ? 'Kendi nam ve hesabına' : 'PENDING')}
Eşik Kontrolleri       :
  - 12.000 TL Güvenlik : ${orderAmount >= secThreshold ? 'AŞILDI' : 'Eşik altı'}
  - 30.000 TL VUK      : ${orderAmount >= vukThreshold ? 'AŞILDI (Banka tevsiki zorunlu)' : 'Eşik altı'}
  - 370.000 TL MASAK   : ${orderAmount >= kycThreshold ? 'AŞILDI (Zorunlu KYC)' : 'Eşik altı'}
  - 500.000 TL EDD     : ${orderAmount >= eddThreshold ? 'AŞILDI (Güçlendirilmiş tedbir)' : 'Eşik altı'}
KVKK Aydınlatma/Rıza   : 6698 s. KVKK & Kurul Kararı 2026/347 uyarınca aydınlatma ile açık rıza ayrıdır.
Saklama Süresi         : 5549 s. Kanun m.8 uyarınca 8 yıl.
================================================================================
`.trim()
  };

  // BELGE-E03: Banka Havalesi/EFT/FAST Tahsilat Kanıt Raporu
  documents['BELGE-E03'] = {
    code: 'BELGE-E03',
    canonicalRef: 'BELGE-08',
    title: 'Banka Havalesi/EFT/FAST Tahsilat Kanıt Raporu',
    package: 'PAKET B',
    legalBasis: '5411 s. Bankacılık Kanunu, TCMB FAST/EFT Esasları, VUK GT 459/575',
    content: `
================================================================================
${EVOX_ENTITY.legalName} — BANKA TAHSİLAT KANIT RAPORU (BELGE-E03)
================================================================================
Banka Takas Kaydı      : ${settlementLabel}
Tahsilat Tutarı        : ${rawBank.amount !== undefined ? `${Number(rawBank.amount).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TRY (${toKurus(rawBank.amount)} kuruş)` : 'PENDING'}
Banka Referansı        : ${rawBank.bankTransactionReference || 'PENDING'}
Banka Valör Zamanı     : ${rawBank.bookingTimestamp || 'PENDING'}
Kaynak Kökeni          : ${bankSourceOrigin}
Gönderen Banka         : ${rawBank.senderBank || 'NOT_CHECKED'}
Gönderen IBAN (Maskeli): ${senderIban ? maskIBAN(senderIban) : 'PENDING'}
İşlem Açıklaması       : ${rawBank.transactionDescription || '—'}
Kanıt Kuralı           : Müşteri dekontu veya MERCHANT_ENTERED kayıt tek başına PAYMENT_SETTLED sayılamaz.
================================================================================
`.trim()
  };

  // BELGE-E04: Havale-Fatura-Muhasebe Mali Eşleştirme Raporu
  documents['BELGE-E04'] = {
    code: 'BELGE-E04',
    canonicalRef: 'BELGE-09',
    title: 'Havale-Fatura-Muhasebe Mali Eşleştirme Raporu',
    package: 'PAKET B',
    legalBasis: '213 s. VUK m.227-232, m.253 (5 yıl), 3065 s. KDVK m.23/f, 6102 s. TTK m.82 (10 yıl)',
    content: `
================================================================================
${EVOX_ENTITY.legalName} — MALİ EŞLEŞTİRME & FATURA MUTABAKAT RAPORU (BELGE-E04)
================================================================================
GİB Fatura Numarası    : ${rawInvoice.invoiceNumber || 'PENDING'}
ETTN (Benzersiz UUID)  : ${rawInvoice.ettn || 'PENDING'}
Fallback Yasağı        : ${rawInvoice.usedFallbackLastElement ? 'FAIL (list[length-1] yasak)' : 'PASS (Benzersiz UUID eşleşmesi)'}
Fatura Ödenecek Tutar  : ${rawInvoice.payableAmount !== undefined ? `${Number(rawInvoice.payableAmount).toFixed(2)} TRY` : 'PENDING'}
Banka Tahsilat Tutarı  : ${rawBank.amount !== undefined ? `${Number(rawBank.amount).toFixed(2)} TRY` : 'PENDING'}
Kuruş Mutabakatı Farkı : ${kurusDiff !== null ? `${fromKurus(kurusDiff).toFixed(2)} TRY (${kurusDiff === 0 ? 'PASS' : 'MISMATCH'})` : 'NOT_CHECKED'}
Özel Matrah / KDV      : Kıymetli Maden Bedeli (Özel Matrah 351 / %0 KDV) ve İşçilik (%20 KDV) ayrımı uygulanır.
Yasaklı İbare Denetimi : ${forbiddenInInvoice ? 'FAIL (Yasaklı ibare tespit edildi)' : 'PASS'}
Yevmiye Kaydı (102/600): ${rawAccounting.voucherNo || 'PENDING'}
Saklama Süresi         : VUK m.253 (5 yıl) · TTK m.82 (10 yıl)
================================================================================
`.trim()
  };

  // BELGE-E05: Ürün Bireyselleştirme & Stok Çıkış Raporu
  const itemLines = Array.isArray(rawOrder.items) && rawOrder.items.length > 0
    ? rawOrder.items.map((it, idx) =>
      `  ${idx + 1}. [SKU: ${it.sku || 'PENDING'}] ${sanitizeLabel(it.name)} | Adet: ${it.qty || 1} | Gramaj: ${it.weightGrams || 'PENDING'} | Seri/Lot: ${it.lotNumber || it.serialNumber || 'NOT_CHECKED'}`
    ).join('\n')
    : '  PENDING — Ürün kalemi girilmedi.';

  documents['BELGE-E05'] = {
    code: 'BELGE-E05',
    canonicalRef: 'BELGE-06A',
    title: 'Ürün Bireyselleştirme, Kalibre Tartım & Stok Çıkış Raporu (06A)',
    package: 'PAKET C',
    legalBasis: '6502 s. TKHK m.48, Kuyum Ticareti Hakkında Yönetmelik',
    content: `
================================================================================
${EVOX_ENTITY.legalName} — ÜRÜN & STOK ÇIKIŞ RAPORU (BELGE-E05 / 06A)
================================================================================
Sipariş Kalem Adedi    : ${Array.isArray(rawOrder.items) ? rawOrder.items.length : 0}
Stok Çıkış Referansı   : ${rawStock.referenceNo || 'PENDING'}
Stok Düşüm Zamanı      : ${rawStock.dischargedAt || 'PENDING'}
Kalibre Terazi ID      : ${rawStock.calibratedScaleId || 'NOT_CHECKED'}
Ürün Tanımları         :
${itemLines}
================================================================================
`.trim()
  };

  // BELGE-E06A: Ön Bilgilendirme, Mesafeli Sözleşme & KVKK Onay Kaydı
  documents['BELGE-E06A'] = {
    code: 'BELGE-E06A',
    canonicalRef: 'BELGE-02/03/05',
    title: 'Ön Bilgilendirme, Mesafeli Sözleşme & KVKK Kaydı (PAKET A)',
    package: 'PAKET A',
    legalBasis: '6502 s. TKHK m.48, Mesafeli Sözleşmeler Yön. m.5, m.15/1-a, m.20 (3 yıl), 6698 s. KVKK & 2026/347',
    content: `
================================================================================
${EVOX_ENTITY.legalName} — PAKET A ÖDEME ÖNCESİ ONAY KAYDI (BELGE-E06A)
================================================================================
Ön Bilgilendirme (A01) : ${rawPreConsent?.preInfoConfirmedAt ? `VERIFIED (${rawPreConsent.preInfoConfirmedAt})` : 'PENDING'}
Mesafeli Sözleşme (A02): ${rawPreConsent?.contractConfirmedAt ? `VERIFIED (${rawPreConsent.contractConfirmedAt})` : 'PENDING'}
KVKK Aydınlatma        : ${rawPreConsent?.kvkkNoticeAt ? `VERIFIED (${rawPreConsent.kvkkNoticeAt})` : 'PENDING'} (Açık rızadan ayrı sunulmuştur — Kurul Kararı 2026/347)
OTP / SMS Ön Onay Ref  : ${rawPreConsent?.otpLogId || 'NOT_CHECKED'}
Cayma Hakkı Hükmü      : 6502 s. TKHK m.15/1-a uyarınca fiyatı finansal piyasa dalgalanmasına bağlı kıymetli madenlerde cayma istisnası uygulanır; ayıplı mal, teslim edilmeme ve emredici tüketici hakları saklıdır.
Saklama Süresi         : Mesafeli Sözleşmeler Yön. m.20 uyarınca 3 yıl.
================================================================================
`.trim()
  };

  // BELGE-E06B: Fiili Teslim ve Tesellüm Tutanağı
  documents['BELGE-E06B'] = {
    code: 'BELGE-E06B',
    canonicalRef: 'BELGE-06B',
    title: 'Fiili Teslim ve Tesellüm Tutanağı (Çift Islak İmza - 06B)',
    package: 'PAKET C',
    legalBasis: '6098 s. TBK m.207, 6100 s. HMK m.193-200, 6502 s. TKHK m.15/1-a, 5549 s. MASAK m.15',
    content: `
================================================================================
${EVOX_ENTITY.legalName} — FİİLİ TESLİM TUTANAĞI (BELGE-E06B / 06B)
================================================================================
Teslim Tarihi & Saati  : ${rawDelivery.signedAt || 'PENDING'}
Teslim Beyan Kaynağı   : ${rawDelivery.handoverSource || 'PENDING'}${rawDelivery.sameMomentAsPayment ? ' (Ödeme ile aynı an — operatör beyanı)' : ''}
Sunucu Kayıt Zamanı    : ${rawDelivery.serverRecordedAtUtc ? `${rawDelivery.serverRecordedAtUtc} / ${rawDelivery.serverRecordedAtTsi}` : 'PENDING'}
Teslim Alan Kişi       : ${rawDelivery.recipientName ? maskName(rawDelivery.recipientName) : 'PENDING'}
Kimlik Doğrulama       : ${rawDelivery.recipientVerified ? 'VERIFIED' : 'PENDING'}
Çift Islak İmza Durumu : ${rawDelivery.hasSignature && rawDelivery.dualSigned !== false ? 'VERIFIED (Çift ıslak imza)' : 'PENDING'}
Protokol Arşiv No      : ${rawDelivery.protocolRef || 'PENDING'}
CCTV Referansı         : ${rawDelivery.cctvTimestampRef || 'NOT_CHECKED'} (Azami 90 gün saklama)
Yasal Not              : Ayıplı mal ve emredici tüketici hakları saklıdır (6502 s. TKHK).
================================================================================
`.trim()
  };

  // BELGE-E07: TALİMAT — Havale Ödeme ve Teslim Teyit Beyanı
  documents['BELGE-E07'] = {
    code: 'BELGE-E07',
    canonicalRef: 'TALİMAT / BELGE-07',
    title: 'Havale Ödeme ve Teslim Teyit Beyanı (TALİMAT)',
    package: 'PAKET C',
    legalBasis: '6100 s. HMK m.193-200, 6098 s. TBK, 5549 s. MASAK Kanunu m.15, 6502 s. TKHK m.15/1-a',
    content: `
================================================================================
${EVOX_ENTITY.legalName} — HAVALE ÖDEME VE TESLİM TEYİT BEYANI (BELGE-E07 / TALİMAT)
================================================================================
"Siparişe konu kıymetli maden ürünlerini görerek ve kontrol ederek eksiksiz teslim aldım.
Satış bedelini banka havalesi/EFT/FAST yoluyla ödedim.
Ödeme ve satın alma işleminin bana/temsil ettiğim şirkete ait olduğunu beyan ederim."

Adı Soyadı             : ${maskName(buyerName)}
TCKN / VKN (Maskeli)   : ${rawKyc.tckn ? maskTCKN(rawKyc.tckn) : (rawKyc.vkn ? maskTCKN(rawKyc.vkn) : 'PENDING')}
Havale Gönderen        : ${senderName ? maskName(senderName) : 'PENDING'}
Gönderen IBAN (Maskeli): ${senderIban ? maskIBAN(senderIban) : 'PENDING'}
İşlem Sıfatı           : ${rawKyc.ownAccountConfirmed ? 'Kendi nam ve hesabıma' : 'PENDING'}
Yasal Hükümler         : 6100 s. HMK m.193-200, 6098 s. TBK, 5549 s. MASAK m.15, 6502 s. TKHK m.15/1-a (ayıplı mal hakları saklıdır).
Tarih ve Islak İmza    : ${rawDelivery.signedAt || 'PENDING'} — ${rawDelivery.hasSignature ? '[ISLAK İMZA MEVCUTTUR]' : '[PENDING — ISLAK İMZA BEKLENİYOR]'}
================================================================================
`.trim()
  };

  // BELGE-E08: Üçüncü Kişi Ödeme / Gerçek Faydalanıcı İncelemesi
  documents['BELGE-E08'] = {
    code: 'BELGE-E08',
    canonicalRef: 'BELGE-10',
    title: 'Üçüncü Kişi Ödeme / Gerçek Faydalanıcı İncelemesi',
    package: 'PAKET C',
    legalBasis: '5549 s. MASAK Kanunu m.15, Yükümlü Uyum Yönetmeliği m.18',
    content: `
================================================================================
${EVOX_ENTITY.legalName} — ÜÇÜNCÜ KİŞİ & GERÇEK FAYDALANICI İNCELEMESİ (BELGE-E08)
================================================================================
Alıcı / Müşteri        : ${maskName(buyerName)}
Ödeyen / Gönderen      : ${senderName ? maskName(senderName) : 'NOT_CHECKED'}
Ödeyen Eşleşme Durumu  : ${payerMatchStatus}
Hukuki İlişki Gerekçesi: ${thirdPartyJustification || (payerMatchStatus === 'EXACT' ? 'Alıcı ile ödeyen aynı kişidir.' : 'PENDING')}
Gerçek Faydalanıcı     : ${rawKyc.beneficialOwner?.fullName ? maskName(rawKyc.beneficialOwner.fullName) : 'PENDING'}
================================================================================
`.trim()
  };

  // BELGE-E09: İade / Geri Alım / Bozdurma Audit Trail (12)
  documents['BELGE-E09'] = {
    code: 'BELGE-E09',
    canonicalRef: 'BELGE-12',
    title: 'İade / Geri Alım / Bozdurma Audit Trail (12)',
    package: 'PAKET D',
    legalBasis: 'MASAK Fon Transferleri Düzenlemesi, 6502 s. TKHK m.15/1-a',
    content: `
================================================================================
${EVOX_ENTITY.legalName} — İADE / GERİ ALIM DENETİM İZİ (BELGE-E09 / 12)
================================================================================
İade / Geri Alım Talebi: ${refundRecord ? 'MEVCUT' : (data.disputeCheckedAt ? `KAYITLI TALEP YOK (Sorgu: ${data.disputeCheckedAt})` : 'NOT_CHECKED')}
Orijinal Ödeyen IBAN   : ${senderIban ? maskIBAN(senderIban) : 'PENDING'}
Hedef İade IBAN        : ${refundRecord?.destinationIban ? maskIBAN(refundRecord.destinationIban) : 'N/A'}
TKHK m.15/1-a Hükmü    : Fiyatı finansal piyasalardaki dalgalanmalara bağlı kıymetli maden satışlarında şartları oluştuğunda cayma istisnası uygulanır; ayıplı mal ve teslim edilmeme hakları saklıdır.
================================================================================
`.trim()
  };

  // BELGE-E10: Bağlantılı İşlem Analizi (Smurfing)
  documents['BELGE-E10'] = {
    code: 'BELGE-E10',
    canonicalRef: 'BELGE-11A',
    title: 'Bağlantılı İşlem & Smurfing Analizi',
    package: 'PAKET D',
    legalBasis: 'VUK GT 459/575, 5549 s. MASAK Kanunu m.5',
    content: `
================================================================================
${EVOX_ENTITY.legalName} — BAĞLANTILI İŞLEM & SMURFING ANALİZİ (BELGE-E10)
================================================================================
Mevcut İşlem Tutarı    : ${orderAmount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TRY
Aynı Gün Aynı Taraf Top: ${(rawConnected.sameDaySameCounterpartyTotal || orderAmount).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TRY
Kümülatif MASAK Tutarı : ${(rawConnected.totalConnectedAmount || orderAmount).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TRY
Smurfing Şüphesi       : ${rawConnected.smurfingSuspected ? 'REVIEW (Bağlantılı işlemler MASAK eşiğini aşıyor)' : 'CLEAR'}
================================================================================
`.trim()
  };

  // BELGE-E11: AML/MASAK İç Risk Değerlendirmesi
  documents['BELGE-E11'] = {
    code: 'BELGE-E11',
    canonicalRef: 'BELGE-11B',
    title: 'AML/MASAK İç Risk & ŞİB (STR) Değerlendirmesi',
    package: 'PAKET D',
    legalBasis: '5549 s. Kanun m.15, Terörizmin Finansmanının Önlenmesi Kanunu m.4',
    content: `
================================================================================
${EVOX_ENTITY.legalName} — AML / MASAK İÇ RİSK DEĞERLENDİRMESİ (BELGE-E11)
================================================================================
Risk Seviyesi          : ${rawAml.level || 'PENDING'}
Alınan Aksiyon         : ${rawAml.action || 'REVIEW'}
Yaptırım Listesi Tarama: ${rawSanctions.status || 'NOT_CHECKED'}
ŞİB (STR) Değerlendirme: ${rawAml.strStatus || 'NOT_CHECKED'} (Tutardan bağımsız zorunlu değerlendirme)
================================================================================
`.trim()
  };

  // BELGE-E12: 12 Halkalı Linkage Matrix (13)
  documents['BELGE-E12'] = {
    code: 'BELGE-E12',
    canonicalRef: 'BELGE-13',
    title: '12 Halkalı Linkage Matrix (13)',
    package: 'PAKET D',
    legalBasis: 'Kurumsal Çapraz Denetim, Adli Bilişim & İspat Hukuku (HMK m.193-200)',
    content: `
================================================================================
${EVOX_ENTITY.legalName} — 12 HALKALI LINKAGE MATRIX (BELGE-E12 / 13)
================================================================================
Halka 01 (Kişi -> KYC)                 : [ ${rawMatrix.link01_personToKyc || 'NOT_CHECKED'} ]
Halka 02 (Kişi -> Temsil Yetkisi)      : [ ${rawMatrix.link02_personToRepresentation || 'NOT_CHECKED'} ]
Halka 03 (Müşteri -> Havale Gönderen)  : [ ${rawMatrix.link03_customerToSender || 'NOT_CHECKED'} ]
Halka 04 (Havale Gönderen -> Banka)    : [ ${rawMatrix.link04_senderToBankRecord || 'NOT_CHECKED'} ]
Halka 05 (Banka Transferi -> Sipariş)  : [ ${rawMatrix.link05_bankTransferToOrder || 'NOT_CHECKED'} ]
Halka 06 (Sipariş -> Fatura ETTN)      : [ ${rawMatrix.link06_orderToInvoice || 'NOT_CHECKED'} ]
Halka 07 (Fatura -> Ürün)              : [ ${rawMatrix.link07_invoiceToProduct || 'NOT_CHECKED'} ]
Halka 08 (Ürün -> Stok/Tartım)         : [ ${rawMatrix.link08_productToStock || 'NOT_CHECKED'} ]
Halka 09 (Ürün -> Fiziki Teslim)       : [ ${rawMatrix.link09_productToPhysicalDelivery || 'NOT_CHECKED'} ]
Halka 10 (Teslim -> Gerçek Kişi)       : [ ${rawMatrix.link10_deliveryToNaturalPerson || 'NOT_CHECKED'} ]
Halka 11 (Banka -> 102/600 Muhasebe)   : [ ${rawMatrix.link11_bankToAccounting || 'NOT_CHECKED'} ]
Halka 12 (İade/Geri Alım -> Orijinal)  : [ ${rawMatrix.link12_refundToOriginalPayer || 'N/A'} ]
--------------------------------------------------------------------------------
GENEL STATÜ: ${Object.values(rawMatrix).length > 0 && Object.values(rawMatrix).every(v => v === 'PASS' || v === 'N/A') ? 'VERIFIED' : 'PENDING / REVIEW'}
================================================================================
`.trim()
  };

  // EK-E02: Evrak Dizini (SOURCE-E01..E11)
  const sourceIndexLines = rawSources.length > 0
    ? rawSources.map(s => `  - ${s.sourceId} | ${s.originalFilename} | ${s.sourceOrigin} | SHA-256: ${s.sha256}`).join('\n')
    : '  PENDING — Henüz ham kaynak evrak (SOURCE-E01..E11) yüklenmedi.';

  documents['EK-E02'] = {
    code: 'EK-E02',
    canonicalRef: 'EK-02',
    title: 'Evrak Dizini (SOURCE-E01..E11)',
    package: 'PAKET C',
    legalBasis: 'Adli Bilişim Delil Bütünlüğü ve Provenance Standardı',
    content: `
================================================================================
${EVOX_ENTITY.legalName} — EVRAK DİZİNİ (EK-E02)
================================================================================
Toplam Ham Kaynak      : ${rawSources.length}
${sourceIndexLines}
================================================================================
`.trim()
  };

  // Her belgenin gerçek baytlarından SHA-256 hesapla
  const documentHashes = {};
  for (const [code, doc] of Object.entries(documents)) {
    doc.sha256 = computeSha256(doc.content);
    doc.sizeBytes = Buffer.byteLength(doc.content, 'utf8');
    documentHashes[code] = doc.sha256;
  }

  // EK-E01: Kriptografik Hash & Zaman Damgası Manifestosu
  const sortedHashes = Object.keys(documentHashes).sort().map(k => `${k}:${documentHashes[k]}`).join('\n');
  const manifestRootSha256 = computeSha256(sortedHashes);

  documents['EK-E01'] = {
    code: 'EK-E01',
    canonicalRef: 'EK-01',
    title: 'Kriptografik Hash & Zaman Damgası Manifestosu',
    package: 'PAKET D',
    legalBasis: '5070 s. Elektronik İmza Kanunu, RFC 3161 / OpenTimestamps Standartları',
    content: `
================================================================================
${EVOX_ENTITY.legalName} — KRİPTOGRAFİK HASH & ZAMAN DAMGASI MANİFESTOSU (EK-E01)
================================================================================
Sipariş Referansı      : ${orderId}
Rapor Zamanı (UTC/TSİ) : ${reportTimeUtc} / ${reportTimeTsi}
Manifesto Kök Özeti    : ${manifestRootSha256}
Zaman Damgası Statüsü  : ${rawTimestamp.reportableStatus || 'PENDING (Doğrulanmadı)'}
Algoritma              : SHA-256 (NIST FIPS 180-4)
Belge Özetleri         :
${sortedHashes}
--------------------------------------------------------------------------------
Saklama Süreleri       : Mesafeli satış 3 yıl · VUK 5 yıl · MASAK 8 yıl · TTK 10 yıl · CCTV azami 90 gün.
================================================================================
`.trim()
  };

  documents['EK-E01'].sha256 = computeSha256(documents['EK-E01'].content);
  documents['EK-E01'].sizeBytes = Buffer.byteLength(documents['EK-E01'].content, 'utf8');
  documentHashes['EK-E01'] = documents['EK-E01'].sha256;

  return {
    orderId,
    entity: EVOX_ENTITY.legalName,
    engineType: 'BANK_TRANSFER_ENGINE',
    complianceVersion: config.version,
    manifestRootSha256,
    documents,
    documentHashes,
    documentCount: Object.keys(documents).length,
    reportTimeUtc,
    reportTimeTsi,
  };
}

module.exports = {
  renderBankTransferDossier,
  computeSha256,
};
