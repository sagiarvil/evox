# KURAL: Türkçe Karakter (Saf UTF-8 / Sıfır BOM) ve Dosya Düzenleme Standartları

Bu kural; EVOX projesindeki dosyaları düzenlerken Türkçe karakterlerin (`ğ, ü, ş, ı, ö, ç, Ğ, Ü, Ş, İ, Ö, Ç`) bozulmasını ve dosya başında BOM (`0xEF, 0xBB, 0xBF`) oluşmasını kesin olarak engellemek için konulmuştur.

## Kesin Kurallar
1. **Sıfır BOM (BOM-Free UTF-8):** Projedeki tüm `.html`, `.js`, `.json`, `.md`, `.txt` ve `.sh` dosyaları **BOM-suz saf UTF-8** ve **Unix `LF` (`\n`)** satır sonu ile kaydedilir. Dosya başında `0xEF, 0xBB, 0xBF` bulunamaz.
2. **Yerleşik Araç Önceliği:** Dosya düzenlemelerinde terminal `sed`/`awk` yerine her zaman doğrudan UTF-8 güvenli `edit_file` / `write_file` araçları tercih edilir.
3. **Node.js ile Okuma/Yazma:** `fs.readFileSync(path, 'utf8')` ve `fs.writeFileSync(path, content, 'utf8')` kullanılır.
4. **Python ile Okuma/Yazma:** Her zaman `open(path, 'r', encoding='utf-8')` ve `open(path, 'w', encoding='utf-8', newline='\n')` açıkça belirtilir.
5. **PDF Gömmeli Font Uyumu:** `index.html` içindeki yerleşik Inter CIDFont / ToUnicode haritası Türkçe glifleri destekler; `clean()` fonksiyonundaki `NFC` Unicode normalizasyonu asla bozulmaz.
