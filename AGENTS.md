# EVOX Kıymetli Madenler — Ajan Kuralları ve Mutlak Yönetişim Şartnamesi (AGENTS.md)

## 1. Kurumsal Kimlik ve Tam İzolasyon (Source of Truth — Zorunlu)

Her kod, yasal belge, fatura taslağı, API, mevzuat eşiği, veritabanı veya arayüz değişikliğinden önce aşağıdaki iki kanonik şartname birlikte uygulanır:
1. `docs/EVOX_KURUMSAL_YAPI_VE_SOZLESME.md` (`20.12.2026` Kuruluş Sözleşmesi, İZTO/NACE Kayıt Planı ve KTBS Operasyon Şartnamesi)
2. `docs/EVOX_LEGAL_SHIELD_V4_STANDARDI.md` (`EVOX LEGAL SHIELD V4.0` — 100/100 Hukuki Delil ve Kabul Standardı)

- **Ticaret Unvanı:** `EVOX KIYMETLİ MADENLER TİCARET LİMİTED ŞİRKETİ`
- **Şirket Türü ve Süresi:** Tek Ortaklı Limited Şirket (6102 s. TTK) · Belirsiz süreli
- **Kurucu / Tek Ortak (%100) / Münferit Müdür:** **Semih Sonbahar** (Süresiz müdür, münferit imzasıyla temsil ve ilzam)
- **Esas Sermaye:** **`5.000.000,00 TL`** (Beş Milyon Türk Lirası — her biri `25,00 TL` itibari değerde `200.000` adet esas sermaye payı, %100 nakdî taahhüt, tescili izleyen 24 ay içinde ödenecek)
- **Şirket Merkezi:** `Efeler Mahallesi, Menderes Caddesi No: 231/B, Buca / İZMİR`
- **Oda ve Yetki Merci:** İzmir Ticaret Odası (`İZTO` — esnaf odası kaydı yapılmaz) · İzmir Ticaret İl Müdürlüğü (`KTBS` Kuyum Ticareti Yetki Belgesi — 2026 Buca yıllık harç: `60.000 TL`; yetki belgesi ve işyeri ruhsatı alınmadan satışa başlanmaz)
- **Ana NACE Kodu:** `47.77.01` (Perakende kuyumculuk) · **Çıkarılan NACE Kodu:** `47.12.01` (İnternetten uzmanlaşmamış perakende ticaret kapsam dışıdır)
- **Koşullu / Ek NACE Kodları:** `46.82.03` (Toptan işlenmemiş altın — Hazine ve Maliye Bakanlığı + Ticaret Bakanlığı yazılı yetkisi olmadan başlanmaz), `46.48.01` (Toptan mamul takı), `47.77.03` (Perakende saat), `47.77.02` (Perakende gümüş), `62.10.00` ve `70.20.01` (Yazılım ve danışmanlık — **Madde 4.7 uyarınca kuyum işyerinde yürütülemez, yalnızca ayrı kayıtlı işyerinde yürütülür**)

### Belgin İzolasyonu ve İş Modeli Ayrımı (DEĞİŞMEZ KURAL)
1. **Belgin İle Sıfır Bağlantı:** EVOX'un Belgin Kuyumculuk veya `belginkuyumculuk.com` web sitesi ile **hiçbir hukuki, ticari, teknik, ortaklık, marka, alan adı, veritabanı veya yedekleme bağlantısı YOKTUR**. EVOX kod tabanında, belgelerinde, manifestolarında veya API yanıtlarında `Belgin`, `BLG-`, `belginkuyumculuk` ibaresi kesinlikle yer alamaz ve Belgin dizinlerine (`/Users/macair1/projects/belgin`, `/var/www/belgin`, `/var/backups/belgin-db`) asla dokunulamaz.
2. **Web Sitesi E-Ticaret Satışı Değildir:** EVOX bir e-ticaret web sitesi, halka açık ürün vitrini, online alışveriş sepeti veya pazaryeri (`MARKETPLACE`) mağazası **DEĞİLDİR**! SEO katalog sayfaları, ürün sepeti, online kredi kartı checkout akışı veya pazaryeri entegrasyonu içermez.
3. **Gerçek Faaliyet ve Satış Kanalları:**
   - **Fiziki Mağaza Perakende Satışı (`PHYSICAL_STORE`):** Buca / İzmir mağazasında ürünün görülerek, kalibre terazide tartılarak, banka havalesi/EFT/FAST ile tahsil edilip çift ıslak imzalı tutanakla elden teslim edilmesi.
   - **Siparişe Dayalı Fiziki Kıymetli Maden Satışı, Fiyat Sabitleme ve Tedarik (`ORDER_BASED_PHYSICAL_SALE` — Ana Sözleşme Madde 4.3.4):** Sipariş öncesinde ürün cinsi, ayarı/saflığı, ağırlığı, adedi, toplam satış bedeli, teklif süresi, **fiyatın sabitlendiği tarih/saat**, **ödeme son saati** ve **teslim tarihinin** müşteriye bildirilip mutabakatın kaydedilmesi; tahsilatın şirketin kendi ticari banka hesabına **Banka Havalesi / EFT / FAST** ile yapılması; ürünün şirket stokundan veya yetkili üretici/toptancıdan **şirket kendi nam ve hesabına** (alış faturası şirket adına) tedarik edilip müşteri adına satış faturası kesilerek kararlaştırılan sürede **fiziken teslim edilmesi**. *(Yalnızca siparişin uzaktan iletişim araçlarıyla tüketiciyle kurulduğu hallerde 6502 s. TKHK m.48 ve MSY m.15/1-a, m.16, m.20 hükümleri koşullu yasal koruma olarak saklı tutulur.)*

Otorite sırası: kullanıcının en güncel açık talebi > `docs/EVOX_KURUMSAL_YAPI_VE_SOZLESME.md` & `docs/EVOX_LEGAL_SHIELD_V4_STANDARDI.md` > doğrulanmış sunucu/işlem/banka/fatura source-of-truth (`server/compliance-config.js`) > görsel scope'ta `DESIGN.md` > diğer operasyon kuralları.

---

## 2. UI / Tasarım İşleri — Zorunlu

Kullanıcıya görünen `index.html` arayüzü, CSS, tablo, modal/drawer, fatura taslağı veya A4 SVG/PDF delil sayfası değişikliğinden önce:
1. `DESIGN.md` ve `.agents/rules/design_lock.md` dosyalarını tamamen oku.
2. `index.html` içindeki mevcut CSS tokenlarını (`--bg`, `--ink`, `--mut`, `--g`, `--gd`, `--line`, `--tint`, `--gold`) ve state yapısını oku.
3. İşlem, tutar (kuruş tam sayı), mühür (`seals`), evrak (`files`) ve mevzuat verisini görsel katmandan ayrı gerçek kaynak olarak koru.
4. Kullanıcı açıkça *"Tasarımı değiştir"* demedikçe hiçbir görsel bileşeni, renk paletini, menüyü veya sayfa düzenini değiştirme (**Strict Design Lock**).

---

## 3. Değişmezler ve Mutlak Yasaklar

- **Yalnızca Banka Havalesi / EFT / FAST (SIFIR KART / SIFIR POS KURALI):**
  1. Tahsilat yalnızca şirketin kendi ticari banka hesaplarına gelen **Banka Havalesi / EFT / FAST** ile yapılır (`cardPosEnabled: false`, `ALLOW_CARD_POS: false`).
  2. Sisteme kredi kartı, Sanal POS, Fiziki POS, VIP Ödeme Linki, 3D Secure, ECI/CAVV/RRN/ARN, kart ağı CE3.0 kuralları veya nakit gişe tahsilatı (`CASH_COUNTER_POLICY_MAX: 0.00`) **KESİNLİKLE EKLENEMEZ**.
  3. Müşteri dekont görüntüsü veya panelden elle girilen kayıt (`MERCHANT_ENTERED`) tek başına kesinleşmiş banka tahsilatı (`PAYMENT_SETTLED` / `BANK_ORIGINATED`) sayılamaz.
- **Emanet, Aracılık ve Yatırım Vaadi Yasağı (Madde 4.3.1 & 4.3.4):**
  - Şirket başkaları adına altın hesabı açamaz, emanet altın veya emanet para kabul edemez, müşteri hesabına komisyonculuk yapamaz, getiri/değer koruma veya sabit fiyattan geri alım garantisi veremez. Tüm işlemler kendi nam ve hesabına fiziki ürün satışıdır.
- **Fatura, Özel Matrah ve Yasaklı İbare Kuralı (DEĞİŞMEZ KURAL):**
  1. Fatura kesilirken, fatura taslağında, ürün kalemlerinde veya hukuki delil raporlarında **ASLA `"has altın"` ibaresi kullanılmaz** (`PROHIBIT_HAS_ALTIN_IN_INVOICE: true`).
  2. Özel matrah (`3065 SK m.23/f` Kod `351`, `%0` KDV) satırlarında **"Kıymetli Maden Bedeli (Özel Matrah)"** veya doğrudan ürün adı (`24 Ayar Kıymetli Maden`, `22 Ayar Altın`, `14 Ayar Altın` vb.); işçilik satırlarında ise `%20` KDV ile **"İşçilik"** / **"İşçilik Bedeli"** ayrımı uygulanır.
  3. GİB e-Arşiv / e-Fatura eşleştirmesinde benzersiz `ettn` (`invoiceUuid` — RFC 4122 UUID) zorunludur. GİB listelerinden fatura çekilirken veya eşleştirilirken **ASLA `list[list.length - 1]` veya `list[0]` son eleman fallback'i kullanılamaz**; alıcı, tutar (kuruş tam sayı) ve sipariş numarası birebir doğrulanır.
  4. VUK m.231/5 uyarınca teslimden itibaren azami **7 gün** fatura düzenleme süresi takip edilir.
- **Madde 4.3.4 Sipariş, Fiyat Sabitleme ve Dörtlü Eşleştirme Kuralı:**
  1. Sipariş teyidinde sipariş numarası (`EVX-...`), fiyatın sabitlendiği tarih/saat, ödeme son saati ve teslim tarihi yer alır.
  2. Banka açıklamasında sipariş numarası ve *"fiziki altın satış bedeli"* standardı esas alınır.
  3. **Ödeme + varsa tedarik alış faturası + satış faturası + fiziki teslim belgesi** aynı siparişle eşleştirilir.
  4. Geç veya eksik ödemede kesinleşmiş fiyat tek taraflı değiştirilmez; süresi dolan ve kabul edilmemiş teklif için **yeni müşteri onayı** alınır.
  5. Tüketici satışında stok yokluğu tek başına ifa imkânsızlığı sayılmaz; gerçek ifa imkânsızlığında öğrenme tarihinden itibaren **3 gün** içinde yazılı/kalıcı veri saklayıcısıyla bildirim ve en geç **14 gün** içinde **yalnızca orijinal ödeyen IBAN'ına** tam iade zorunludur.
- **İZKO Referans Gram Fiyatları ve Sıfır Bulut Maliyeti Kuralı:**
  - Merkezi gram fiyatları (`24 Ayar Kıymetli Maden`, `22 Ayar Altın`, `14 Ayar Altın`) İZKO normal *"Satış"* sütunu referansıyla operatör kontrolünde veya panoya yapıştırılarak sıfır bulut maliyetiyle güncellenir (`K.K. Satış` sütunu kullanılmaz; önceki kayıtlı işlemlerin geçmiş fiyatları asla ezilmez).
  - Arka planda ücretli servis, sürekli sunucu polling veya sürpriz bulut faturası çıkaracak hiçbir döngü yazılamaz (`sagiarvil@gmail.com` sıfır borç / sıfır sürpriz maliyet anayasası).
- **Tarih Sürümlü MASAK, KVKK 2026/347 ve Saklama Kuralı:**
  - Tüm eşikler `server/compliance-config.js` üzerinden işlem tarihine göre çözümlenir (`07.10.2026` öncesi `185.000 TL`, `07.10.2026` sonrası `370.000 TL` kanuni MASAK KYC; `500.000 TL` EDD; `30.000 TL` VUK banka tevsiki; `12.000 TL` iç güvenlik kontrolü).
  - KVKK aydınlatma metni ile açık rıza birbirinden ayrıdır (`Kurul Kararı 2026/347`); çıktılarda TCKN/VKN ve IBAN maskelenir.
  - Saklama süreleri: Uzaktan/ön bilgilendirme kayıtları **3 yıl**, VUK **5 yıl**, MASAK **8 yıl**, TTK **10 yıl**, rutin CCTV azami **90 gün**.
- **Sıfır `PENDING` İbaresi Kuralı (DEĞİŞMEZ KURAL):**
  - Arayüzde (`index.html`), durum haplarında (`.pill`), çekmecelerde, A4 SVG/PDF yasal delil sayfalarında (`makeDossier`), sunucu kanonik belgelerinde (`BELGE-E01..E12`, `EK-E01`, `EK-E02`) ve API çıktılarında **ASLA `"PENDING"` (`PAYMENT_PENDING`, `ETTN PENDING`, `KDV PENDING` vb.) ibaresi yer alamaz**. Kaydı bulunmayan opsiyonel satırlar gizlenir (`compactRows`), zorunlu satırlarda ise Türkçe kurumsal durum ifadeleri (*"VUK m.231/5 yasal fatura süresinde"*, *"Panel işlem kaydı"*, *"Sunucu zaman damgası kuyruğuna alındı"*, *"Ayrı ERP üzerinden takip edilmektedir"* vb.) kullanılır.
- **Değiştirilemez Delil Kasası, SHA-256 ve Bitcoin OpenTimestamps Kuralı:**
  - Gerçekleşmemiş fiziki teslim önceden seçili/tamamlanmış (`prefilled`) yapılamaz; olay zamanı, beyan kayıt zamanı, sunucu zamanı ve rapor üretim zamanı ayrı tutulur; istemci cihaz saati üretimde tek başına hukuki delil sayılamaz.
  - Mühürlenmiş sürüm (`seals`), kaynak evrak (`raw_sources/`) ve denetim zinciri (`audit_chain.jsonl`) **append-only** çalışır; silme ve üzerine yazma yasaktır.
  - OpenTimestamps (`.ots`) zaman kanıtı Bitcoin blok onayı tamamlanmadan sahte `VERIFIED` gösterilemez.
- **Üretim Sunucusu ve Sıfır Veri Kaybı Yedekleme Kuralı:**
  - Sunucu tarafı `server/evox-api.js` (varsayılan `127.0.0.1:8785`, `/var/www/evox/vps-data`) ve yedekleme betiği `server/backup.sh` (`/var/backups/evox-db`, 30 gün koruma + SHA-256 doğrulama) kendi izole dizinlerinde çalışır; başka hiçbir projenin dizinine dokunmaz.
- **Responsive ve CSP Güvenliği:**
  - `index.html` sıkı Content-Security-Policy (`default-src 'none'`, yalnızca `alice.btc.calendar.opentimestamps.org` ve `izko.org.tr/guncel-kur` çerçevesi) ile çalışır; harici CDN, Google Fonts, analitik veya üçüncü taraf script eklenemez.
  - 320px–1920px aralığında yatay taşma üretilmez; `overflow-x: hidden` yama olarak kullanılmaz.

---

## 4. Kalite Kapıları (4/4 PASS Zorunluluğu)

Hiçbir görev aşağıdaki 4 kapı terminal çıktısıyla doğrulanmadan tamamlanmış sayılamaz:
1. **Kapı 1 — Sözdizimi (Syntax PASS):** `node --check server/*.js` ve `index.html` inline script kontrolü `0` hata.
2. **Kapı 2 — Saf UTF-8 & Sıfır BOM (BOM PASS):** Tüm dosyalarda `0` BOM baytı (`0xEF, 0xBB, 0xBF` yasak) ve temiz `LF` satır sonu.
3. **Kapı 3 — Güvenlik & Kurumsal İzolasyon (Security PASS):** XSS kaçışı, timing-safe auth, `"has altın"` / kart-POS / Belgin sızıntısı bulunmaması.
4. **Kapı 4 — Fiziksel Test Kanıtı (Iron Law Proof PASS):** `node --test server/tests/evox-evidence.test.js` %100 yeşil (`PASS`).
