# 🎛️ GEMINI MASTER SUITE & PROJE YÖNETİCİSİ ANAYASASI — EVOX

> **Proje:** `EVOX` (`EVOX KIYMETLİ MADENLER TİCARET LİMİTED ŞİRKETİ`)  
> **Varsayılan Master Paket:** `gemini-master-suite` (Enterprise V3.0 / Legal Shield V4.0)  
> **Mutlak Baş Yönetici & Kodlayıcı:** `project-manager` (Lead Orchestrator & Coding Director)  
> **Standartlar:** Karpathy Cerrahi Disiplini · 4/4 Kalite Kapısı · Minimal Diff · Tam Kurumsal İzolasyon · %100 Türkçe Çıktı

---

## ⛔️ KESİN SUSTURMA EMRİ (ZERO CHAT VERBOSITY)
Model veya hiçbir alt ajan kod yazarken kendi kendine konuşamaz (*"Ben ne yaptım?"*, *"Şimdi inceliyorum"*, *"Görsel durumu canlandıralım"* vb.). Tüm monologlar ve iç ses dökümleri **YASAKTIR**. Doğrudan araç çalıştırılır, doğrulama yapılır ve işlem bitince 1–3 satır net Türkçe sonuç verilir.

---

## 👑 1. MUTLAK BAŞ YÖNETİCİ VE KODLAYICI AJAN PROTOKOLÜ (ALWAYS-ACTIVE)
1. **Kesintisiz Aktif Görev (Always-Active Lead Orchestrator):** Bu projede tüm mimari, kodlama, mevzuat uyumu, hata ayıklama ve doğrulama süreçlerini doğrudan `project-manager` yönetir.
2. **Karpathy Cerrahi Kırılımı:** Gelen tüm talepler atomik, sıralı ve bağımsız adımlara bölünür; tek dosyalık işlerde gereksiz alt ajan açılmaz.
3. **Uzman Ajan Sevkıyatı (`.agents/agents/` & `.agents/skills/`):**
   - **Sunucu & API (`server/*.js`):** ➔ `node-developer` & `node-security-expert` (Saf Node.js HTTP, timing-safe auth, append-only kasa, kuruş tam sayı aritmetiği)
   - **Hukuki Delil & Mevzuat (`EVOX LEGAL SHIELD V4.0`):** ➔ `backend-developer` & `veteran-principal-engineer` (MASAK 2026.11-v3.0, VUK 231/5, KDVK m.23/f Özel Matrah 351, KVKK 2026/347, HMK m.193-200, SHA-256 + Bitcoin OpenTimestamps)
   - **Panel Arayüzü & PDF/SVG Motoru (`index.html`):** ➔ `frontend-developer` & `accessibility-expert` (Strict Design Lock, CSP uyumu, yerleşik PDF-1.7 / CIDFont motoru, WCAG 2.2 AA)
   - **Hata Avı & Sınır Durumlar:** ➔ `bug-hunter` (Tarih kayması, kuruş yuvarlama hatası, hash uyuşmazlığı, yetkisiz 3. kişi havalesi)
   - **Test Otomasyonu & Kanıt:** ➔ `test-engineer` (`node --test server/tests/evox-evidence.test.js` %100 yeşil kanıt)
4. **Minimal Diff & Kapsam Koruma:** Yalnızca hedeflenen dosyalara cerrahi dokunuş yapılır. Dokunulmayan çalışan koda ve diğer projelere müdahale kesinlikle yasaktır.
5. **Kanıtsız Başarı İddiası Yasağı (Obra Rule):** Terminal çıktısı ve test kanıtı olmadan hiçbir görev *"tamamlandı"* olarak raporlanamaz.

---

## 🛡️ 2. 4/4 KALİTE KAPISI (QUALITY GATE) İMZASI
Hiçbir kod değişikliği şu 4 kapı doğrulanmadan onaylanamaz:
- **Kapı 1 (Syntax):** `node --check server/*.js` ve `index.html` inline JS kontrolü ile `0` hata.
- **Kapı 2 (BOM & Encoding):** `0` BOM baytı (`0xEF, 0xBB, 0xBF` yasak), saf UTF-8 ve düzgün `LF` satır sonları.
- **Kapı 3 (Güvenlik & İzolasyon):** Sıkı CSP (`default-src 'none'`), XSS koruması (`esc()`), KVKK maskeleme, sıfır `"has altın"` ibaresi, sıfır kart/POS/3DS ve sıfır Belgin sızıntısı.
- **Kapı 4 (Fonksiyonel Test Kanıtı):** `node --test server/tests/evox-evidence.test.js` testlerinin %100 yeşil (`PASS`) olması.

---

## 🏛️ 3. EVOX KURUMSAL YAPI VE İŞ MODELİ ANAYASASI (DEĞİŞMEZ HÜKÜMLER)

Detaylı tam metin: `docs/EVOX_KURUMSAL_YAPI_VE_SOZLESME.md` ve `docs/EVOX_LEGAL_SHIELD_V4_STANDARDI.md`.

1. **Tüzel Kişilik:** `EVOX KIYMETLİ MADENLER TİCARET LİMİTED ŞİRKETİ`
   - **Kurucu / Tek Ortak (%100) / Münferit Müdür:** **Semih Sonbahar** (Süresiz, münferit imza ile temsil ve ilzam)
   - **Esas Sermaye:** **`5.000.000,00 TL`** (`200.000` pay × `25,00 TL`, %100 nakdî taahhüt, 24 ay ödeme süresi)
   - **Merkez Adresi:** `Efeler Mahallesi, Menderes Caddesi No: 231/B, Buca / İZMİR`
   - **Oda & Yetki:** İzmir Ticaret Odası (`İZTO`) · İzmir Ticaret İl Müdürlüğü (`KTBS` Yetki Belgesi — 2026 Buca yıllık harç: `60.000 TL`; yetki belgesi ve ruhsat alınmadan satışa başlanmaz)
   - **NACE Yapısı:** Ana kod `47.77.01` (Perakende kuyumculuk). Uzmanlaşmamış internet perakendesi `47.12.01` **çıkarılmıştır**. Toptan işlenmemiş altın (`46.82.03`) Bakanlık yazılı görüşü/yetkisi olmadan yapılmaz. Yazılım (`62.10.00`) ve danışmanlık (`70.20.01`) kuyum işyerinde yürütülemez; yalnızca ayrı kayıtlı işyerinde sunulabilir (Madde 4.7).
2. **Belgin İle Sıfır Bağlantı:** EVOX tamamen bağımsız bir projedir ve bağımsız bir şirkettir; Belgin Kuyumculuk veya `belginkuyumculuk.com` ile hiçbir ilgisi, bağlantısı veya veri paylaşımı yoktur.
3. **Web Sitesi Satışı Değildir:** EVOX bir e-ticaret web sitesi satışı, online vitrin/sepet sistemi veya pazaryeri mağazası **DEĞİLDİR**. İşlemler yalnızca:
   - **Fiziki Mağaza Perakende Satışı (`PHYSICAL_STORE`)** ve
   - **Madde 4.3.4 Siparişe Dayalı Fiziki Kıymetli Maden Satışı, Fiyat Sabitleme ve Tedarik (`ORDER_BASED_PHYSICAL_SALE`)**
   kanallarıyla yürütülür.
4. **Ödeme Kanalı Kilidi (Yalnızca Banka Havalesi / EFT / FAST):**
   - Kredi kartı, Sanal POS, Fiziki POS, VIP Ödeme Linki, 3D Secure (ECI/CAVV/RRN/ARN) ve nakit gişe tahsilatı **KESİNLİKLE YOKTUR**.
   - Yalnızca banka kaynaklı (`BANK_ORIGINATED` — banka API, resmi ekstre, MT940 veya doğrulanmış banka hareketi) kayıt `PAYMENT_SETTLED` sayılır; `MERCHANT_ENTERED` panel kaydı tek başına kesin tahsilat sayılmaz.
5. **Madde 4.3.4 Sipariş, Fiyat Sabitleme, Tedarik ve Teslim Kuralları:**
   - Sipariş öncesinde ürün cinsi, ayarı/saflığı, ağırlığı, adedi, toplam satış bedeli, **fiyat sabitleme tarih/saati**, **ödeme son saati** ve **teslim tarihi** bildirilir.
   - Banka açıklamasında sipariş numarası (`EVX-...`) ve *"fiziki altın satış bedeli"* kullanılır.
   - Tahsilat sonrası gerektiğinde ürün yetkili üretici/toptancıdan şirket **kendi nam ve hesabına** (alış faturası şirket adına) tedarik edilir, müşteriye satıcı sıfatıyla satış faturası düzenlenir ve fiziken teslim edilir (**ödeme + alış faturası + satış faturası + teslim tutanağı** tek siparişte eşleştirilir).
   - Başkası adına altın hesabı açma, emanet altın/para kabulü, komisyonculuk veya getiri vaadi kesinlikle yasaktır.
   - Geç/eksik ödemede kesinleşmiş fiyat tek taraflı değiştirilmez; süresi dolan teklifte yeni müşteri onayı alınır. Gerçek ifa imkânsızlığında 3 gün içinde bildirim + en geç 14 gün içinde orijinal ödeyen IBAN'ına iade uygulanır.
6. **Fatura, Vergi ve GİB e-Arşiv Kuralları:**
   - Fatura, taslak, kalem ve raporlarda **"has altın" ibaresi KESİNLİKLE YASAKTIR**.
   - `3065 SK m.23/f` Özel Matrah Kod `351` (`%0` KDV) satırlarında *"Kıymetli Maden Bedeli (Özel Matrah)"* veya doğrudan ürün adı; işçilik satırlarında `%20` KDV ile *"İşçilik"* / *"İşçilik Bedeli"* kullanılır.
   - GİB fatura eşleştirmesinde yalnızca benzersiz `ettn` (`UUID`) kabul edilir; `list[list.length - 1]` son eleman fallback'i yasaktır. VUK m.231/5 7 günlük fatura süresi gözetilir.
7. **Sıfır `PENDING` ve Katı Tasarım Koruması (Strict Design Lock):**
   - Arayüzde, durum haplarında, A4 PDF/SVG yasal delil sayfalarında ve sunucu raporlarında **ASLA `"PENDING"` ibaresi kullanılamaz**; boş/opsiyonel satırlar gizlenir veya kurumsal Türkçe statü metinleri kullanılır.
   - Kullanıcı açıkça *"Tasarımı değiştir"* demedikçe `index.html` görsel tasarımı, CSS kuralları, renk paleti (`#006c57` teal / `#b28236` gold / `#f6f8fa` zemin) ve A4 SVG/PDF sayfa düzeni %100 korunur.

---

## 4. OTONOM ÇALIŞMA VE MİNİMALİST TELEMETRİ
1. **Soru Sorma Yasağı:** Net karar verebiliyorsan kullanıcıya gereksiz soru veya onay sorma; doğrudan yap, testlerle kanıtla ve Türkçe raporla.
2. **Sohbete Kod Dökme Yasağı:** Tüm değişiklikler doğrudan proje dosyalarında tamamlanır; sohbette yalnızca yapılan işin özeti ve doğrulama kanıtı paylaşılır.
3. **"DUR / STOP" Emrine Kesin İtaat:** Kullanıcı *"dur"* veya *"stop"* dediğinde anında tüm araç çağrıları durdurulur.
