'use strict';

/**
 * EVOX KIYMETLİ MADENLER TİCARET LİMİTED ŞİRKETİ
 * SÜRÜMLÜ MEVZUAT, EŞİK VE SAKLAMA MOTORU (HUKUKİ ALTYAPI V3.0)
 * Tüm eşikler, vergi/uyum kuralları ve saklama süreleri işlem tarihine (valid_from / valid_to)
 * göre deterministik olarak çözümlenir; kod içine tekil sabit sayı gömülmez.
 * Ödeme Kanalı: YALNIZCA Banka Havalesi / EFT / FAST (kart / sanal POS yok).
 */

const EVOX_ENTITY = Object.freeze({
  legalName: 'EVOX KIYMETLİ MADENLER TİCARET LİMİTED ŞİRKETİ',
  shortName: 'EVOX Kıymetli Madenler',
  companyType: 'Tek Ortaklı Limited Şirket (6102 s. TTK)',
  duration: 'Belirsiz süreli',
  paymentChannels: Object.freeze(['BANK_TRANSFER', 'EFT', 'FAST']),
  salesChannels: Object.freeze(['PHYSICAL_STORE', 'ORDER_BASED_PHYSICAL_SALE', 'REMOTE_ORDER_STORE_PICKUP']),
  cardPosEnabled: false,
  isWebsiteEcommerce: false,
  affiliatedWithBelgin: false,
  orderBasedSaleArticle: 'Madde 4.3.4',
  naceCode: '47.77.01',
  naceLabel: 'Perakende kuyumculuk',
  secondaryNaceCodes: Object.freeze(['46.82.03', '46.48.01', '47.77.03', '47.77.02', '62.10.00', '70.20.01']),
  excludedNaceCodes: Object.freeze(['47.12.01']),
  separatePremisesNaceCodes: Object.freeze(['62.10.00', '70.20.01']),
  conditionalMinistryApprovalNaceCodes: Object.freeze(['46.82.03']),
  chamber: 'İzmir Ticaret Odası (İZTO)',
  esnafChamberRegistrationRequired: false,
  licensingAuthority: 'İzmir Ticaret İl Müdürlüğü (KTBS)',
  ktbsPortal: 'https://ktbs.ticaret.gov.tr/',
  ktbsPortalUrl: 'https://ktbs.ticaret.gov.tr/',
  ktbsAnnualFee2026Try: 60000,
  capitalTry: 5000000,
  capitalLabel: '5.000.000,00 TL (200.000 pay × 25,00 TL — Kuruluş Sözleşmesi Madde 6)',
  shareCount: 200000,
  shareNominalTry: 25,
  capitalPaymentTermMonths: 24,
  soleShareholderDirector: 'Semih Sonbahar',
  soleShareholderRatio: 100,
  representation: 'Münferit imza ile temsil ve ilzam (görev süresi belirsiz)',
  deliveryPolicy: 'Yalnızca mağazada müşteriyle birlikte kontrolden sonra elden teslim (kargo/kurye/adrese teslim kapalı)',
  article434Scope: 'Kuruluş Sözleşmesi Madde 4.3.4: Şirket kendi nam ve hesabına sipariş alabilir, fiyat sabitleyebilir, bedeli teslimden önce kendi banka hesabına tahsil edebilir, alış faturasını kendi adına düzenletir, müşteriye toplam satış bedeli üzerinden fatura düzenler ve fiziki teslim eder; komisyonculuk yapmaz, emanet para veya kıymetli maden kabul etmez.',
  defaultCity: 'Buca / İZMİR',
  defaultAddress: 'Efeler Mahallesi, Menderes Caddesi No: 231/B, Buca / İZMİR',
  get vkn() { return process.env.EVOX_VKN || ''; },
  get taxOffice() { return process.env.EVOX_TAX_OFFICE || ''; },
  get address() { return process.env.EVOX_ADDRESS || 'Efeler Mahallesi, Menderes Caddesi No: 231/B, Buca / İZMİR'; },
  get mersisNo() { return process.env.EVOX_MERSIS || ''; },
  get tradeRegistryNo() { return process.env.EVOX_TRADE_REG_NO || ''; },
  get ktbsNo() { return process.env.EVOX_KTBS_NO || ''; },
  get bankName() { return process.env.EVOX_BANK_NAME || ''; },
  get iban() { return process.env.EVOX_IBAN || ''; },
  get phone() { return process.env.EVOX_PHONE || ''; },
  get email() { return process.env.EVOX_EMAIL || ''; },
  get accountingEmail() { return process.env.EVOX_ACCOUNTING_EMAIL || ''; },
});

const COMPLIANCE_VERSIONS = [
  {
    version: '2023.01-v1',
    effectiveFrom: '2023-01-01T00:00:00.000Z',
    effectiveUntil: '2026-10-06T23:59:59.999Z',
    valid_from: '2023-01-01T00:00:00.000Z',
    valid_to: '2026-10-06T23:59:59.999Z',
    legal_source: '5549 s. MASAK Kanunu, Tedbirler Yönetmeliği (2023 Eşiği), VUK GT Sıra No: 459/575, 6502 s. TKHK, 6698 s. KVKK',
    approved_by: 'EVOX Kıymetli Madenler Hukuk ve Mevzuat Uyum Birimi (Yönetim Onayı #2023-01)',
    rules: {
      INTERNAL_SECURITY_STORE_DELIVERY_THRESHOLD: 12000.00,
      CASH_COUNTER_POLICY_MAX: 0.00,
      CASH_COUNTER_LEGAL_MAX: 30000.00,
      EFT_TRANSFER_MASAK_THRESHOLD: 30000.00,
      MASAK_KYC_THRESHOLD: 185000.00,
      MASAK_ENHANCED_DUE_DILIGENCE_THRESHOLD: 500000.00,
      MASAK_RETENTION_YEARS: 8,
      VUK_RETENTION_YEARS: 5,
      TTK_RETENTION_YEARS: 10,
      DISTANCE_SALES_RETENTION_YEARS: 3,
      CCTV_MAX_DAYS: 90,
      KVKK_DECISION_REF: 'KVKK Genel İlke Kararları',
      KDV_PRECIOUS_METAL_BASIS: '3065 SK m.23/f Özel Matrah 351 (%0 KDV - Kıymetli Maden Bedeli)',
      KDV_PRECIOUS_METAL_CODE: '351',
      KDV_LABOR_RATE: 0.20,
      STR_REQUIRES_MINIMUM_AMOUNT: false,
      PROHIBIT_HAS_ALTIN_IN_INVOICE: true,
      ALLOW_CARD_POS: false,
    },
    notes: '07.10.2026 öncesi yürürlükte olan 185.000 TL MASAK kimlik tespit eşiği ve 30.000 TL VUK tevsik sınırı.'
  },
  {
    version: '2026.11-v3.0',
    effectiveFrom: '2026-10-07T00:00:00.000Z',
    effectiveUntil: null,
    valid_from: '2026-10-07T00:00:00.000Z',
    valid_to: null,
    legal_source: '5549 s. MASAK Kanunu & Tedbirler Yönetmeliği Değişikliği (RG 07.10.2026 - 370.000 TL), VUK GT 459/575 (30.000 TL), 3065 s. KDVK m.23/f, 6502 s. TKHK & Mesafeli Sözleşmeler Yön. m.15/1-a & m.20, 6698 s. KVKK & Kurul Kararı 2026/347, Kuyum Ticareti Hakkında Yönetmelik (KTBS), 6563 s. ETK (ETBİS/İYS)',
    approved_by: 'EVOX Kıymetli Madenler Hukuk ve Mevzuat Uyum Birimi (Yönetim Onayı #2026-11-V3)',
    rules: {
      INTERNAL_SECURITY_STORE_DELIVERY_THRESHOLD: 12000.00,
      CASH_COUNTER_POLICY_MAX: 0.00,
      CASH_COUNTER_LEGAL_MAX: 30000.00,
      EFT_TRANSFER_MASAK_THRESHOLD: 30000.00,
      MASAK_KYC_THRESHOLD: 370000.00,
      MASAK_ENHANCED_DUE_DILIGENCE_THRESHOLD: 500000.00,
      MASAK_RETENTION_YEARS: 8,
      VUK_RETENTION_YEARS: 5,
      TTK_RETENTION_YEARS: 10,
      DISTANCE_SALES_RETENTION_YEARS: 3,
      CCTV_MAX_DAYS: 90,
      KVKK_DECISION_REF: 'KVKK Kurul Kararı 2026/347 (Aydınlatma ve Açık Rıza Ayrımı)',
      KDV_PRECIOUS_METAL_BASIS: '3065 SK m.23/f Özel Matrah 351 (%0 KDV - Kıymetli Maden Bedeli)',
      KDV_PRECIOUS_METAL_CODE: '351',
      KDV_LABOR_RATE: 0.20,
      STR_REQUIRES_MINIMUM_AMOUNT: false,
      PROHIBIT_HAS_ALTIN_IN_INVOICE: true,
      ALLOW_CARD_POS: false,
    },
    notes: 'Hukuki Altyapı V3.0 yürürlük sürümü: 12.000 TL işletme içi ihtiyati güvenlik eşiği, 30.000 TL VUK banka tevsik sınırı, 370.000 TL kanuni MASAK kimlik tespit eşiği ve 500.000 TL güçlendirilmiş tedbir (EDD) eşiği birbirinden bağımsız uygulanır.'
  }
];

const REGULATORY_DOMAIN_CATALOG = [
  {
    domain: 'MASAK_AML',
    title: 'MASAK Kimlik Tespiti, Gerçek Faydalanıcı ve Muhafaza Rejimi',
    valid_from: '2026-10-07T00:00:00.000Z',
    valid_to: null,
    legal_source: '5549 sayılı Kanun m.2/1-d, m.4, m.5, m.8, m.15; Tedbirler Yönetmeliği m.4/1-t, m.6-18',
    approved_by: 'EVOX Kıymetli Madenler Uyum Görevlisi & Hukuk Birimi',
    summary: 'Tekil veya bağlantılı işlemlerde 370.000 TL+ kanuni kimlik tespiti, 500.000 TL+ güçlendirilmiş tedbir (EDD), elektronik transferlerde 30.000 TL+ eşik, m.15 başkası hesabına hareket yazılı beyanı, tutardan bağımsız ŞİB (STR) değerlendirmesi ve 8 yıl muhafaza. 12.000 TL mağaza teslim sınırı şirket içi ihtiyati güvenlik kontrolüdür.'
  },
  {
    domain: 'KDV_VUK_INVOICE',
    title: 'KDV Özel Matrah 351, İşçilik Ayrımı ve VUK Tevsik Zorunluluğu',
    valid_from: '2024-11-30T00:00:00.000Z',
    valid_to: null,
    legal_source: '3065 sayılı KDVK m.23/f, 213 sayılı VUK m.227-232 & VUK GT Sıra No: 459/575, 6102 sayılı TTK m.82',
    approved_by: 'EVOX Kıymetli Madenler Mali Müşavirlik & Muhasebe Birimi',
    summary: 'Altın/ziynet satışlarında Kıymetli Maden Bedeli (Özel Matrah 351 / %0 KDV) ve varsa İşçilik (%20 KDV) satırları ayrıştırılır; faturada/raporda yasaklı ibare kesinlikle kullanılmaz. GİB e-Arşiv entegrasyonunda benzersiz invoiceUuid (ETTN) eşleşmesi zorunludur. VUK 5 yıl, TTK 10 yıl saklanır.'
  },
  {
    domain: 'KVKK_PRIVACY',
    title: 'KVKK Aydınlatma, Açık Rıza Ayrımı ve Veri Minimizasyonu',
    valid_from: '2026-03-01T00:00:00.000Z',
    valid_to: null,
    legal_source: '6698 sayılı KVKK m.4, m.5, m.9, m.11, m.12; Kişisel Verileri Koruma Kurulu 2026/347 sayılı Kararı',
    approved_by: 'EVOX Kıymetli Madenler Veri Sorumlusu Temsilciliği',
    summary: 'Aydınlatma bildirimi ile açık rıza birbirinden tamamen ayrıdır; sözleşme ifası ve kanuni yükümlülük verileri için açık rıza şart koşulmaz. Çıktılarda TCKN/VKN ve IBAN maskelenerek basılır.'
  },
  {
    domain: 'ORDER_BASED_PHYSICAL_SALE_AND_TKHK',
    title: 'Mağaza Satışı, Madde 4.3.4 Siparişe Dayalı Fiziki Satış ve Tüketici Hakları (Web Sitesi E-Ticaret Satışı Değildir)',
    valid_from: '2026-01-01T00:00:00.000Z',
    valid_to: null,
    legal_source: 'Ana Sözleşme Madde 4.3.4, 6098 sayılı TBK m.207 vd., 6502 sayılı TKHK m.8-11 & m.48; Mesafeli Sözleşmeler Yönetmeliği m.5, m.15/1-a, m.16, m.20',
    approved_by: 'EVOX Kıymetli Madenler Hukuk Birimi',
    summary: 'EVOX açık bir web sitesi e-ticaret satışı yürütmez (NACE 47.12.01 kapsam dışıdır). İşlemler fiziki mağaza satışı veya Madde 4.3.4 kapsamında siparişe dayalı fiyat sabitleme, banka havalesi ve kendi nam/hesabına tedarik edilerek fiziki teslim modeliyle yapılır. Uzaktan iletişimle kurulan tüketici siparişlerinde m.15/1-a cayma istisnası uygulanır; ayıplı mal, teslim edilmeme (gerçek ifa imkânsızlığında 3 gün içinde bildirim + 14 gün içinde iade) ve emredici tüketici hakları saklıdır; ön bilgilendirme kayıtları 3 yıl saklanır.'
  },
  {
    domain: 'KTBS_JEWELRY_LICENSE',
    title: 'Kuyum Ticareti Yetki Belgesi (KTBS) ve Kalibre Terazi Standartları',
    valid_from: '2021-04-14T00:00:00.000Z',
    valid_to: null,
    legal_source: 'Kuyum Ticareti Hakkında Yönetmelik (RG 14.04.2021/31454), Darphane KMTS Usul ve Esasları',
    approved_by: 'EVOX Kıymetli Madenler Yönetim',
    summary: 'Basılı kıymetli madenlerde KMTS seri/bandrol ve kalibre terazi tartım kaydı tutulur; emanet altın veya getiri vaadi faaliyetleri kesinlikle yapılmaz.'
  }
];

const RETENTION_CLASSES = [
  {
    dataClass: 'DISTANCE_SALES_CONSENT_AND_PREINFO',
    durationYears: 3,
    durationLabel: '3 Yıl',
    legalBasis: 'Mesafeli Sözleşmeler Yönetmeliği m.20 ve 6563 sayılı Kanun',
    destructionPolicy: 'Süre sonunda devam eden uyuşmazlık/zamanaşımı yoksa periyodik imha döneminde silinir veya anonimleştirilir.'
  },
  {
    dataClass: 'TAX_INVOICE_AND_ACCOUNTING_VUK',
    durationYears: 5,
    durationLabel: '5 Yıl (TTK Ticari Defter Bakımından 10 Yıl)',
    legalBasis: '213 sayılı Vergi Usul Kanunu m.253 (5 yıl) ve 6102 sayılı TTK m.82 (10 yıl)',
    destructionPolicy: 'Kanuni zamanaşımı ve ticari defter saklama süresi dolmadan silinemez; süre sonunda imha tutanağı ile imha edilir.'
  },
  {
    dataClass: 'MASAK_KYC_AND_AML_RECORDS',
    durationYears: 8,
    durationLabel: '8 Yıl',
    legalBasis: '5549 sayılı MASAK Kanunu m.8 (düzenlenme / son işlem tarihinden itibaren 8 yıl)',
    destructionPolicy: 'Yetkili adli/idari makam taleplerine hazır biçimde erişim kısıtlı kasada 8 yıl saklanır.'
  },
  {
    dataClass: 'CCTV_DEVICE_AND_SECURITY_LOGS',
    durationYears: null,
    durationDays: 90,
    durationLabel: 'Azami 90 Gün (uyuşmazlık/olay kaydı varsa sonuçlanıncaya kadar)',
    legalBasis: '6698 sayılı KVKK m.4 ve m.5/2-e-f',
    destructionPolicy: 'Rutin güvenlik kameraları döngüsel olarak üzerine yazılır; yalnızca işlem dosyasına bağlanmış olay kesiti zamanaşımı boyunca saklanır.'
  }
];

function getComplianceConfig(atDate = new Date()) {
  const ts = (atDate instanceof Date ? atDate : new Date(atDate)).getTime();
  const safeTs = Number.isNaN(ts) ? Date.now() : ts;

  for (const cfg of COMPLIANCE_VERSIONS) {
    const start = new Date(cfg.effectiveFrom).getTime();
    const end = cfg.effectiveUntil ? new Date(cfg.effectiveUntil).getTime() : Infinity;
    if (safeTs >= start && safeTs <= end) {
      return {
        ...cfg,
        entity: EVOX_ENTITY,
        regulatoryDomains: REGULATORY_DOMAIN_CATALOG,
        retentionClasses: RETENTION_CLASSES,
      };
    }
  }
  const latest = COMPLIANCE_VERSIONS[COMPLIANCE_VERSIONS.length - 1];
  return {
    ...latest,
    entity: EVOX_ENTITY,
    regulatoryDomains: REGULATORY_DOMAIN_CATALOG,
    retentionClasses: RETENTION_CLASSES,
  };
}

function getAllComplianceVersions() {
  return COMPLIANCE_VERSIONS.slice();
}

function getRegulatoryDomains() {
  return REGULATORY_DOMAIN_CATALOG.slice();
}

function getRetentionClasses() {
  return RETENTION_CLASSES.slice();
}

module.exports = {
  EVOX_ENTITY,
  getComplianceConfig,
  getAllComplianceVersions,
  getRegulatoryDomains,
  getRetentionClasses,
};
