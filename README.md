# Faiz Macərası — 30 Mərhələli İnteraktiv Riyaziyyat Platformeri

Azərbaycan dilində **"Faiz"** mövzusunu asandan çətinə doğru 30 mərhələdə öyrədən, əl ilə idarə olunan, mobil və masaüstü cihazlara uyğun (PWA dəstəkli) platformer/macəra oyunu.

## Əsas Mexanikalar

- **Əl ilə İdarəetmə (Manual Control):**
  - **İrəli / Geri:** `→` / `←` və ya `D` / `A` (mobildə toxunuş düymələri)
  - **Tullanmaq:** `Space`, `↑` və ya `W` (tikanlar, dronlar və uçurumların üstündən; Tier 2+ ikiqat tullanış)
  - **Əyilmək (Crouch/Duck):** `↓` və ya `S` (yüksək lazer maneələrin və uçan dronların altından keçmək üçün)
- **2 Haqq (❤️❤️) və Qalxan (🛡️) Sistemi:**
  - Hər oyunda 2 haqqınız var. Fiziki maneəyə dəydikdə və ya səhv cavab verdikdə 1 haqq çıxılır.
  - **Qalxan (🛡️)** səhnədən toplanır və ya enerji (`⚡`) ilə alınır; növbəti zərbəni və ya səhv cavabı itkisiz udur.
  - Bütün 2 haqq bitdikdə **Oyun Bitdi** ekranı açılır və oyun tam sıfırlanaraq **1-ci mərhələdən** yenidən başlayır.
- **30 Ardıcıl Mərhələ və Qəhrəman Təkamülü:**
  - **Mərhələ 1–10 (Sadə):** 🧭 *Başlanğıc Kəşfiyyatçı* (`1.0×` xal, İpucu)
  - **Mərhələ 11–20 (Orta):** 🛡️ *Faiz Cəngavəri* (`1.25×` xal, İkiqat Tullanış, **50/50 Süzgəc**)
  - **Mərhələ 21–30 (Çətin):** 👑 *Riyaziyyat Ustası* (`1.5×` xal, **Formula Gücü**)
- **Səs Effektləri və Fon Musiqisi:** Offline Web Audio API səs effektləri (`🔊`) və açılıb-bağlanan fon musiqisi (`🎵`).
- **PWA və Offline Dəstək:** İstənilən cihazda ana ekrana quraşdırıla və internetsiz işləyə bilər.

## Lokal İşə Salma

```bash
python -m http.server 8080
```

Brauzerdə `http://localhost:8080` ünvanını açın.

## Yerləşdirmə (Deployment)

- **GitHub Pages:** `.github/workflows/deploy-pages.yml` iş axını hazırdır (*Settings → Pages → Source: GitHub Actions*).
- **Vercel / Netlify:** Kök qovluqda `vercel.json` və `netlify.toml` konfiqurasiyaları mövcuddur.
