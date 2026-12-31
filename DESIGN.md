# EVOX Design System & Legal Paper Contract (DESIGN.md)

**Sürüm:** `1.0.0`  
**Kapsam:** `EVOX KIYMETLİ MADENLER TİCARET LİMİTED ŞİRKETİ` dahili Gelen Ödemeler, Mağaza/Sipariş Havale Kaydı, Fatura Taslağı ve A4 Hukuki Delil Dosyası Paneli (`index.html`)  
**Statü:** Zorunlu görsel ve etkileşim sözleşmesi (**Strict Design Lock**)

---

## 0. Amaç ve İş Modeli Bağlamı

EVOX bir halka açık e-ticaret web sitesi veya lüks ürün vitrin mağazası **değildir** (`Belgin` ile hiçbir bağlantısı yoktur).  
EVOX; şirket içi operatörlerin ve yönetimin **Banka Havalesi / EFT / FAST tahsilatlarını, İZKO referanslı gram fiyatlarını, Özel Matrah (`351`) / İşçilik (`%20`) fatura taslaklarını ve SHA-256 + Bitcoin OpenTimestamps mühürlü A4 hukuki delil dosyalarını** sıfır hatayla yönettiği kurumsal bir finans, uyum ve adli delil çalışma alanıdır.

Otorite sırası:
1. Doğrulanmış işlem, banka tahsilatı, mevzuat (`docs/EVOX_KURUMSAL_YAPI_VE_SOZLESME.md` & `docs/EVOX_LEGAL_SHIELD_V4_STANDARDI.md`) ve kriptografik mühür verisi.
2. `DESIGN.md` ve `.agents/rules/design_lock.md`.
3. `index.html` içindeki mevcut CSS tokenları, SVG ikon seti ve yerleşik PDF-1.7 dizgi motoru.

---

## 1. Katı Tasarım Kilidi (Strict Design Lock)

1. Kullanıcı açıkça **"Tasarımı değiştir"** demedikçe `index.html` içindeki mevcut sayfa iskeleti (`aside` sol menü, `header` üst bar, `#market` gram fiyat şeridi, `#stats` 4'lü KPI kartları, `.panel` filtre ve işlem tablosu, `.modal` / `.drawer` / `.modal.paper` pencereleri) **kesinlikle değiştirilemez veya yeniden yazılamaz**.
2. Harici CSS framework'ü (Tailwind CDN, Bootstrap), harici font servisi (Google Fonts) veya üçüncü taraf JS kütüphanesi eklenmesi **yasaktır**; `index.html` sıkı Content-Security-Policy (`default-src 'none'`) altında tek dosya ve çevrimdışı çalışabilir niteliktedir.

---

## 2. Çalışma Zamanı Renk ve Yüzey Tokenları

`index.html` `:root` ve A4 PDF sabitleri tek gerçek kaynaktır:

- **Sayfa Zemini:** `--bg: #f6f8fa` (aydınlık, göz yormayan kurumsal zemin; koyu/dark tema kullanılmaz)
- **Kart ve Panel Yüzeyi:** `#ffffff` (`--line: #e2e7ec` ince kenarlık)
- **Birincil Mürekkep:** `--ink: #17242f` · **İkincil Metin:** `--mut: #697786`
- **EVOX Kurumsal Zümrüt / Teal:** `--g: #006c57` · **Hover / Koyu Teal:** `--gd: #005747` · **Açık Vurgu Zemini:** `--tint: #e8f5ef`
- **Kıymetli Maden Altın Vurgusu:** `--gold: #b28236` (yalnızca metal ikonu, A4 üst başlık alt satırı ve uyarı rozetlerinde ölçülü kullanılır)
- **Durum Hapları (`.pill`):**
  - Doğrulandı / Hazır (`.pill.ok`): `#e6f6ee` zemin, `#007658` metin
  - Bekliyor / İnceleme (`.pill.warn`): `#fff5dd` zemin, `#a26105` metin
  - Hata / Uyuşmazlık (`.pill.err`): `#ffedeb` zemin, `#b9423c` metin
  - Bilgi / Belge Tipi (`.pill.blue`): `#ebf1ff` zemin, `#385ea5` metin
- **A4 SVG & PDF-1.7 Kağıt Tokenları:** `ink: #1a3034`, `teal: #006650`, `slate: #546970`, `gold: #956624`, `paperLine: #dce5e4` (`595 × 842 pt` gerçek A4 vektörel yerleşim).

---

## 3. Tipografi ve Sayısal Hassasiyet

- **Arayüz Yazı Tipi:** `14px Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif` (`letter-spacing: -.017em`).
- **Tablosal Rakamlar (`font-variant-numeric: tabular-nums`):** Tutarlar (`₺`), gramajlar (`0,0000 g`), kuruş/baz puan hesapları ve tarih sütunları dikeyde tam hizalı okunur.
- **PDF Gömülü Font:** Yerleşik `Inter-Regular` ve `Inter-Bold` (`CIDFontType2` + `Identity-H` + `ToUnicode` CMap) Türkçe karakterleri (`ğ, ü, ş, ı, ö, ç, Ğ, Ü, Ş, İ, Ö, Ç, ₺`) dış bağımlılık olmadan vektörel basar.
- **Kuruş ve On Binde Bir Gram Matematiği:** Arayüzde ve PDF'te hiçbir parasal değer kayan nokta (`float`) ile toplanmaz; kuruş tam sayı ve `BigInt` (`1/10000 g`) kullanılır.

---

## 4. Responsive ve Erişilebilirlik Kuralları (WCAG 2.2 AA)

1. **Sıfır Yatay Taşma:** `320px` – `1920px` aralığındaki tüm kırılımlarda (`1320px`, `1160px`, `1050px`, `925px` masaüstü tablodan `.mobilelist` kart görünümüne geçiş, `760px`, `590px`, `520px`, `460px`, `370px`) sayfa düzeyinde yatay kaydırma oluşmaz; `overflow-x: hidden` düzeltme yöntemi olarak kullanılmaz.
2. **Klavye ve Odak Yönetimi:** Tüm etkileşimli öğelerde görünür `:focus-visible` halkası (`outline: 3px solid #4bc69c70`), modal açılışında arka plan `inert` kilidi ve kapanışta önceki odak noktasına dönüş (`lastFocus`) korunur.
3. **Dürüst Durum Gösterimi:** Doğrulanmamış hiçbir banka kaydı, imza, ETTN veya OpenTimestamps kanıtı görsel süsleme amacıyla yeşil/`VERIFIED` gösterilemez.
