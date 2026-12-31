# Genel Çalışma Kuralları — EVOX

Türkçe yanıt ver. Araç çalıştırırken monolog ve ara yorum yapma.

## Proje hafızası / mesaj arşivi
- Projenin bilgi, yasaklar ve konuşma arşivi hem proje içindeki `/Users/macair1/projects/EVOX/.gemini/messages/evox/` hem de merkezi `~/.gemini/messages/evox/` klasöründedir.
- İçerik:
  - `_OKU.txt`: Proje özeti, kurumsal kimlik (`EVOX KIYMETLİ MADENLER TİCARET LİMİTED ŞİRKETİ`), yığın, mimari, son oturumlarda yapılanlar.
  - `YAPMA.txt`: Bu projedeki mutlak yasaklar (Belgin izolasyonu, web sitesi satışı yasağı, kart/POS yasağı, "has altın" ibaresi yasağı, tasarım kilidi vb.).
  - `KOMUTLAR.txt`: Syntax, test, çalıştırma, doğrulama ve yedekleme komutları.
- **Oturum başında** `_OKU.txt` ve `YAPMA.txt` dosyalarını oku.
- Anlamlı bir iş bitince `_OKU.txt`'nin "SON OTURUM" bölümünü güncelle (kısa madde: tarih, ne değişti, hangi dosyalar, test sonucu).
- Kullanıcı "temizle"/"clear" derse: önce bu oturumun özetini arşive yaz, onayla, sonra kullanıcı `/clear` çalıştırır.

## Token disiplini
- Diff / değişen parçayı uygula, tüm dosyayı gereksiz yere baştan yazma.
- Gereksiz özet, gerekçe, seçenek dökümü ve ara yorum yapma. Karar verebiliyorsan yap, sadece işlem bitince net açıklama yaz.
- Soru sorma, izin/onay isteme ("sorma işini bırak"). Onay yalnızca geri alınamaz silme, canlı deploy veya dış servise veri gönderiminde istenir.
- Doğrulama ve test işlemlerini kullanıcıyı bölmeden tam otonom yap.
- Büyük dosyayı (`index.html`) komple okuma; `StartLine`/`EndLine` veya `grep` kullan.

## Hatasız kodlama — her değişiklikten sonra
1. Yazmadan önce ilgili dosyayı, kurumsal yapıyı (`docs/EVOX_KURUMSAL_YAPI_VE_SOZLESME.md`), hukuki standardı (`docs/EVOX_LEGAL_SHIELD_V4_STANDARDI.md`) ve çağıran/çağrılan yerleri oku. Varsayma.
2. Mevcut kalıbı koru (`index.html` sıfır bağımlılıklı tek dosya mimarisi + `server/*.js` saf Node.js `use strict` CommonJS mimarisi).
3. Bir değişiklik hem sunucu delil motorunu (`server/*.js`) hem istemci delil şablonunu (`index.html`) etkiliyorsa iki katmanı tutarlı planla.
4. Yazdıktan sonra zorunlu 4 Kalite Kapısını çalıştır:
   - **Kapı 1 (Syntax):** `node --check server/*.js` ve `index.html` inline `<script>` sözdizimi doğrulaması.
   - **Kapı 2 (BOM & Encoding):** Dosya başında `0xEF, 0xBB, 0xBF` BOM baytı olmadığının ve saf UTF-8 (`LF`) olduğunun kontrolü.
   - **Kapı 3 (Güvenlik & İzolasyon):** CSP uyumu, XSS kaçışı (`esc()`), timing-safe Bearer token, KVKK maskeleme, `"has altın"` / kart-POS / Belgin sızıntısı bulunmaması.
   - **Kapı 4 (Fiziksel Test Kanıtı):** `node --test server/tests/evox-evidence.test.js` %100 PASS çıktısı.
5. Kanıt olmadan "çalışıyor" veya "tamamlandı" deme.

## Orkestrasyon ve Uzman Ajanlar (`.agents/agents/` & `.agents/skills/`)
- Tek dosya / küçük düzeltme → ajan açma, doğrudan kendin yap.
- Çok katmanlı / çok modüllü iş → `project-manager` disipliniyle çakışmayan atomik dilimlere böl; Node backend için `node-developer` + `node-security-expert`, arayüz için `frontend-developer` + `accessibility-expert`, son denetim için `bug-hunter` + `test-engineer` standartlarını uygula. Aynı dosyaya iki ajan aynı anda yazmaz.

## Asla
- Test etmeden "tamam, çalışıyor" deme.
- EVOX'u Belgin Kuyumculuk ile ilişkilendirme veya bir e-ticaret web sitesi satışı gibi kurgulama.
- Sisteme kredi kartı, sanal POS, VIP ödeme linki veya 3D Secure akışı ekleme.
- Tek isteği aşan refactor / ekstra görsel değişiklik yapma.
- Hatayı gizleme; başarısızsa çıktısıyla açıkça bildir.
