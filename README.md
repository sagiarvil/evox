# EVOX Kıymetli Madenler — Havale Tahsilat, Faturalama ve Hukuki Delil Sistemi

**Kurumsal Unvan:** `EVOX KIYMETLİ MADENLER TİCARET LİMİTED ŞİRKETİ`  
**Merkez:** Efeler Mahallesi, Menderes Caddesi No: 231/B, Buca / İZMİR  
**Esas Sermaye:** `5.000.000,00 TL` · **Tek Ortak & Münferit Müdür:** Semih Sonbahar  
**Hukuki Standart:** `EVOX LEGAL SHIELD V4.0` · **Mevzuat Motoru:** `2026.11-v3.0`

---

## 1. Proje Kimliği ve Kapsam Ayrımı

- **Tam Bağımsız Yapı:** EVOX tamamen bağımsız bir şirket ve yazılım projesidir; Belgin Kuyumculuk veya herhangi bir harici e-ticaret sitesi ile hiçbir hukuki, ticari veya teknik bağlantısı yoktur.
- **Web Sitesi E-Ticaret Satışı Değildir:** Açık web sitesi vitrini, alışveriş sepeti, pazaryeri satışı (`NACE 47.12.01` kapsam dışıdır) veya kredi kartı / Sanal POS / VIP ödeme linki **bulunmaz**.
- **Faaliyet ve Tahsilat Modeli:** Yalnızca **Fiziki Mağaza Perakende Satışı (`PHYSICAL_STORE`)** ve **Ana Sözleşme Madde 4.3.4 kapsamında Siparişe Dayalı Fiziki Kıymetli Maden Satışı, Fiyat Sabitleme ve Fiziki Teslim (`ORDER_BASED_PHYSICAL_SALE`)** işlemleri için **Banka Havalesi / EFT / FAST** tahsilatlarını, Özel Matrah (`351` / `%0` KDV) + İşçilik (`%20` KDV) fatura taslaklarını ve **SHA-256 + Bitcoin OpenTimestamps** mühürlü A4 hukuki delil dosyalarını yönetir.

---

## 2. Mimari ve Dizin Yapısı

```text
EVOX/
├── AGENTS.md                              # Kanonik ajan kuralları, değişmezler ve mutlak yasaklar
├── GEMINI.md                              # Master Suite & Baş Yönetici (project-manager) anayasası
├── DESIGN.md                              # Panel ve A4 PDF/SVG tasarım kilidi sözleşmesi
├── index.html                             # Sıfır dış bağımlılıklı, CSP kilitli istemci & PDF-1.7 motoru
├── docs/
│   ├── EVOX_KURUMSAL_YAPI_VE_SOZLESME.md  # Kuruluş Sözleşmesi (Madde 1-14), İZTO/NACE ve KTBS planı
│   ├── EVOX_LEGAL_SHIELD_V4_STANDARDI.md  # 100/100 ağırlıklı kabul kriterleri, şablonlar ve 14 test kapısı
│   └── LEGAL_ENGINE_V4_CORRECTION_RECORD.md
├── server/
│   ├── evox-api.js                        # Saf Node.js HTTP API sunucusu (127.0.0.1:8785)
│   ├── compliance-config.js               # EVOX tüzel kişilik ve tarih sürümlü MASAK/VUK/KVKK motoru
│   ├── shared-core.js                     # Kuruş aritmetiği, TCKN/VKN doğrulama, KVKK maskeleme, 13 alt motor
│   ├── bank-transfer-engine.js            # Banka havalesi durum makinesi, 2 aşamalı kilit ve 12 halkalı matris
│   ├── canonical-documents.js             # BELGE-E01..E12, EK-E01, EK-E02 kanonik delil üreteci
│   ├── evidence-store.js                  # Append-only SHA-256 zincirli sunucu kasası (audit_chain.jsonl)
│   ├── integrations.js                    # MT940/CSV/JSON banka ekstresi, OTP ön onay ve GİB ETTN bağlayıcı
│   ├── ots-cron.js                        # Bitcoin OpenTimestamps takvim gönderimi ve .ots doğrulama işçisi
│   ├── legal-engine-v3.json               # V3.0 paket ve doğrulama şeması
│   ├── legal-engine-v4.json               # EVOX Legal Shield V4.0 100 puanlık ağırlık şeması
│   ├── backup.sh                          # SHA-256 doğrulamalı günlük yedekleme betiği (/var/backups/evox-db)
│   └── tests/
│       └── evox-evidence.test.js          # Zorunlu birim ve hukuki kabul test paketi
├── .agents/                               # 33 uzman ajan, 52 beceri, yönetişim kuralları ve güvenlik kancaları
└── .gemini/messages/evox/                 # Proje hafızası (_OKU.txt), yasaklar (YAPMA.txt) ve KOMUTLAR.txt
```

---

## 3. Çalıştırma ve Doğrulama Komutları

```bash
# 1. Tüm sunucu modüllerinin sözdizimi kontrolü (Kalite Kapısı 1)
node --check server/*.js server/tests/evox-evidence.test.js

# 2. Hukuki delil ve mevzuat birim testlerini çalıştırma (Kalite Kapısı 4)
node --test server/tests/evox-evidence.test.js

# 3. EVOX API sunucusunu başlatma (Varsayılan: http://127.0.0.1:8785)
node server/evox-api.js

# 4. OpenTimestamps kuyruk damgalama/yükseltme işçisi
node server/ots-cron.js
```
