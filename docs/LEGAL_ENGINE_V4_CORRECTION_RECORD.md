# Teknik Düzeltme ve Kurumsal Ayrıştırma Kaydı — EVOX Hukuki Evrak ve Delil Motoru V4.0

- **Tarih:** `2026-12-20` (TSİ)
- **Tüzel Kişilik:** `EVOX KIYMETLİ MADENLER TİCARET LİMİTED ŞİRKETİ` (Buca / İzmir · Esas Sermaye: `5.000.000,00 TL`)
- **Politika:** Mevcut hiçbir işlem kaydı, mühürlü sürüm (`seals`) veya `audit_chain.jsonl` satırı silinmemiş, geriye tarihlenmemiş ve bütünlüğü bozulmamıştır (`append-only`).

## Tespit Edilen Kök Nedenler ve Uygulanan Kalıcı Düzeltmeler

1. **Kurumsal Yapı ve Esas Sermaye Hizalaması (`server/compliance-config.js`, `docs/EVOX_KURUMSAL_YAPI_VE_SOZLESME.md`)**:
   - `20.12.2026` tarihli Kuruluş Taslağı (Madde 1–14, Bölüm II İZTO/NACE Planı ve Bölüm III KTBS Yetki Belgesi Şartnamesi) eksiksiz olarak kanonik yapıya işlendi.
   - `EVOX_ENTITY.capitalTry` değeri `2.000.000 TL` taslak değerinden gerçek sözleşme hükmü olan **`5.000.000,00 TL`** (`200.000` pay × `25,00 TL` itibari değer, %100 Semih Sonbahar, 24 ay nakdî ödeme süresi) olarak güncellendi.

2. **Web Sitesi Satışı Olmama ve Belgin İzolasyonu (`server/compliance-config.js`, `server/legal-engine-v3.json`, `server/legal-engine-v4.json`, `server/canonical-documents.js`, `index.html`)**:
   - EVOX'un Belgin Kuyumculuk (`belginkuyumculuk.com`) ile hiçbir hukuki, ticari veya teknik bağlantısı bulunmadığı (`affiliatedWithBelgin: false`) ve açık bir e-ticaret web sitesi satışı olmadığı (`isWebsiteEcommerce: false`, NACE `47.12.01` kapsam dışı) motor ve belge düzeyinde kilitlendi.
   - Belgin'in e-ticaret modelinden kalan `ONLINE_DISTANCE` ve `MARKETPLACE` satış kanalı tanımları kaldırılarak EVOX'un gerçek faaliyet modeli olan **`PHYSICAL_STORE` (Fiziki Mağaza Perakende Satışı)** ve **`ORDER_BASED_PHYSICAL_SALE` (Madde 4.3.4 Siparişe Dayalı Fiziki Kıymetli Maden Satışı, Fiyat Sabitleme ve Fiziki Teslim)** kanallarıyla değiştirildi.
   - `index.html` manifesto formatındaki eski `EVOX-6-BLG-COMPAT` etiketi, geçmiş mühürlerin (`seals`) doğrulama uyumluluğu korunarak yeni mühürlerde **`EVOX-V4-CANONICAL`** olarak arındırıldı.

3. **Madde 4.3.4 Sipariş, Fiyat Sabitleme, Tahsilat ve Tedarik Eşleştirmesi (`server/canonical-documents.js`, `index.html`, `docs/EVOX_LEGAL_SHIELD_V4_STANDARDI.md`)**:
   - Sipariş öncesinde fiyat sabitleme zamanı, teklif/ödeme son saati ve teslim koşullarının bildirimi; banka havale açıklamasında sipariş numarası ve *"fiziki altın satış bedeli"* kullanımı; ödeme + varsa şirket adına tedarik alış faturası + satış faturası (benzersiz GİB ETTN) + çift imzalı fiziki teslim belgesinin tek sipariş altında birleştirilmesi kuralları `EVOX LEGAL SHIELD V4.0` standardına bağlandı.
   - Geç/eksik ödemede kesinleşmiş fiyatın tek taraflı değiştirilmemesi, süresi dolan kabul edilmemiş teklifte yeni müşteri onayı alınması ve gerçek ifa imkânsızlığında `3 gün` içinde bildirim / `14 gün` içinde orijinal ödeyen IBAN'ına iade hükümleri eklendi.

4. **Ajan Yönetişimi ve Dokümantasyon Eşitliği (`AGENTS.md`, `GEMINI.md`, `DESIGN.md`, `.agents/`, `.gemini/messages/evox/`)**:
   - Ajan çalışma zekasını Belgin standardıyla birebir aynı seviyeye taşımak üzere tüm uzman ajan tanımları (`.agents/agents/`), beceri motorları (`.agents/skills/`), çalışma kuralları (`.agents/rules/`), PreToolUse/PostToolUse güvenlik ve sıfır-BOM kancaları (`.agents/hooks.json`), proje hafızası (`_OKU.txt`), mutlak yasaklar (`YAPMA.txt`) ve doğrulama komutları (`KOMUTLAR.txt`) eksiksiz kuruldu.
