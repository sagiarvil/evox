# EVOX LEGAL SHIELD V4.0 — UYGULAMA, HUKUKİ DELİL VE KABUL STANDARDI

**Yürürlük Tarihi:** 20.12.2026 | **Tüzel Kişilik:** `EVOX KIYMETLİ MADENLER TİCARET LİMİTED ŞİRKETİ` (Esas Sermaye: `5.000.000,00 TL` · Buca / İzmir)  
**Hukuki Mahiyet:** İç kontrol, adli bilişim delil bütünlüğü, MASAK/VUK/KVKK/KTBS uyum ve teknik kabul şartnamesidir. Canlı veya mühürlü kayıtlarda izinsiz geriye dönük tahrifat yapmaz; mevcut belgeleri silmez, **append-only** doğrulanabilir ek kayıtlar ve SHA-256 sürüm zinciriyle çalışır.

---

> [!IMPORTANT]
> **Kurumsal İzolasyon ve İş Modeli Ayrımı (DEĞİŞMEZ ESAS):**
> 1. **Belgin İle Sıfır Bağlantı:** EVOX, Belgin Kuyumculuk veya `belginkuyumculuk.com` ile hiçbir hukuki, ticari, teknik veya veri bağlantısı olmayan bağımsız bir şirkettir.
> 2. **Web Sitesi E-Ticaret Satışı Değildir:** EVOX açık bir e-ticaret web sitesi sepet satışı, online vitrin veya pazaryeri satışı **yürütmez** (`NACE 47.12.01` kapsam dışıdır). İşlemler yalnızca **Fiziki Mağaza Perakende Satışı (`PHYSICAL_STORE`)** ve **Kuruluş Sözleşmesi Madde 4.3.4 kapsamında Siparişe Dayalı Fiziki Kıymetli Maden Satışı, Fiyat Sabitleme ve Fiziki Teslim (`ORDER_BASED_PHYSICAL_SALE`)** modeliyle yürütülür.
> 3. **Yalnızca Banka Havalesi / EFT / FAST:** Tahsilat yalnızca şirketin kendi ticari banka hesaplarına yapılan **Banka Havalesi / EFT / FAST** ile gerçekleştirilir. Kredi kartı, Sanal POS, Fiziki POS, VIP Ödeme Linki, 3D Secure (ECI/CAVV/RRN/ARN), kart ağı CE3.0 kuralları ve nakit gişe tahsilatı kesinlikle yoktur.
> 4. **100/100 Puan İlkesi:** 100/100 bir iç kontrol kabul standardıdır; dava kazanma garantisi veya resmi kurum sertifikası iddiası taşımaz. Eksik veya çağdaş olmayan geçmiş kayıtlar sonradan o tarihte üretilmiş gibi gösterilemez.

---

## 1. Ağırlıklı Kabul Kriterleri (Toplam 100 Puan — Banka Havalesi & Fiziki Teslim Mimarisi)

EVOX'ta kredi kartı ve 3D Secure (`B02`) bulunmadığından, ödeme kanıt ağırlığı doğrudan **Banka Özgün Tahsilat ve Gönderen Hesap Doğrulaması (`B01 = 20 Puan`)** üzerinde toplanarak tam **100 puanlık** deterministik matris oluşturur:

| Kod | Ağırlık (Puan) | Kriter Adı | Kabul Kanıtı ve Kuralı |
|---|---:|---|---|
| **B01** | 20 | Banka Özgün Tahsilat Kaydı (`BANK_ORIGINATED`) | Şirket ticari banka hesabına gelen Havale/EFT/FAST'in banka API, resmi ekstre veya MT940 kaydı: tekil banka işlem referansı, kuruş tam sayı tutar (`toKurus`), para birimi, valör/işlem zamanı, gönderen tam adı, maskeli gönderen IBAN ve sipariş numarası/açıklama eşleşmesi. Müşteri ekran görüntüsü veya `MERCHANT_ENTERED` panel kaydı tek başına `VERIFIED` / `PAYMENT_SETTLED` olamaz. |
| **B03** | 5 | İade, Geri Alım, İfa İmkânsızlığı ve Uyuşmazlık İzi | İade, geri alım, iptal veya uyuşmazlık durumu; sorgulanan kanal 0 ise asla *"uyuşmazlık yok"* yazılmaz, `NOT_CHECKED` kalır. İade zorunluluğu doğarsa (örn. Madde 4.3.4 gerçek ifa imkânsızlığında 3 gün içinde bildirim + en geç 14 gün içinde iade) yalnızca **orijinal ödeyen IBAN'ına** çıkış yapılabilir. |
| **C01** | 11 | Katılımcı Ayrıştırması, Temsil ve 5549 SK m.15 | Sipariş veren (`ORDERER`), havale gönderen (`PAYER`), fatura alıcısı (`INVOICE_RECIPIENT`) ve fiziken teslim alan (`DELIVERY_RECIPIENT`) rollerinin ayrıştırılması. Varsayılan kural: **Alıcı = Havale Gönderen = Teslim Alan (`EXACT`)**. Tüzel kişilerde MERSİS/VKN, imza sirküleri/yetki belgesi ve temsilci kimliği; farklı gönderende 5549 SK m.15 yazılı beyanı ve hukuki yetki dayanağı zorunludur. |
| **C02** | 10 | Çift Islak İmzalı 06B Gerçek Fiziki Teslim Tutanağı | Fiili teslim anında mağazada düzenlenmiş çift ıslak imzalı teslim ve tesellüm tutanağı (`BELGE-06B` & `TALİMAT`): sipariş no, ürün cinsi, miktar, ayar/milyem, net gramaj, teslim tarihi/saati, mağaza yetkilisi (`Semih Sonbahar` veya yetkili personel) ve teslim alan imzası ile şerh alanı. Gerçekleşmemiş teslim önceden dolu (`prefilled`) gösterilemez. |
| **C03** | 4 | Bağımsız Teslim, Olay Zamanı ve Kamera/Kayıt Kanıtı | Ödeme zamanı, teslim beyan zamanı, sunucu kayıt zamanı ve rapor üretim zamanının birbirinden ayrı tutulması; varsa KVKK uyumlu mağaza güvenlik kamerası (`CCTV`, azami 90 gün) referansı ve bağımsız stok çıkış zamanı. |
| **A01** | 8 | Sipariş Öncesi Fiyat Sabitleme ve Ön Bilgilendirme (Madde 4.3.4) | Ödeme öncesinde ürünün cinsi, ayarı/saflığı, ağırlığı, adedi, toplam satış bedeli, **fiyatın sabitlendiği tarih/saat**, **teklif/ödeme son saati** ve **teslim tarihi/koşullarının** müşteriye bildirilmesi ve mutabakat zamanının (`preAt` / kalıcı veri saklayıcısı / OTP logu) kaydedilmesi. Geç/eksik ödemede fiyat tek taraflı değiştirilmez; süresi dolan teklifte yeni müşteri onayı alınır. |
| **A02** | 4 | Satış Sözleşmesi Özeti, Ticari Nitelik ve Tüketici Hakları | İşlemin mağaza satışı veya Madde 4.3.4 siparişe dayalı fiziki kıymetli maden satışı olduğunun (yatırım hesabı, emanet altın, komisyonculuk veya getiri vaadi olmadığının) tescili; uzaktan iletişimle kurulan tüketici siparişlerinde 6502 s. TKHK ve MSY m.15/1-a piyasa dalgalanması cayma istisnası ile **ayıplı mal ve teslim edilmeme haklarının saklı olduğunun** açıkça belirtilmesi (3 yıl saklama). |
| **P01** | 10 | Somut Ürün Tanımı, Ayar/Milyem ve Kalibre Terazi Tartımı | Gerçek ürün cinsi, SKU, adet, ayar/milyem, kalibre terazi net gramajı (`g`), birim gram kuru, varsa seri/lot ve basılı ürünlerde Darphane **KMTS** kontrolü. Sıfır, negatif veya boş gramaj kesin teslim blokajı (`MISMATCH`) üretir. |
| **P02** | 5 | Stok Çıkışı, Kendi Adına Tedarik ve Sipariş Eşleştirmesi | Stok çıkış fişi veya Madde 4.3.4 kapsamında yetkili üretici/toptancıdan şirket adına alınmış **tedarik alış faturası** ile müşteri satış kalemlerinin ve fiziki teslim satırlarının aynı sipariş numarası altında birebir eşleştirilmesi. |
| **F01** | 5 | Mali Mutabakat (102/600), VUK 231/5 ve GİB Benzersiz ETTN | Sipariş tutarı, banka tahsilatı (`102 Bankalar`), varsa tedarik alış faturası, GİB e-Arşiv/e-Fatura (`600 Yurtiçi Satışlar`, benzersiz `invoiceUuid`/ETTN, **asla `list[length-1]` fallback yok**), VUK m.231/5 azami 7 gün fatura süresi takibi ve `3065 SK m.23/f` Özel Matrah Kod `351` (%0 KDV — *"Kıymetli Maden Bedeli (Özel Matrah)"*) ile *"İşçilik"* (%20 KDV) ayrımı. |
| **F02** | 5 | Tarih Sürümlü MASAK Mevzuat Motoru, Smurfing ve ŞİB | İşlem tarihine göre deterministik MASAK eşiği (`07.10.2026` öncesi `185.000 TL`, `07.10.2026` sonrası `370.000 TL` zorunlu KYC; `500.000 TL` EDD; `30.000 TL` VUK banka tevsiki; `12.000 TL` iç güvenlik mağaza teslim kontrolü), bağlantılı işlem (smurfing) analizi, yaptırım taraması, tutardan bağımsız ŞİB (STR) değerlendirmesi ve `8 yıl` saklama. |
| **V01** | 5 | Yasaklı İbare (`"has altın"`) ve Yasaklı Kart Verisi Engeli | Fatura, ürün, açıklama ve raporlarda **"has altın"** ibaresinin mutlak engellenmesi; sisteme yanlışlıkla kart görseli (PAN/CVV) veya okunamaz/bozuk dosya yüklenmesinin reddi ve erişim kısıtlaması. |
| **V02** | 3 | KVKK Kurul Kararı 2026/347 Uyum ve Veri Maskeleme | KVKK aydınlatma bildirimi ile açık rızanın birbirinden tamamen ayrılması (sözleşme ifası ve VUK/MASAK kanuni yükümlülük verilerinin açık rızaya bağlanmaması), çıktılarda TCKN/VKN ve IBAN maskelemesi ve kategorik saklama/imha süreleri (3 / 5 / 8 / 10 yıl ve CCTV 90 gün). |
| **D01** | 5 | Gerçek Bayt SHA-256 Mühür Zinciri ve Bitcoin OpenTimestamps | Her kaynak evrakın (`EVRAK-01..N` / `SOURCE-E01..E11`) ve türetilmiş belgenin gerçek baytları üzerinden SHA-256 özeti, önceki sürüme bağlı append-only hash zinciri (`audit_chain.jsonl`) ve manifesto kök özetinin Bitcoin OpenTimestamps takvimine iletilmesi (`.ots` blokzinciri onayı tamamlanana kadar `QUEUED` / `Takvim kaydı alındı` statüsünde tutulması; raporlarda hiçbir zaman `PENDING` ibaresi kullanılmaz). |

### Puanlama Matematiği
$$\text{Toplam Puan} = \sum_{k \in \text{Kriterler}} \left( \text{Ağırlık}_k \times \mathbb{I}(\text{Durum}_k == \text{'VERIFIED'}) \right)$$
- **`VERIFIED`:** Bağımsız kaynak kanıtla tam doğrulandı $\rightarrow$ Tam puan.
- **`IN_PROGRESS`, `REVIEW`, `MISMATCH`, `NOT_AVAILABLE`:** `0` puan *(Arayüz ve PDF/SVG çıktılarında `PENDING` ibaresi kesinlikle yasaktır)*.
- **`NOT_APPLICABLE`:** Yalnızca işlem türüne göre hukuken uygulanamaz olduğu denetim gerekçesiyle sabitse (örn. bireysel müşteride tüzel kişi temsil halkası veya iade talebi olmayan dosyada iade halkası) kabul edilir; eksik veri asla `N/A` yapılamaz.

---

## 2. Kanonik Dosya Dizilimi (4 Paket · BELGE-01..13, TALİMAT, EK-01, EK-02)

1. **PAKET A — Satış / Sipariş Öncesi Belgeler (3 Yıl — TKHK / MSY m.20 & TBK):**
   - `BELGE-02`: Mağaza Perakende Satış / Madde 4.3.4 Siparişe Dayalı Fiziki Kıymetli Maden Satış ve Tüketici Hakları Özeti *(Web sitesi e-ticaret satışı değildir)*
   - `BELGE-03`: Ürün, Fiyat Sabitleme, Vergi Kırılımı (`3065 SK m.23/f` Özel Matrah 351 + İşçilik %20) ve Ödeme Bildirimi
   - `BELGE-05`: Kişisel Veri İşleme ve KVKK Aydınlatma Kaydı (`Kurul Kararı 2026/347` — aydınlatma ve açık rıza ayrı)
2. **PAKET B — Tahsilat, MASAK ve Mali Uyum Kayıtları (5 Yıl VUK / 8 Yıl MASAK / 10 Yıl TTK):**
   - `BELGE-01` (`BELGE-E01`): İşlem Özeti ve Hukuki Delil İndeksi
   - `BELGE-04` (`BELGE-E02`): Müşteri Tanıma (KYC), Gerçek Faydalanıcı (m.15) ve Tarih Sürümlü MASAK Kontrol Kaydı
   - `BELGE-08` (`BELGE-E03`): Banka Havalesi / EFT / FAST Tahsilat Kanıt Raporu (`BANK_ORIGINATED` vs `MERCHANT_ENTERED`)
   - `BELGE-09` (`BELGE-E04`): Fatura (`GİB ETTN`), Özel Matrah / İşçilik ve `102/600` Muhasebe Mutabakat Raporu
3. **PAKET C — Fiziki Ürün, Tartım, Teslim ve Kaynak Evrak Kasası:**
   - `TALİMAT` (`BELGE-E07`): Banka Havalesi Ödeme ve Fiziki Teslim Teyit Beyanı (`HMK m.193-200`, `MASAK m.15`)
   - `BELGE-06A` (`BELGE-E05`): Ürün Bireyselleştirme, Kalibre Terazi Tartım ve Tedarik/Stok Çıkış Dökümü
   - `BELGE-06B` (`BELGE-E06B`): Çift Islak İmzalı Fiili Teslim ve Tesellüm Tutanağı
   - `BELGE-07`: Ödeme ve Fiziki Teslim Kronoloji / Kişi Karşılaştırması (ve farklı gönderende `BELGE-E08` 3. Kişi İncelemesi)
   - `EK-02` (`EK-E02`): Evrak Dizini, Dosya Bütünlüğü ve Tam Sayfa Özgün Kaynak Görselleri (`EVRAK-01..N`, yükleme sırası korumalı)
4. **PAKET D — İç Denetim, Smurfing/AML ve Kriptografik Savunma (Müşteriye İmzalatılmaz):**
   - `BELGE-11` (`BELGE-E10` & `BELGE-E11`): Sunucu İşlem Geçmişi, Bağlantılı İşlem (Smurfing) ve AML/ŞİB Değerlendirmesi
   - `BELGE-12` (`BELGE-E09`): İade, Geri Alım, İfa İmkânsızlığı ve Uyuşmazlık Denetim İzi
   - `BELGE-13` (`BELGE-E12`): Çok Halkalı İşlem Bağlantı ve Kontrol Matrisi (`Linkage Matrix`)
   - `EK-01` (`EK-E01`): Kriptografik SHA-256 Delil Manifestosu, Sürüm Zinciri ve Bitcoin OpenTimestamps Zaman Kanıtı

---

## 3. İki Aşamalı Güvenlik Kilidi ve Dosya Kapanış Mimarisi

1. **Ödeme / Sipariş Kesinleştirme Öncesi Kilit (`prePaymentLock`):**
   - `A01` (ürün, fiyat sabitleme zamanı, teklif süresi, ön bilgilendirme), `A02` (satış/teslim koşulları) ve `P01` (somut ürün kalemi) doğrulanmadan ve `370.000 TL+` işlemlerde ön-KYC tamamlanmadan sipariş kesinleşmiş sayılmaz.
   - Varsayılan katılımcı kuralı: `BUYER_EQUALS_PAYER_EQUALS_RECIPIENT`.
2. **Fiziki Teslim Öncesi Kilit (`preDeliveryLock`):**
   - `B01` (`BANK_ORIGINATED` kesinleşmiş ve kuruşu kuruşuna tam havale tahsilatı), `C01` (gönderen = alıcı = teslim alan veya doğrulanmış tüzel kişi/m.15 temsil yetkisi), `P01` (kalibre terazi pozitif net gramaj), `P02` (stok/tedarik eşleşmesi) ve `V01` (`"has altın"` ve yasaklı veri bulunmaması) tam doğrulanmadan fiziki ürün çıkışı bloke edilir (`DELIVERY_BLOCKED`).
3. **Dosya Kapanış ve Sürümleme Kilidi (`fileClosureLock`):**
   - Mühürlenen hiçbir PDF veya manifesto silinemez ve üzerine yazılamaz (`allow_overwrite: false`).
   - Fatura ETTN eklenmesi, yeni evrak yüklenmesi veya inceleme kaydı sonrası dosya bir üst sürüme (`V1 -> V2 -> V3`, önceki sürüm `chain` SHA-256 özetine kriptografik bağlı olarak) yükseltilir.

---

## 4. Operasyonel Belge Şablonları

### FORM A — Banka Havale / EFT / FAST Resmi İşlem ve Gönderen Teyit Talebi
> **Konu:** `[Sipariş No: EVX-...]` / `[Banka İşlem Ref]` Havale/EFT/FAST Tahsilat ve Gönderen Hesap Teyidi  
> **Açıklama:** Şirketimiz `EVOX KIYMETLİ MADENLER TİCARET LİMİTED ŞİRKETİ` nezdindeki `[IBAN]` numaralı ticari hesabımıza `[Tarih/Saat]` tarihinde gelen `[Tutar] TRY` tutarlı transferin; kesinleşmiş valör/hesaba geçiş durumu, gönderen hesap sahibi tam adı/unvanı, gönderen IBAN bilgisi, işlem açıklaması ve varsa iptal/iade/bloke talebi bulunup bulunmadığının resmi banka kanalı üzerinden yazılı olarak teyit edilmesini talep ederiz.

### FORM B — Çift Islak İmzalı Gerçek Fiziki Teslim ve Tesellüm Tutanağı (`BELGE-06B` & `TALİMAT`)
> **Satıcı:** `EVOX KIYMETLİ MADENLER TİCARET LİMİTED ŞİRKETİ` (`Efeler Mah. Menderes Cad. No: 231/B, Buca / İZMİR`)  
> **Sipariş No:** `[EVX-...]` | **Fatura / ETTN:** `[ ]` | **Alıcı:** `[ ]` | **Teslim Alan:** `[ ]`  
> **Havale Gönderen & Maskeli IBAN:** `[ ]` | **Banka İşlem Ref:** `[ ]` | **Fiili Teslim Tarih ve Saati:** `[ ]`  
> **Ürün Satırları:** `[SKU, Ürün Cinsi, Ayar/Milyem, Kalibre Terazi Net Gramajı, Adet, Varsa Seri/KMTS, Toplam Satış Bedeli, Şerh]`  
> *“Yukarıda nitelikleri, ayarı ve kalibre terazi net gramajı belirtilen fiziki kıymetli maden/kuyum ürünlerini EVOX mağazasında bizzat görerek, tartım ve kontrol imkânı sağlanmış olarak eksiksiz teslim aldım. Satış bedelini banka havalesi/EFT/FAST yoluyla ödedim. İşlemi kendi nam ve hesabıma (veya ibraz ettiğim resmi temsil yetkisi kapsamında şirketim adına) gerçekleştirdiğimi, işlemin yatırım/emanet hesabı olmayıp fiziki ürün alımı olduğunu beyan ederim (6100 s. HMK m.193-200, 5549 s. MASAK m.15, 6502 s. TKHK m.15/1-a; kanuni ayıplı mal haklarım saklıdır).”*  
> **Teslim Alan (Müşteri) Islak İmza:** `[ ]` | **Teslim Eden Mağaza Yetkilisi Kaşe & Islak İmza:** `[ ]`

### FORM C — Sonradan Alınan Doğrulama Tutanağı (Geçmiş İşlemler İçin Ek Beyan)
> **Düzenleme Tarihi / Saati:** `[ ]` | **İlgili Geçmiş İşlem Referansı:** `[EVX-...]`  
> **Beyan Veren Rolü ve Kimlik Doğrulaması:** `[ ]` | **Dayanak Kayıtlar:** `[ ]`  
> *“İşbu tutanak geçmiş tarihte düzenlenmiş bir belge süsü verilerek hazırlanmamıştır; mevcut işlem dosyasına ek beyan ve doğrulama amacıyla kendi gerçek düzenleme tarihinde (`append-only`) eklenmiştir ve geçmiş çağdaş kayıtların yerine geçmez.”*  
> **İmza:** `[ ]`

### FORM D — Madde 4.3.4 Sipariş, Fiyat Sabitleme ve Tedarik Mutabakat Formu
> **Sipariş No:** `[EVX-...]` | **Fiyat Sabitleme Tarih/Saati:** `[ ]` | **Teklif & Ödeme Son Saati:** `[ ]`  
> **Ürün Cinsi / Ayarı / Saflığı / Ağırlığı / Adedi:** `[ ]` | **Sabitlenen Toplam Satış Bedeli (KDV Dahil):** `[ ] TRY`  
> **Özel Matrah (`351` / %0 KDV):** `[ ] TRY` | **İşçilik Matrahı + %20 KDV:** `[ ] TRY` | **Planlanan Fiziki Teslim Tarihi:** `[ ]`  
> **Banka Havale Açıklama Kodu:** `[EVX-... Fiziki altın satış bedeli]` | **Varsa Tedarikçi Alış Faturası No:** `[ ]`  
> *(Not: Geç veya eksik ödemede kesinleşmiş fiyat tek taraflı değiştirilmez; süresi dolan ve kabul edilmemiş teklif için yeni müşteri onayı alınır.)*

---

## 5. Yayın Kabul Testleri (14 Zorunlu Kalite ve Hukuk Kapısı)

1. **Test 1 (`MERCHANT_ENTERED` Tahsilat Kilidi):** Yalnızca panelden elle girilen veya banka kaynağı doğrulanmamış (`sourceOrigin !== 'BANK_ORIGINATED'`) havale kaydı asla `PAYMENT_SETTLED` olamaz; teslim kilidi kapalı kalır.
2. **Test 2 (Üçüncü Kişi Havalesi & `REVIEW_HOLD`):** Havale gönderen ile alıcı farklıysa ve doğrulanmış temsil/m.15 dayanağı yoksa `link03_customerToSender = MISMATCH` üretilir; yüksek tutarda işlem otomatik `REVIEW_HOLD` statüsüne alınır.
3. **Test 3 (Yasaklı `"has altın"` İbaresi Blokesi):** Fatura, ürün kalemi veya açıklamada `"has altın"` (`has altin` / `HAS ALTIN`) geçerse `INVOICE_ENGINE` ve `V01` anında `FAIL` üretir ve işlemi bloke eder.
4. **Test 4 (GİB `list[length-1]` Fallback Yasağı):** GİB fatura eşleştirmesinde benzersiz `ettn` (`UUID`) zorunludur; `usedFallbackLastElement: true` veya sipariş/alıcı uyuşmazlığı anında `FAIL` ile reddedilir.
5. **Test 5 (Tarih Sürümlü MASAK Eşikleri):** `06.10.2026` tarihli işlemde `185.000 TL`, `07.10.2026` ve sonrası işlemlerde `370.000 TL` zorunlu KYC, `500.000 TL` EDD ve `30.000 TL` VUK tevsik eşiği deterministik uygulanır.
6. **Test 6 (Kuruş Tam Sayı & MT940/Ekstre Eşleştirmesi):** Ondalık kayma olmadan `12.345,67 TL -> 1234567 kuruş` tam sayı mutabakatı yapılır; `1 kuruş` fark bile `MISMATCH` üretir.
7. **Test 7 (Kalibre Terazi & Sıfır/Negatif Gramaj Blokesi):** Altın/kıymetli maden kalemlerinde sıfır, negatif veya boş gramaj `P01` kontrolünü düşürür ve teslimi engeller.
8. **Test 8 (Sıfır Sorguda `NOT_CHECKED` Dürüstlüğü):** Uyuşmazlık/iade kanalı sorgulanmamışsa (`disputeCheckedAt` yoksa) asla *"uyuşmazlık yok"* denilmez, `NOT_CHECKED` üretilir.
9. **Test 9 (KVKK 2026/347 Aydınlatma / Açık Rıza Ayrımı & Maskeleme):** Sözleşme/kanuni yükümlülük verisi açık rızaya bağlanmaz; çıktılarda TCKN, VKN ve IBAN maskelenir.
10. **Test 10 (Gerçek Bayt SHA-256 & Dürüst OpenTimestamps):** Her belgenin SHA-256 özeti gerçek UTF-8/dosya baytlarıyla birebir tutar; `.ots` Bitcoin blok onayı tamamlanmadan sahte `VERIFIED` yazılmaz.
11. **Test 11 (Append-Only Denetim Zinciri Tahrifat Tespiti):** `audit_chain.jsonl` üzerinde tek bir karakter dahi değiştirildiğinde `verifyAuditChain().valid === false` döner ve kırılan satır tespit edilir.
12. **Test 12 (Fiili Teslim Olmadan Otomatik Teslim Yasağı):** `/api/store/instant-handover` çağrısında `inStoreHandoverConfirmed === true` açıkça verilmeden teslim kaydı oluşturulamaz ve operatör beyan zamanı sunucu zamanından ayrı mühürlenir.
13. **Test 13 (Kurumsal Yapı & Sermaye Doğrulaması):** `EVOX_ENTITY` üzerinde `5.000.000,00 TL` esas sermaye, `Semih Sonbahar` münferit temsil, `47.77.01` ana NACE, `47.12.01` kapsam dışı, `cardPosEnabled === false`, `isWebsiteEcommerce === false` ve `affiliatedWithBelgin === false` değişmezleri doğrulanır.
14. **Test 14 (Sıfır Kart/3DS ve Sıfır Belgin Sızıntısı):** Üretilen hiçbir EVOX delil dosyasında kredi kartı, 3D Secure, ECI, CAVV, RRN, ARN, Sanal POS veya `Belgin` / `BLG-` ibaresi yer alamaz.
