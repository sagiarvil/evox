# Katı Tasarım ve Görünüm Koruma Kuralı (Strict Design Lock — EVOX)

1. **Tasarım Değişikliği Kesinlikle Yasaktır:** Kullanıcı açık ve net bir şekilde "Tasarımı değiştir" veya "Yeni bir arayüz tasarla" demediği sürece; `index.html` içindeki hiçbir CSS kuralını, tasarım tokenını (`--bg`, `--ink`, `--g:#006c57`, `--gold:#b28236`), sayfa düzenini (layout), sol menüyü (sidebar), üst barı, KPI kartlarını, modal/drawer pencerelerini veya A4 SVG/PDF sayfa geometrisini KESİNLİKLE DEĞİŞTİRME, YENİDEN YAZMA VEYA KENDİ KAFANA GÖRE "MODERNİZE" ETME.
2. **Orijinal Arayüzü Birebir Koru:** Var olan tüm HTML sınıflarını (class), element ID'lerini, `data-act` aksiyonlarını, DOM hiyerarşisini ve 320px–1920px responsive medya sorgularını %100 orijinal haline sadık kalarak koru.
3. **Sadece Mantık, Mevzuat ve Veri Bağlama:** Yapılacak tüm işlemler yalnızca sunucu API'si (`server/*.js`), hukuki delil motoru, mevzuat kuralları ve doğrulanmış verileri mevcut şablona hatasız basmaktan ibarettir.
4. **Sıfır Yatay Taşma:** Yeni veya düzenlenen hiçbir alan 320px–1920px aralığında yatay taşma üretemez; `overflow-x: hidden` yama yöntemi olarak kullanılamaz.
