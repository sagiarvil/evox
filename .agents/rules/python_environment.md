# Python ve Node.js Çalışma Ortamı (macOS / Unix — EVOX)

EVOX projesinin birincil çalışma zamanı sıfır dış bağımlılıklı **Node.js** (`node` yerleşik `http`, `crypto`, `fs`, `node:test`) ortamıdır.

- **Node.js Doğrulama & Test:**
  - Sözdizimi: `node --check server/*.js`
  - Birim & Kabul Testleri: `node --test server/tests/evox-evidence.test.js`
- **Python Yardımcı Betikleri (Gerektiğinde):**
  - macOS ortamında `python3` (`encoding='utf-8'` açıkça belirtilerek) kullanılır.
