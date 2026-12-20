'use strict';

const {
  serverNow,
  toKurus,
  hasForbiddenHasAltin,
  maskTCKN,
  CUSTOMER_KYC_ENGINE,
  LEGAL_ENTITY_REPRESENTATION_ENGINE,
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
} = require('./shared-core');
const { getComplianceConfig, EVOX_ENTITY } = require('./compliance-config');
const { renderBankTransferDossier } = require('./canonical-documents');

const BANK_STATES = [
  'DRAFT',
  'KYC_PENDING',
  'KYC_VERIFIED',
  'PAYMENT_PENDING',
  'PAYMENT_SETTLED',
  'INVOICE_VERIFIED',
  'STOCK_VERIFIED',
  'DELIVERY_READY',
  'COMPLETED',
  'DELIVERED',
  'ACCOUNTING_RECONCILED',
  'ARCHIVED',
  'REVIEW_HOLD',
  'STR_REVIEW',
  'REJECTED',
];

function generateBankTransferDeclarationText(params = {}) {
  const buyerName = params.buyerName || '................................';
  const buyerTckn = params.buyerTckn ? maskTCKN(params.buyerTckn) : '................................';
  const phone = params.phone || '................................';
  const profession = params.profession || '................................';
  const address = params.address || '................................';
  const companyTitle = params.companyTitle || '—';
  const companyVkn = params.companyVkn ? maskTCKN(params.companyVkn) : '—';
  const senderName = params.senderName || buyerName;
  const ibanLast4 = params.ibanLast4 || (params.senderIban ? String(params.senderIban).slice(-4) : '....');
  const capacity = params.capacity || 'Kendi nam ve hesabıma';
  const orderRef = params.orderRef || params.orderId || '........';
  const now = serverNow();

  return {
    title: 'BANKA HAVALESİ / EFT / FAST ÖDEME VE TESLİMAT BEYANNAMESİ',
    legalNotice: '6100 s. HMK m.193-200, 6098 s. TBK, 5549 s. MASAK Kanunu m.15 ve 6502 s. TKHK m.15/1-a (ayıplı mal ve emredici tüketici hakları saklıdır) uyarınca yasal delil beyanıdır.',
    declarationText: 'Siparişe konu kıymetli maden ürünlerini görerek ve kontrol ederek eksiksiz teslim aldım. Satış bedelini banka havalesi/EFT/FAST yoluyla ödedim. Ödeme ve satın alma işleminin bana/temsil ettiğim şirkete ait olduğunu beyan ederim.',
    fields: {
      buyerName,
      buyerTckn,
      phone,
      profession,
      address,
      companyTitle,
      companyVkn,
      senderName,
      ibanLast4,
      capacity,
      orderRef,
      serverUtc: now.utc,
      serverTsi: now.tsi,
    },
    signatureBlock: {
      buyerSign: 'MÜŞTERİ / TESLİM ALAN (Islak İmza): ................................',
      storeSign: `${EVOX_ENTITY.legalName} YETKİLİ KAŞE & İMZA: ................................`
    }
  };
}

class BankTransferEngine {
  constructor(options = {}) {
    this.options = options;
  }

  processOrderEvidence(input = {}) {
    const {
      order,
      bankTransferRaw,
      invoice,
      kyc,
      stockRecord,
      wetDeliveryRecord,
      accountingEntry,
      historicalOrders = [],
      refundRecord,
      timestampToken,
      preConsent,
      sanctionsScreeningExecuted = false,
      strReviewCompleted = false,
      thirdPartyJustification,
      cctvTimestampRef,
      disputeCheckedAt,
      evaluationDate,
    } = input;

    const now = serverNow();
    const effectiveDate = evaluationDate || order?.createdAt || now.utc;
    const config = getComplianceConfig(effectiveDate);
    const errors = [];
    const warnings = [];

    const orderAmount = Number(order?.amount || order?.total || 0);
    const orderAmountKurus = toKurus(orderAmount);
    const orderId = order?.id || order?.orderId || `EVX-TRF-${now.epochMs}`;
    const buyerName = order?.customerName || order?.buyerName || kyc?.fullName || '';
    const isCompany = Boolean(order?.isCompany || kyc?.companyTitle || order?.companyTitle);

    // --- ADIM 1: HAM KAYNAKLARIN INGESTION & PROVENANCE (SOURCE-E01..E11) ---
    const ingestedSources = [];

    if (bankTransferRaw) {
      ingestedSources.push(EVIDENCE_PROVENANCE_ENGINE.createRecord({
        sourceId: 'SOURCE-E01',
        originalFilename: 'bank_incoming_statement.json',
        mimeType: 'application/json',
        rawContent: bankTransferRaw,
        sourceOrigin: bankTransferRaw.sourceOrigin || 'MERCHANT_ENTERED',
        sourceEventAt: bankTransferRaw.bookingTimestamp || null,
      }));
    }
    if (invoice) {
      ingestedSources.push(EVIDENCE_PROVENANCE_ENGINE.createRecord({
        sourceId: 'SOURCE-E02',
        originalFilename: `invoice_${invoice.ettn || invoice.invoiceNumber || 'draft'}.json`,
        mimeType: 'application/json',
        rawContent: invoice,
        sourceOrigin: 'GIB_EARSIV',
        sourceEventAt: invoice.issueDate || null,
      }));
    }
    if (kyc) {
      ingestedSources.push(EVIDENCE_PROVENANCE_ENGINE.createRecord({
        sourceId: 'SOURCE-E03',
        originalFilename: 'customer_kyc_data.json',
        mimeType: 'application/json',
        rawContent: kyc,
        sourceOrigin: 'STORE_SYSTEM',
        sourceEventAt: kyc.verifiedAt || null,
      }));
    }

    const declaration = generateBankTransferDeclarationText({
      buyerName,
      buyerTckn: kyc?.tckn,
      phone: order?.phone || kyc?.phone,
      profession: kyc?.profession,
      address: order?.address || kyc?.address,
      companyTitle: kyc?.companyTitle,
      companyVkn: kyc?.vkn,
      senderName: bankTransferRaw?.senderName,
      senderIban: bankTransferRaw?.senderIban,
      orderRef: orderId,
    });
    ingestedSources.push(EVIDENCE_PROVENANCE_ENGINE.createRecord({
      sourceId: 'SOURCE-E04',
      originalFilename: 'signed_bank_transfer_purchase_declaration.json',
      mimeType: 'application/json',
      rawContent: declaration,
      sourceOrigin: 'STORE_SYSTEM',
      sourceEventAt: now.utc,
    }));

    if (stockRecord) {
      ingestedSources.push(EVIDENCE_PROVENANCE_ENGINE.createRecord({
        sourceId: 'SOURCE-E05',
        originalFilename: 'product_stock_discharge.json',
        mimeType: 'application/json',
        rawContent: stockRecord,
        sourceOrigin: 'STORE_SYSTEM',
        sourceEventAt: stockRecord.dischargedAt || null,
      }));
    }
    if (preConsent) {
      ingestedSources.push(EVIDENCE_PROVENANCE_ENGINE.createRecord({
        sourceId: 'SOURCE-E06',
        originalFilename: 'pre_consent_otp_log.json',
        mimeType: 'application/json',
        rawContent: preConsent,
        sourceOrigin: 'SERVER_OTP_LOG',
        sourceEventAt: preConsent.preInfoConfirmedAt || null,
      }));
    }
    if (wetDeliveryRecord) {
      ingestedSources.push(EVIDENCE_PROVENANCE_ENGINE.createRecord({
        sourceId: 'SOURCE-E08',
        originalFilename: 'wet_signed_delivery_protocol.json',
        mimeType: 'application/json',
        rawContent: wetDeliveryRecord,
        sourceOrigin: 'STORE_SYSTEM',
        sourceEventAt: wetDeliveryRecord.signedAt || null,
      }));
    }
    if (accountingEntry) {
      ingestedSources.push(EVIDENCE_PROVENANCE_ENGINE.createRecord({
        sourceId: 'SOURCE-E09',
        originalFilename: 'journal_entry_102_600.json',
        mimeType: 'application/json',
        rawContent: accountingEntry,
        sourceOrigin: 'STORE_SYSTEM',
        sourceEventAt: accountingEntry.voucherDate || null,
      }));
    }
    if (refundRecord) {
      ingestedSources.push(EVIDENCE_PROVENANCE_ENGINE.createRecord({
        sourceId: 'SOURCE-E11',
        originalFilename: 'refund_buyback_record.json',
        mimeType: 'application/json',
        rawContent: refundRecord,
        sourceOrigin: 'STORE_SYSTEM',
        sourceEventAt: refundRecord.requestedAt || null,
      }));
    }

    // --- ADIM 2: BANKA TAHSİLAT KİLİDİ (BANK_ORIGINATED) ---
    const bankSourceOrigin = bankTransferRaw?.sourceOrigin || 'MISSING';
    const bankAmountKurus = bankTransferRaw ? toKurus(bankTransferRaw.amount || 0) : 0;
    const isBankOriginated = bankSourceOrigin === 'BANK_ORIGINATED';
    const hasRequiredBankFields = Boolean(
      bankTransferRaw?.bankTransactionReference &&
      bankTransferRaw?.bookingTimestamp &&
      bankTransferRaw?.senderName &&
      bankTransferRaw?.senderIban
    );
    const isAmountExact = bankTransferRaw ? (bankAmountKurus === orderAmountKurus && orderAmountKurus > 0) : false;
    const isPaymentSettled = Boolean(
      bankTransferRaw &&
      bankTransferRaw.settlementStatus === 'SETTLED' &&
      isBankOriginated &&
      hasRequiredBankFields &&
      isAmountExact
    );

    if (!bankTransferRaw) {
      errors.push('PAYMENT_UNVERIFIED: Banka tahsilat kaydı (BANK_ORIGINATED) bulunamadı.');
    } else if (!isBankOriginated) {
      warnings.push(`BANK_SOURCE_WARNING: source_origin = ${bankSourceOrigin} tek başına PAYMENT_SETTLED sayılamaz; banka API/ekstre/MT940 doğrulaması beklenmelidir.`);
    } else if (!isAmountExact) {
      errors.push('PAYMENT_AMOUNT_MISMATCH: Banka tutarı ile sipariş tutarı kuruşu kuruşuna eşleşmiyor.');
    } else if (!hasRequiredBankFields) {
      errors.push('PAYMENT_FIELDS_MISSING: Banka işlem referansı, gönderen adı, IBAN veya valör zamanı eksik.');
    }

    // --- ADIM 3: GÖNDEREN / ALICI & ÜÇÜNCÜ KİŞİ KONTROLÜ ---
    const senderNameClean = String(bankTransferRaw?.senderName || '').trim().toLowerCase();
    const buyerNameClean = String(buyerName || '').trim().toLowerCase();
    const isPayerMatch = Boolean(
      senderNameClean && buyerNameClean && (
        senderNameClean === buyerNameClean ||
        senderNameClean.includes(buyerNameClean) ||
        buyerNameClean.includes(senderNameClean)
      )
    );
    const isSenderAnonymous = Boolean(bankTransferRaw && (!senderNameClean || senderNameClean.includes('bilinmeyen') || senderNameClean.includes('anonim')));

    let thirdPartyStatus = 'NOT_CHECKED';
    if (bankTransferRaw) {
      if (isSenderAnonymous) thirdPartyStatus = 'UNKNOWN';
      else if (isPayerMatch) thirdPartyStatus = 'EXACT';
      else thirdPartyStatus = thirdPartyJustification ? 'AUTHORIZED' : 'THIRD_PARTY';
    }

    let companyAuthorityReviewRequired = false;
    if (isCompany && bankTransferRaw && bankTransferRaw.senderType !== 'LEGAL_ENTITY' && !thirdPartyJustification) {
      companyAuthorityReviewRequired = true;
    }

    // --- ADIM 4: YASAKLI İBARE (V01) & ÇEKİRDEK MOTORLAR ---
    const forbiddenDetected = hasForbiddenHasAltin(invoice) || hasForbiddenHasAltin(order?.items || []) || hasForbiddenHasAltin(order?.description || '');
    if (forbiddenDetected) {
      errors.push('FORBIDDEN_WORDING_FAIL: "has altın" ibaresi fatura, ürün, açıklama veya raporda KESİNLİKLE YASAKTIR.');
    }

    const sanctionsResult = SANCTIONS_SCREENING_ENGINE.screen({
      name: buyerName || bankTransferRaw?.senderName,
      tckn: kyc?.tckn,
      vkn: kyc?.vkn,
      screeningExecuted: Boolean(sanctionsScreeningExecuted),
    });

    const connectedAnalysis = CONNECTED_TRANSACTION_ENGINE.analyze({
      currentOrder: {
        ...order,
        customerRef: buyerName,
        amount: orderAmount,
        buyerTckn: kyc?.tckn,
        senderIban: bankTransferRaw?.senderIban,
        paymentMethod: 'EFT',
      },
      historicalOrders,
      date: effectiveDate,
    });

    const kycGateResult = CUSTOMER_KYC_ENGINE.evaluateKycGate({
      totalAmount: Math.max(orderAmount, connectedAnalysis.totalConnectedAmount),
      customerType: isCompany ? 'LEGAL_ENTITY' : 'NATURAL_PERSON',
      kycData: kyc,
      isOngoingRelationship: historicalOrders.length > 0,
      hasStrSuspicion: sanctionsResult.match,
      date: effectiveDate,
    });

    let repResult = { verified: true, status: 'N/A' };
    if (isCompany) {
      repResult = LEGAL_ENTITY_REPRESENTATION_ENGINE.verifyRepresentation({
        legalEntityKyc: kyc,
        representative: kyc?.representative,
        authorityDoc: kyc?.authorityDocument,
        orderAmount,
      });
    }

    const stockGateResult = PRODUCT_STOCK_ENGINE.verifyStockDischarge({
      items: order?.items || [],
      stockDeductionRecord: stockRecord,
    });

    const invoiceGateResult = INVOICE_ENGINE.validateInvoice({
      invoiceRecord: invoice,
      settledAmount: bankTransferRaw ? bankTransferRaw.amount : orderAmount,
      orderId,
    });

    // --- İKİ KADEMELİ GÜVENLİK KİLİDİ ---
    const prePaymentLockPassed = Boolean(
      preConsent?.preInfoConfirmedAt &&
      preConsent?.contractConfirmedAt &&
      preConsent?.kvkkNoticeAt &&
      Array.isArray(order?.items) && order.items.length > 0
    );

    const amlResult = AML_RISK_ENGINE.evaluate({
      payerMatchesCustomer: isPayerMatch,
      isThirdParty: bankTransferRaw ? !isPayerMatch : false,
      sanctionsCheck: sanctionsResult,
      kycStatus: kycGateResult,
      amount: orderAmount,
      connectedAnalysis,
      bankSourceOrigin,
      strReviewCompleted,
      date: effectiveDate,
    });

    const deliveryReadiness = DELIVERY_ENGINE.evaluateDeliveryReadiness({
      kycStatus: kycGateResult,
      paymentStatus: isPaymentSettled ? 'PAYMENT_SETTLED' : 'PAYMENT_PENDING',
      bankSourceOrigin,
      stockStatus: stockGateResult,
      invoiceStatus: invoiceGateResult,
      amlStatus: amlResult.level === 'RED' ? 'RED' : (amlResult.action === 'REVIEW_HOLD' ? 'REVIEW_HOLD' : 'GREEN'),
      prePaymentLockPassed,
    });

    const preDeliveryLockPassed = Boolean(
      isPaymentSettled &&
      kycGateResult.gatePassed &&
      invoiceGateResult.valid &&
      stockGateResult.verified &&
      !forbiddenDetected &&
      !sanctionsResult.match &&
      amlResult.level !== 'RED'
    );

    const twoStageLocks = {
      prePaymentLock: {
        requiredControls: ['A01', 'A02', 'P01'],
        passed: prePaymentLockPassed,
        status: prePaymentLockPassed ? 'PASS' : 'PENDING',
      },
      preDeliveryLock: {
        requiredControls: ['B01', 'C01', 'P01', 'P02', 'V01'],
        passed: preDeliveryLockPassed,
        status: preDeliveryLockPassed ? 'PASS' : 'PENDING',
        blockers: deliveryReadiness.blockers,
      },
    };

    const physicalDeliveryResult = wetDeliveryRecord
      ? DELIVERY_ENGINE.verifyPhysicalDelivery({
        recipientVerification: {
          verified: Boolean(wetDeliveryRecord.recipientVerified),
          recipientName: wetDeliveryRecord.recipientName || buyerName
        },
        wetSignedDocument: { hasSignature: Boolean(wetDeliveryRecord.hasSignature) },
        dualSigned: wetDeliveryRecord.dualSigned !== false,
        deliveryProtocolRef: wetDeliveryRecord.protocolRef || `PRT-${orderId}`,
        cctvTimestampRef,
      })
      : { verified: false, status: 'PENDING' };

    const accountingReconResult = ACCOUNTING_RECON_ENGINE.reconcile({
      amount: orderAmount,
      journalEntry: accountingEntry,
    });

    const refundResult = refundRecord
      ? REFUND_BUYBACK_ENGINE.evaluateRefund({
        originalSenderIban: bankTransferRaw?.senderIban,
        refundDestinationIban: refundRecord.destinationIban,
        isSameAccount: refundRecord.isSameAccount,
        legalJustification: refundRecord.justification,
        amlApproval: refundRecord.amlApproval,
      })
      : null;

    const timestampVerification = HASH_AND_TIMESTAMP_ENGINE.verifyTimestampToken(timestampToken);

    // --- ADIM 5: 12 HALKALI LINKAGE MATRIX ---
    const matrix = {
      link01_personToKyc: kycGateResult.required ? (kycGateResult.gatePassed ? 'PASS' : 'FAIL') : (kyc ? 'PASS' : 'NOT_CHECKED'),
      link02_personToRepresentation: isCompany ? (repResult.verified ? 'PASS' : 'FAIL') : 'N/A',
      link03_customerToSender: !bankTransferRaw ? 'NOT_CHECKED' : (isPayerMatch ? 'PASS' : (thirdPartyJustification ? 'REVIEW' : 'MISMATCH')),
      link04_senderToBankRecord: !bankTransferRaw ? 'PENDING' : (isPaymentSettled ? 'PASS' : (isBankOriginated ? 'MISMATCH' : 'REVIEW')),
      link05_bankTransferToOrder: !bankTransferRaw ? 'PENDING' : (isAmountExact ? 'PASS' : 'MISMATCH'),
      link06_orderToInvoice: !invoice ? 'PENDING' : (invoiceGateResult.valid ? 'PASS' : (invoiceGateResult.status === 'MISMATCH' ? 'MISMATCH' : 'FAIL')),
      link07_invoiceToProduct: (!invoice || !order?.items?.length) ? 'PENDING' : (forbiddenDetected ? 'FAIL' : 'PASS'),
      link08_productToStock: stockGateResult.verified ? 'PASS' : (stockGateResult.status === 'NOT_CHECKED' ? 'NOT_CHECKED' : (stockGateResult.status === 'PENDING' ? 'PENDING' : 'FAIL')),
      link09_productToPhysicalDelivery: physicalDeliveryResult.verified ? 'PASS' : 'PENDING',
      link10_deliveryToNaturalPerson: physicalDeliveryResult.verified ? 'PASS' : 'PENDING',
      link11_bankToAccounting: accountingReconResult.reconciled ? 'PASS' : (accountingReconResult.status === 'MISMATCH' ? 'MISMATCH' : 'PENDING'),
      link12_refundToOriginalPayer: refundResult ? (refundResult.status === 'REFUND_PERMITTED' ? 'PASS' : (refundResult.status === 'MANUAL_AML_CLEARED' ? 'REVIEW' : 'FAIL')) : 'N/A',
    };

    // --- ADIM 6: DURUM MAKİNESİ ---
    let state = 'DRAFT';
    if (!kycGateResult.gatePassed && kycGateResult.required) {
      state = 'KYC_PENDING';
    } else if (!isPaymentSettled) {
      state = 'PAYMENT_PENDING';
    } else if (!invoiceGateResult.valid) {
      state = 'PAYMENT_SETTLED';
    } else if (!stockGateResult.verified) {
      state = 'INVOICE_VERIFIED';
    } else if (!physicalDeliveryResult.verified) {
      state = preDeliveryLockPassed ? 'DELIVERY_READY' : 'STOCK_VERIFIED';
    } else if (!accountingReconResult.reconciled) {
      state = 'DELIVERED';
    } else if (preDeliveryLockPassed && physicalDeliveryResult.verified && accountingReconResult.reconciled) {
      state = 'COMPLETED';
    }

    if (
      amlResult.action === 'REVIEW_HOLD' ||
      sanctionsResult.match ||
      isSenderAnonymous ||
      companyAuthorityReviewRequired ||
      forbiddenDetected ||
      (thirdPartyStatus === 'THIRD_PARTY' && orderAmount >= config.rules.MASAK_KYC_THRESHOLD)
    ) {
      state = 'REVIEW_HOLD';
    }

    const retentionPolicy = RETENTION_AND_ACCESS_CONTROL.enforceRetentionPolicy(effectiveDate);
    const canonicalDossier = renderBankTransferDossier({
      order,
      bankTransferRaw,
      invoice,
      kyc,
      stockRecord,
      wetDeliveryRecord,
      accountingEntry,
      connectedAnalysis,
      amlResult,
      sanctionsResult,
      preConsent,
      ingestedSources,
      matrix,
      timestampVerification,
      thirdPartyJustification,
      refundRecord,
      twoStageLocks,
      disputeCheckedAt,
      reportTimeUtc: now.utc,
      reportTimeTsi: now.tsi,
    });

    return {
      orderId,
      entity: EVOX_ENTITY.legalName,
      engineType: 'BANK_TRANSFER_ENGINE',
      complianceVersion: config.version,
      state,
      twoStageLocks,
      deliveryReadiness,
      linkageMatrix: matrix,
      isGreenCandidate: state === 'COMPLETED' && amlResult.level === 'GREEN' && !forbiddenDetected,
      amlResult,
      sanctionsResult,
      connectedAnalysis,
      kycGateResult,
      invoiceGateResult,
      stockGateResult,
      accountingReconResult,
      refundResult,
      errors,
      warnings,
      retentionPolicy,
      timestampStatus: timestampVerification.status,
      timestampReportableStatus: timestampVerification.reportableStatus,
      manifestRootSha256: canonicalDossier.manifestRootSha256,
      derivedDocuments: canonicalDossier.documents,
      documentHashes: canonicalDossier.documentHashes,
      documentCount: canonicalDossier.documentCount,
      ingestedSources,
      ingestedSourcesCount: ingestedSources.length,
      evaluatedAtUtc: now.utc,
      evaluatedAtTsi: now.tsi,
    };
  }
}

module.exports = {
  BankTransferEngine,
  BANK_STATES,
  generateBankTransferDeclarationText,
};
