---
name: design-engine-chain
description: 7 Motorlu Uçtan Uca Tasarım Mühendisliği Zinciri (Taste Skill + Impeccable + React Bits + GSAP Skills + Playwright CLI + transitions.dev + designlang).
---

# 7 Motorlu Tasarım Mühendisliği Orkestrasyon Zinciri (Design Engine Chain)

Bu beceri, web tasarımının tüm parçalarını kapsayan 7 bağımsız motoru deterministik bir yürütme zinciriyle birleştirir:

```mermaid
flowchart LR
    M7["1. designlang\n(Token & DNA Çıkarımı)"] --> M1["2. Taste Skill\n(Sanat Yönetimi & Anti-Slop)"]
    M1 --> M2["3. Impeccable\n(Arayüz İnceleme & Sertleştirme)"]
    M2 --> M3["4. React Bits\n(Animasyonlu Bileşen Kütüphanesi)"]
    M3 --> M6["5. transitions.dev\n(Arayüz & Sayfa Geçişleri)"]
    M6 --> M4["6. GSAP Skills\n(ScrollTrigger & Timeline Motoru)"]
    M4 --> M5["7. Playwright CLI\n(Canlı Tarayıcı Doğrulama & Snapshot)"]
```

---

## 🔗 Zincir Adımları ve Motor Entegrasyonu

### 1. `designlang` (Tasarım Değişkenleri ve Token Çıkarımı)
- **Komut / Yürütücü:** `designlang extract <url> -o design/`
- **Girdi:** Canlı hedef URL veya referans tasarım.
- **Çıktı:** W3C DTCG Token'ları, `DESIGN.md`, Tailwind config, React teması, CSS değişkenleri.
- **Zincirdeki Rolü:** Tasarım sisteminin temel renk, tipografi ve boşluk omurgasını kurar.

### 2. `taste-skill` / `design-taste-frontend` (Görsel Yön & Sanat Yönetimi)
- **Kural:** Şablonlaşmış, klişe "AI-slop" tasarımları (mor/pembe gradyanlar, 3'lü kart dizilimleri) filtreler.
- **Çıktı:** Özgün kompozisyon, kurumsal tipografik hiyerarşi, editorial layout mimarisi.

### 3. `impeccable` (Arayüz İnceleme & Tasarım Sertleştirme)
- **Kapsam:** Tipografi ritmi, kontrast, boşluk hiyerarşisi, WCAG 2.2 AA erişilebilirlik, edge-case UI durumları (loading, empty states, error).
- **Çıktı:** Kodun arayüz kalitesi denetlenir ve ortak tasarım diline göre sertleştirilir.

### 4. `react-bits` (Hazır Animasyonlu Bileşen Entegrasyonu)
- **Kapsam:** 215+ yaratıcı bileşen (Text scramble, aurora/shader arka planlar, interaktif hover, magnetic butonlar).
- **Çıktı:** Proje ihtiyaçlarına göre optimize edilmiş hazır React bileşen kodları.

### 5. `transitions.dev` (`transitions-polish`) (Arayüz Geçişleri)
- **Kapsam:** Sayfa View Transitions, modal ölçeklemeleri, drawer slide efektleri, micro-interactions.
- **Çıktı:** 60fps CSS / View Transitions API ve pürüzsüz DOM geçişleri.

### 6. `gsap-skills` (GSAP, ScrollTrigger & Timeline Motoru)
- **Kapsam:** `@gsap/react` (`useGSAP`), scoping, timeline sequencing, ScrollTrigger entegrasyonu ve bellek sızıntısız unmount temizliği.
- **Çıktı:** Donanım hızlandırmalı, pürüzsüz ve hafıza tasarruflu animasyon mimarisi.

### 7. `playwright-cli` (Gerçek Tarayıcı Kontrolü & Görsel Doğrulama)
- **Komut / Yürütücü:** `npx playwright test`, snapshot ve DOM denetimleri.
- **Çıktı:** Gerçek Chromium/WebKit motorunda piksel ve etkileşim doğrulaması, Demir Kanıt (Iron Law Proof).
