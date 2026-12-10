# Faiz Macərası — 30 Mərhələli İnteraktiv Riyaziyyat Oyunu

Azərbaycan dilində **"Faiz"** mövzusunu asandan çətinə doğru 30 mərhələdə öyrədən, mobil və masaüstü cihazlara uyğun (PWA dəstəkli) tədris yönümlü platformer/maneə oyunu.

## Xüsusiyyətlər

- **30 Ardıcıl Mərhələ (Asandan Çətinə Doğru):**
  - **Mərhələ 1–10 (Sadə):** Faiz anlayışı, adi və onluq kəsrlərin faizə çevrilməsi, ədədin faizinin tapılması, iki ədədin faiz nisbəti.
  - **Mərhələ 11–20 (Orta):** Faiz artımı və azalması, endirim məsələləri, faizinə görə ədədin tapılması, tərs faiz, bank faizi və komissiya.
  - **Mərhələ 21–30 (Çətin):** Ardıcıl faiz dəyişmələri, qarşılıqlı müqayisə, məhlul məsələləri, nisbət-faiz, həndəsə və imtahan tipli çoxaddımlı məsələlər.
- **Qəhrəman Təkamülü və Güclər:**
  - **Mərhələ 1–10:** 🧭 *Başlanğıc Kəşfiyyatçı* (`1.0×` xal, İpucu gücü)
  - **10-cu sualdan sonra:** 🛡️ *Faiz Cəngavəri* (`1.25×` xal, **50/50 Süzgəc**, **Qoruyucu Qalxan**, ikiqat tullanış)
  - **20-ci sualdan sonra:** 👑 *Riyaziyyat Ustası* (`1.5×` xal, **Formula Gücü**, **İkiqat Qalxan**)
- **Tədris Yönümlü Mexanika:**
  - Səhv cavab zamanı dərhal öyrədici ipucu, düzgün cavabdan sonra isə tam həll izahı göstərilir.
  - **Müəllim Rejimi** vasitəsilə xəritədən istənilən mərhələyə birbaşa keçmək mümkündür.
  - 30-cu mərhələdən sonra dəqiqlik, ümumi xal, vaxt və cəhdləri göstərən Final Qələbə Ekranı açılır.
- **PWA və Offline Dəstək:** İstənilən telefon, planşet və ya kompüterdə ana ekrana əlavə edilib tətbiq kimi işlədilə bilər.

## Lokal İşə Salma (Local Setup)

Heç bir əlavə paket və ya build tələb etmir (Saf HTML5 Canvas + CSS + ES Modules).

```bash
# Python ilə lokal server başlatmaq:
python -m http.server 8080
```

Daha sonra brauzerdə `http://localhost:8080` ünvanını açın.

## Yerləşdirmə (Deployment)

- **GitHub Pages:** Repoda hazır `.github/workflows/deploy-pages.yml` faylı var. GitHub-da *Settings → Pages → Source: GitHub Actions* seçdikdə avtomatik yayımlanır.
- **Vercel / Netlify:** Layihə kökündə `vercel.json` və `netlify.toml` konfiqurasiyaları hazırdır — birbaşa import edib deploy edə bilərsiniz.

## Layihə Strukturu

```text
faiz-macera-oyunu/
├── index.html
├── manifest.webmanifest
├── sw.js
├── vercel.json
├── netlify.toml
├── css/
│   └── styles.css
├── js/
│   ├── app.js
│   ├── audio.js
│   ├── game-canvas.js
│   └── questions.js
├── assets/
│   └── icons/
└── .github/
    └── workflows/
        └── deploy-pages.yml
```
