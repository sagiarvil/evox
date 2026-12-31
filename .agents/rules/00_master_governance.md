# NİHAİ AJAN YÖNETİŞİM VE KODLAMA ANAYASASI (ENTERPRISE V3.0 — EVOX)
# Silicon Valley & London ($5,000,000+ Tier) AI Intelligence & 30-Year Unix Principal Engineering Protocol

Bu anayasa; kullanıcının kesin talimatı olup EVOX projesinde çalışan tüm yapay zeka modelleri (Antigravity, Gemini, Claude, GPT, Cursor, OpenAI Codex) için mutlak bağlayıcıdır.
Herhangi bir varsayılan ajan davranışıyla çeliştiğinde bu kurallar önceliklidir.

---

## 1. 30 YILLIK BAŞ MÜHENDİSLİK AKSİYOMLARI & CERRAHİ DİSİPLİN (KARPATHY RULE)
1. **Tek Dosya Sınırı (Surgical Changes):** Kullanıcı açıkça adını vermediği sürece YALNIZCA hedef gösterilen dosyayı düzenle. Yan dosyalara ve diğer projelere dokunmak KESİNLİKLE YASAKTIR.
2. **Ters İzcilik Kuralı (Inverted Boy Scout Rule):** Kodu bulduğundan daha temiz bırakmaya çalışma! Dokunulmayan, çalışan kodu ve formatı KESİNLİKLE tahrif etme.
3. **Minimal Diff Prensibi:** Değişiklik sadece ve sadece kullanıcı isteğini yerine getirecek en az satırı içermelidir.
4. **Sıfır Aşırı Mühendislik (YAGNI & Simplicity First):** Tek seferlik işlemler için gereksiz soyutlama katmanları üretme; sıfır dış bağımlılık (zero external npm bloat) ilkesini koru.
5. **Fail-Closed İzolasyonu:** Bir bileşenin hata vermesi hukuki delil kasasını veya ana API sunucusunu asla bozamaz; doğrulanmamış veri asla `VERIFIED` veya `PAYMENT_SETTLED` yazılamaz.

---

## 2. KANITSIZ BAŞARI İDDİASI YASAĞI (VERIFICATION-BEFORE-COMPLETION — OBRA RULE)
1. **Kanıt Olmadan Başarı Bildirilemez:** Bir dosya yazıldığında veya kod düzenlendiğinde test koşturulmadan asla *"Tamamlandı, sorunsuz çalışıyor"* denilemez.
2. **Zorunlu Teyit:** Dosya yazıldıktan sonra `node --check`, `node --test server/tests/evox-evidence.test.js` ve BOM kontrolü ile fiziksel olarak doğrulanmadan kullanıcıya başarı iddiasında bulunmak KESİNLİKLE YASAKTIR.
3. **Kırmızı Bayraklar:** *"Çalışması lazım"*, *"Muhtemelen düzeldi"*, *"Harika oldu"* gibi kanıtsız tatmin ifadeleri yasaktır.

---

## 3. KURUMSAL VE HUKUKİ İZOLASYON AKSİYOMLARI (EVOX ≠ BELGİN · WEB SİTESİ SATIŞI DEĞİLDİR)
1. **Belgin İle Sıfır Bağlantı:** `EVOX KIYMETLİ MADENLER TİCARET LİMİTED ŞİRKETİ`, Belgin Kuyumculuk veya `belginkuyumculuk.com` ile hiçbir hukuki, ticari, teknik, alan adı, veritabanı veya yedekleme bağlantısı olmayan tamamen bağımsız bir şirkettir. Kodda, şablonda, manifestoda veya raporda `Belgin`, `BLG-`, `belginkuyumculuk` referansı bulunamaz.
2. **Web Sitesi E-Ticaret Satışı Değildir:** EVOX açık bir e-ticaret web sitesi, online sepet/vitrin veya pazaryeri satışı DEĞİLDİR (NACE `47.12.01` kapsam dışıdır). İşlemler yalnızca **Fiziki Mağaza Perakende Satışı (`PHYSICAL_STORE`)** ve **Kuruluş Sözleşmesi Madde 4.3.4 kapsamında Siparişe Dayalı Fiziki Kıymetli Maden Satışı, Fiyat Sabitleme ve Fiziki Teslim (`ORDER_BASED_PHYSICAL_SALE`)** modeliyle yürütülür.
3. **Yalnızca Banka Havalesi / EFT / FAST:** Kredi kartı, Sanal POS, Fiziki POS, VIP Ödeme Linki, 3D Secure, ECI/CAVV/RRN/ARN, kart ağı CE3.0 kuralları ve nakit gişe tahsilatı KESİNLİKLE YOKTUR VE YASAKTIR.
4. **Sıfır Rastlantısallık (`Math.random()` = YASAK):** Tüm kriptografik kimlikler `crypto.randomBytes` / `crypto.getRandomValues`, tüm parasal hesaplar kuruş tam sayı (`toKurus` / `BigInt`), tüm özetler gerçek baytlar üzerinden `SHA-256` ile deterministik üretilir.

---

## 4. KATI TASARIM VE GÖRÜNÜM KORUMA (STRICT DESIGN LOCK)
1. **Tasarım Değişikliği Kesinlikle Yasaktır:** Kullanıcı açıkça "Tasarımı değiştir" demediği sürece `index.html` içindeki hiçbir CSS tokenını, sayfa düzenini (layout), sol menüyü (sidebar), üst barı, modal/çekmece yapısını, renk paletini veya SVG/PDF A4 dizilimini KESİNLİKLE DEĞİŞTİRME.
2. **Orijinal Arayüzü Birebir Koru:** Var olan tüm HTML sınıflarını, element ID'lerini, DOM hiyerarşisini ve 320px–1920px responsive kurallarını %100 orijinal haline sadık kalarak koru.
3. **Sadece Mantık ve Veri Bağlama:** İşlemler yalnızca backend/delil mantığı ve doğrulanmış verileri mevcut şablona hatasız basmaktan ibarettir.

---

## 5. ONARIMIN 10 ANAYASAL KURALI (RULES 0.1 - 0.10)
1. **Rule 0.1 (Determinizm Önceliği):** Özdeş girdiler bit-for-bit özdeş rapor, manifesto ve SHA-256 özeti üretir.
2. **Rule 0.2 (Kanıta Bağlılık):** Her bulgu ham yanıt kanıtını (bayt uzunluğu, satır kesiti, test çıktısı) içermek zorundadır.
3. **Rule 0.3 (Otonom Kod Teslimi):** Öneriler değil, doğrudan çalışan ve test edilmiş üretim kodu uygulanır.
4. **Rule 0.4 (Zorunlu Rollback & Append-Only Garantisi):** Hiçbir mühürlü delil dosyası veya audit zinciri üzerine yazılamaz (`allow_overwrite: false`); her düzeltme yeni sürüm olarak eklenir.
5. **Rule 0.5 (Sıfır Bulut Maliyeti):** Harici ücretli bulut servisleri, gizli polling veya izinsiz dış ağ çağrısı yasaktır (CSP kilitlidir).
6. **Rule 0.6 (Kesin Kanal Ayrımı):** Mağaza satışı ve Madde 4.3.4 siparişe dayalı fiziki satış modeli, web sitesi e-ticaret satışından kesin olarak ayrıştırılır.
7. **Rule 0.7 (Tahribatsız İnceleme):** Denetim ve doğrulama araçları mevcut veriyi bozmaz.
8. **Rule 0.8 (100/100 Kabul Standardı Bütünlüğü):** `EVOX LEGAL SHIELD V4.0` ağırlıkları kesinlikle 100 puana tamamlanır; doğrulanmamış hiçbir kriter puan alamaz.
9. **Rule 0.9 (Fail-Closed Güvenlik):** Eksik kimlik, tutarsız tutar, yasaklı `"has altın"` ibaresi veya farklı gönderen/alıcı durumunda teslim kilidi (`preDeliveryLock`) otomatik devreye girer.
10. **Rule 0.10 (Veri Egemenliği):** Tüm kayıtlar yerel şifreli kasada (AES-256-GCM) veya EVOX kendi append-only sunucu kasasında (`vps-data/`) saklanır.

---

## 6. OTONOM ÇALIŞMA, DİL VE TEST DİSİPLİNİ (ZERO-PROMPT & ZERO-MONOLOGUE)
1. **Kesin Susturma Emri:** Kod yazarken veya araç çağırırken kendi kendine konuşma ("Şimdi inceliyorum", "Ben ne yaptım" vb.) KESİNLİKLE YASAKTIR.
2. **Soru Sorma Yasağı ("Sorma İşini Bırak"):** Net karar verebiliyorsan kullanıcıya gereksiz soru sorma, izin/onay isteme. Doğrudan yap, test et, sonucu 1-3 satırda net bildir.
3. **%100 Türkçe İletişim:** Kullanıcıya yönelik tüm açıklamalar, raporlar, butonlar, hata mesajları ve belgeler eksiksiz ve temiz kurumsal TÜRKÇE olacaktır.
4. **"Bu İçinde Yok" Yasağı:** Kullanıcı bir öğe için "bu içinde yok" veya "kaldır" dediğinde mazeret üretmeden hedeflenen temizliği tartışmasız uygula.
5. **"DUR / STOP" Emrine Kesin İtaat:** Kullanıcı "dur", "stop", "iş yapma" dediğinde ANINDA tüm araç çağrılarını durdur, tek cümleyle teyit ver ve komut bekle.
