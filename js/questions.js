/**
 * 30 Progressive Percentage ("Faiz") Questions in Azerbaijani
 * Tiers:
 *   1 (Levels 1-10): Sadə (Foundations, conversions, simple % of number)
 *   2 (Levels 11-20): Orta (Increase/decrease, reverse %, discounts, interest, commission)
 *   3 (Levels 21-30): Çətin (Successive changes, mixtures, ratios, geometry, multi-step)
 */

export const TIERS = {
  1: {
    id: 1,
    name: "Sadə",
    badge: "Başlanğıc Mərhələ",
    characterTitle: "Başlanğıc Kəşfiyyatçı",
    characterSubtitle: "Sürətli Tullanış • 1.0× Xal",
    multiplier: 1.0,
    themeName: "Yaşıl Vadi",
    color: "#10b981",
    accent: "#34d399",
    skyTop: "#0c4a6e",
    skyBottom: "#0284c7",
    groundColor: "#065f46",
    grassColor: "#10b981"
  },
  2: {
    id: 2,
    name: "Orta",
    badge: "Yüksələn Güc",
    characterTitle: "Faiz Cəngavəri",
    characterSubtitle: "50/50 Süzgəc + Qoruyucu Qalxan • 1.25× Xal",
    multiplier: 1.25,
    themeName: "Kristal Kanyon",
    color: "#38bdf8",
    accent: "#a855f7",
    skyTop: "#1e1b4b",
    skyBottom: "#312e81",
    groundColor: "#1e293b",
    grassColor: "#38bdf8"
  },
  3: {
    id: 3,
    name: "Çətin",
    badge: "Ustalıq Zirvəsi",
    characterTitle: "Riyaziyyat Ustası",
    characterSubtitle: "Formula İpucusu + 50/50 + İkiqat Qalxan • 1.5× Xal",
    multiplier: 1.5,
    themeName: "Qızıl Kosmik Qala",
    color: "#f59e0b",
    accent: "#ec4899",
    skyTop: "#090d16",
    skyBottom: "#3b0764",
    groundColor: "#1f1235",
    grassColor: "#f59e0b"
  }
};

export const QUESTIONS = [
  // ==================== TIER 1: SADƏ (1–10) ====================
  {
    id: 1,
    tier: 1,
    topic: "Faiz anlayışı",
    obstacleName: "Taxta Körpü Qapısı",
    obstacleType: "gate",
    question: "50% aşağıdakı adi kəsrlərdən hansına bərabərdir?",
    options: ["1/2", "1/4", "1/5", "1/10"],
    correctIndex: 0,
    hint: "Faiz ədədin 100-də bir hissəsidir. 50/100 kəsrini ixtisar et.",
    explanation: "Faiz 100-də bir hissə deməkdir. 50% = 50/100 = 1/2."
  },
  {
    id: 2,
    tier: 1,
    topic: "Kəsri faizə çevirmək",
    obstacleName: "Çay Daşları",
    obstacleType: "gap",
    question: "1/4 kəsrini faizlə ifadə edin.",
    options: ["20%", "25%", "40%", "75%"],
    correctIndex: 1,
    hint: "Adi kəsri faizə çevirmək üçün onu 100%-ə vurmaq lazımdır.",
    explanation: "Kəsri faizə çevirmək üçün 100%-ə vururuq: (1/4) × 100% = 25%."
  },
  {
    id: 3,
    tier: 1,
    topic: "Onluq kəsri faizə çevirmək",
    obstacleName: "Sarmaşıq Divarı",
    obstacleType: "barrier",
    question: "0,75 onluq kəsrini faizlə yazın.",
    options: ["7,5%", "75%", "0,75%", "750%"],
    correctIndex: 1,
    hint: "Onluq kəsrdə vergülü 2 rəqəm sağa çək (100-ə vur).",
    explanation: "Onluq kəsri faizə çevirmək üçün 100-ə vururuq: 0,75 × 100% = 75%."
  },
  {
    id: 4,
    tier: 1,
    topic: "Faizi onluq kəsrə çevirmək",
    obstacleName: "Tikanlı Çəpər",
    obstacleType: "spikes",
    question: "35%-i onluq kəsrlə ifadə edin.",
    options: ["3,5", "0,035", "0,35", "35"],
    correctIndex: 2,
    hint: "Faizi onluq kəsrə çevirmək üçün ədədi 100-ə böl.",
    explanation: "Faizi onluq kəsrə çevirmək üçün 100-ə bölürük: 35 : 100 = 0,35."
  },
  {
    id: 5,
    tier: 1,
    topic: "Ədədin 10%-ni tapmaq",
    obstacleName: "Qaya Maneəsi",
    obstacleType: "barrier",
    question: "240 ədədinin 10%-i neçədir?",
    options: ["12", "24", "48", "2,4"],
    correctIndex: 1,
    hint: "İstənilən ədədin 10%-ni tapmaq üçün onu 10-a bölmək kifayətdir.",
    explanation: "240 × 10 / 100 = 240 : 10 = 24."
  },
  {
    id: 6,
    tier: 1,
    topic: "Ədədin 25%-ni tapmaq",
    obstacleName: "Yel Dəyirmanı Keçidi",
    obstacleType: "gate",
    question: "80 ədədinin 25%-ni tapın.",
    options: ["16", "20", "25", "40"],
    correctIndex: 1,
    hint: "25% ədədin dörddə biri (1/4 hissəsi) deməkdir.",
    explanation: "25% = 1/4 olduğu üçün 80 : 4 = 20."
  },
  {
    id: 7,
    tier: 1,
    topic: "Ədədin 50%-ni tapmaq",
    obstacleName: "Asma Körpü",
    obstacleType: "gap",
    question: "150 ədədinin 50%-i neçəyə bərabərdir?",
    options: ["50", "65", "75", "100"],
    correctIndex: 2,
    hint: "50% ədədin tam yarısı deməkdir.",
    explanation: "50% ədədin yarısı (1/2) deməkdir: 150 : 2 = 75."
  },
  {
    id: 8,
    tier: 1,
    topic: "Ədədin faizini tapmaq",
    obstacleName: "Bazar Qülləsi",
    obstacleType: "barrier",
    question: "60 manatın 20%-i neçə manatdır?",
    options: ["10 AZN", "12 AZN", "15 AZN", "18 AZN"],
    correctIndex: 1,
    hint: "60-ı 20-yə vurub 100-ə böl (və ya 5-ə böl).",
    explanation: "60 × 20 / 100 = 1200 / 100 = 12 AZN."
  },
  {
    id: 9,
    tier: 1,
    topic: "İki ədədin faiz nisbəti",
    obstacleName: "Qədim Darvaza",
    obstacleType: "gate",
    question: "15 ədədi 60 ədədinin neçə faizidir?",
    options: ["15%", "20%", "25%", "30%"],
    correctIndex: 2,
    hint: "Birinci ədədi ikinci ədədə bölüb 100%-ə vur: (15 / 60) × 100%.",
    explanation: "(15 / 60) × 100% = (1/4) × 100% = 25%."
  },
  {
    id: 10,
    tier: 1,
    topic: "Sadə mətn məsələsi (Mərhələ 10 Sınağı)",
    obstacleName: "Yaşıl Vadi Qalası",
    obstacleType: "boss",
    question: "Sinifdə 30 şagird var. Onların 60%-i qızdır. Sinifdə neçə qız şagird var?",
    options: ["12", "16", "18", "20"],
    correctIndex: 2,
    hint: "30 ədədinin 60%-ni tapmaq üçün (30 × 60) / 100 hesabla.",
    explanation: "30 × 60 / 100 = 1800 / 100 = 18 qız şagird."
  },

  // ==================== TIER 2: ORTA (11–20) ====================
  {
    id: 11,
    tier: 2,
    topic: "Faiz artımı",
    obstacleName: "Kristal Şəlalə",
    obstacleType: "barrier",
    question: "200 ədədini 15% artırsaq, neçə alınar?",
    options: ["215", "220", "230", "240"],
    correctIndex: 2,
    hint: "Əvvəlcə 200-ün 15%-ni tap, sonra alınan ədədi 200-ün üzərinə gəl.",
    explanation: "200-ün 15%-i = 200 × 0,15 = 30. Artımdan sonra: 200 + 30 = 230."
  },
  {
    id: 12,
    tier: 2,
    topic: "Faiz azalması",
    obstacleName: "Lazer Səddi",
    obstacleType: "spikes",
    question: "120 ədədini 25% azaltsaq, neçə alınar?",
    options: ["85", "90", "95", "100"],
    correctIndex: 1,
    hint: "120-nin 25%-ni (dörddə birini) tapıb 120-dən çıx.",
    explanation: "120-nin 25%-i = 120 : 4 = 30. Azalmadan sonra: 120 - 30 = 90."
  },
  {
    id: 13,
    tier: 2,
    topic: "Endirim məsələsi",
    obstacleName: "Kanyon Keçidi",
    obstacleType: "gate",
    question: "Qiyməti 80 AZN olan gödəkçəyə 20% endirim edildi. Yeni qiymət neçə manatdır?",
    options: ["60 AZN", "64 AZN", "68 AZN", "72 AZN"],
    correctIndex: 1,
    hint: "Endirim məbləğini (80-in 20%-ni) tap və 80-dən çıx (və ya 80 × 0,80).",
    explanation: "Endirim: 80 × 0,20 = 16 AZN. Yeni qiymət: 80 - 16 = 64 AZN."
  },
  {
    id: 14,
    tier: 2,
    topic: "Faizinə görə ədədin tapılması",
    obstacleName: "Güzgü Uçurumu",
    obstacleType: "gap",
    question: "30%-i 45 olan ədədi tapın.",
    options: ["120", "135", "150", "180"],
    correctIndex: 2,
    hint: "Faizinə görə ədədi tapmaq üçün verilmiş ədədi faizə bölüb 100-ə vur: (45 / 30) × 100.",
    explanation: "45 : 0,30 = (45 × 100) / 30 = 150."
  },
  {
    id: 15,
    tier: 2,
    topic: "Artımdan əvvəlki qiymət",
    obstacleName: "Mavi Prizma Qapısı",
    obstacleType: "barrier",
    question: "Malın qiyməti 20% artırıldıqdan sonra 120 AZN oldu. İlkin qiymət neçə manat idi?",
    options: ["96 AZN", "100 AZN", "104 AZN", "110 AZN"],
    correctIndex: 1,
    hint: "20% artımdan sonra yeni qiymət ilkin qiymətin 120%-nə (1,2 hissəsinə) bərabər olur.",
    explanation: "120 AZN ilkin qiymətin 120%-idir. İlkin qiymət = 120 : 1,2 = 100 AZN."
  },
  {
    id: 16,
    tier: 2,
    topic: "Endirimdən əvvəlki qiymət",
    obstacleName: "Neon Körpüsü",
    obstacleType: "gap",
    question: "25% endirimlə 60 AZN-ə satılan çantanın əvvəlki qiyməti neçə manat idi?",
    options: ["75 AZN", "80 AZN", "85 AZN", "90 AZN"],
    correctIndex: 1,
    hint: "25% endirim edilibsə, 60 AZN əvvəlki qiymətin 75%-ni (100% - 25%) təşkil edir.",
    explanation: "75%-i 60 AZN olan ədəd: 60 : 0,75 = (60 × 100) / 75 = 80 AZN."
  },
  {
    id: 17,
    tier: 2,
    topic: "Faiz artımını hesablamaq",
    obstacleName: "Enerji Şlüzü",
    obstacleType: "gate",
    question: "Bir məhsulun qiyməti 50 AZN-dən 65 AZN-ə qalxdı. Qiymət neçə faiz artıb?",
    options: ["15%", "25%", "30%", "35%"],
    correctIndex: 2,
    hint: "Əvvəlcə artımı tap (65 - 50), sonra ilkin qiymətə (50-yə) bölüb 100%-ə vur.",
    explanation: "Artım: 65 - 50 = 15 AZN. Faizlə: (15 / 50) × 100% = 30%."
  },
  {
    id: 18,
    tier: 2,
    topic: "Bank əmanəti (Faiz gəliri)",
    obstacleName: "Xəzinə Seyfi",
    obstacleType: "barrier",
    question: "Banka illik 12% gəlirlə 500 AZN qoyuldu. 1 il sonra hesabda cəmi neçə manat olar?",
    options: ["512 AZN", "540 AZN", "560 AZN", "580 AZN"],
    correctIndex: 2,
    hint: "500 AZN-in 12%-ni hesablayıb əsas məbləğin (500) üzərinə əlavə et.",
    explanation: "1 illik gəlir: 500 × 0,12 = 60 AZN. Cəmi: 500 + 60 = 560 AZN."
  },
  {
    id: 19,
    tier: 2,
    topic: "Komissiya məsələsi",
    obstacleName: "Külək Tuneli",
    obstacleType: "spikes",
    question: "Satıcı etdiyi 2400 AZN satışdan 5% komissiya alır. Satıcının qazancı neçə manatdır?",
    options: ["100 AZN", "120 AZN", "140 AZN", "240 AZN"],
    correctIndex: 1,
    hint: "2400 ədədinin 5%-ni tap: (2400 × 5) / 100.",
    explanation: "2400 × 5 / 100 = 24 × 5 = 120 AZN."
  },
  {
    id: 20,
    tier: 2,
    topic: "Faiz azalması (Mərhələ 20 Sınağı)",
    obstacleName: "Kristal Kanyon Məbədi",
    obstacleType: "boss",
    question: "Kitabın qiyməti 40 AZN-dən 32 AZN-ə endirildi. Qiymət neçə faiz azalıb?",
    options: ["8%", "16%", "20%", "25%"],
    correctIndex: 2,
    hint: "Azalma məbləğini (40 - 32) ilkin qiymətə (40) böl və 100%-ə vur.",
    explanation: "Azalma: 40 - 32 = 8 AZN. (8 / 40) × 100% = (1/5) × 100% = 20%."
  },

  // ==================== TIER 3: ÇƏTİN (21–30) ====================
  {
    id: 21,
    tier: 3,
    topic: "Ardıcıl artım və azalma",
    obstacleName: "Qızıl Astana",
    obstacleType: "barrier",
    question: "Qiyməti 100 AZN olan mal əvvəl 20% bahalaşdı, sonra yeni qiymət 20% ucuzlaşdı. Son qiymət neçə manat oldu?",
    options: ["96 AZN", "98 AZN", "100 AZN", "104 AZN"],
    correctIndex: 0,
    hint: "Diqqət! İkinci 20% ilkin 100-dən yox, artıq bahalaşmış 120 AZN-dən çıxılır!",
    explanation: "20% artımdan sonra: 100 × 1,2 = 120 AZN. Sonra 20% azalma: 120 × 0,8 = 96 AZN."
  },
  {
    id: 22,
    tier: 3,
    topic: "Ardıcıl ikiqat endirim",
    obstacleName: "Foton Qapısı",
    obstacleType: "gate",
    question: "200 AZN-lik saata əvvəl 10%, sonra qalan qiymətə daha 10% endirim edildi. Son qiymət neçədir?",
    options: ["160 AZN", "162 AZN", "164 AZN", "180 AZN"],
    correctIndex: 1,
    hint: "Əvvəl 200-ün 90%-ni tap (180), sonra 180-in 90%-ni hesabla.",
    explanation: "1-ci endirimdən sonra: 200 × 0,9 = 180 AZN. 2-ci endirimdən sonra: 180 × 0,9 = 162 AZN."
  },
  {
    id: 23,
    tier: 3,
    topic: "Qarşılıqlı faiz müqayisəsi",
    obstacleName: "Zaman Portalı",
    obstacleType: "gap",
    question: "A ədədi B ədədindən 25% böyükdür. B ədədi A ədədindən neçə faiz kiçikdir?",
    options: ["15%", "20%", "25%", "30%"],
    correctIndex: 1,
    hint: "B = 100 götürsək, A = 125 olar. Fərqi (25-i) A-ya (125-ə) böl!",
    explanation: "B = 100 olarsa, A = 125 olar. B, A-dan 25 vahid kiçikdir: (25 / 125) × 100% = 20%."
  },
  {
    id: 24,
    tier: 3,
    topic: "Məhlul məsələsi",
    obstacleName: "Kimya Reaktoru",
    obstacleType: "barrier",
    question: "300 qram 20%-li duz məhluluna 100 qram təmiz su əlavə edildi. Yeni məhlulda duzun faizi neçə olar?",
    options: ["12%", "14%", "15%", "16%"],
    correctIndex: 2,
    hint: "Duzun kütləsi dəyişmir (300 × 0,20 = 60 q), amma məhlulun ümumi kütləsi 300 + 100 = 400 q olur.",
    explanation: "Duz: 300 × 0,20 = 60 q. Yeni məhlul: 300 + 100 = 400 q. Qatılıq: (60 / 400) × 100% = 15%."
  },
  {
    id: 25,
    tier: 3,
    topic: "Nisbət və faiz",
    obstacleName: "Tərəzi Körpüsü",
    obstacleType: "spikes",
    question: "Sinifdəki oğlanların sayının qızların sayına nisbəti 3 : 2 kimidir. Qızlar bütün sinfin neçə faizidir?",
    options: ["25%", "33%", "40%", "60%"],
    correctIndex: 2,
    hint: "Bütün sinif 3 + 2 = 5 hissədən ibarətdir. Qızlar 2 hissədir.",
    explanation: "Ümumi hissələr: 3 + 2 = 5. Qızların payı: (2 / 5) × 100% = 40%."
  },
  {
    id: 26,
    tier: 3,
    topic: "Çoxaddımlı mətn məsələsi",
    obstacleName: "Ulduz Kitabxanası",
    obstacleType: "gate",
    question: "Kitabxanada 800 kitab var idi. Əvvəl kitablar 25% artırıldı, sonra bütün kitabların 10%-i oxuculara verildi. Neçə kitab qaldı?",
    options: ["880", "900", "920", "960"],
    correctIndex: 1,
    hint: "800-ü 25% artır (1000), sonra alınan saydan 10% çıx.",
    explanation: "Artımdan sonra: 800 × 1,25 = 1000 kitab. 10%-i verildikdə 90%-i qalar: 1000 × 0,90 = 900."
  },
  {
    id: 27,
    tier: 3,
    topic: "Maya dəyəri və xalis mənfəət",
    obstacleName: "Qızıl Bərzəx",
    obstacleType: "barrier",
    question: "Tacir 150 AZN-ə aldığı malın qiymətini 40% qaldırıb, sonra 10% endirimlə satdı. Tacir neçə manat mənfəət əldə etdi?",
    options: ["36 AZN", "39 AZN", "42 AZN", "45 AZN"],
    correctIndex: 1,
    hint: "Satış qiymətini tap (150 × 1,4 × 0,9), sonra alış qiyməti olan 150-ni çıx.",
    explanation: "Qaldırılmış qiymət: 150 × 1,4 = 210 AZN. Endirimli satış: 210 × 0,9 = 189 AZN. Mənfəət: 189 - 150 = 39 AZN."
  },
  {
    id: 28,
    tier: 3,
    topic: "Həndəsə və faiz dəyişməsi",
    obstacleName: "Geometrik Labirint",
    obstacleType: "gap",
    question: "Düzbucaqlının uzunluğunu 20% artırıb, enini 10% azaltsaq, sahəsi necə dəyişər?",
    options: ["8% artar", "10% artar", "8% azalar", "12% artar"],
    correctIndex: 0,
    hint: "Uzunluq 1,2 dəfə, en isə 0,9 dəfə olur. Sahə əmsalı: 1,2 × 0,9.",
    explanation: "Yeni sahə = 1,20 × 0,90 = 1,08 × əvvəlki sahə. 1,08 - 1 = +0,08, yəni sahə 8% artar."
  },
  {
    id: 29,
    tier: 3,
    topic: "Tərs çoxaddımlı məsələ",
    obstacleName: "Kosmik Qala Qapısı",
    obstacleType: "spikes",
    question: "Əli pulunun əvvəl 40%-ni, sonra qalan pulunun 25%-ni xərclədi və 90 AZN qaldı. Əvvəlcə neçə manatı var idi?",
    options: ["180 AZN", "200 AZN", "225 AZN", "240 AZN"],
    correctIndex: 1,
    hint: "40% xərclənəndə 60% (0,6) qalır. Qalanın 25%-i xərclənəndə onun 75%-i (0,75) qalır: 0,6 × 0,75 = 0,45.",
    explanation: "Qalan pay: 0,60 × 0,75 = 0,45 (45%). 45%-i 90 AZN olan məbləğ: 90 : 0,45 = 200 AZN."
  },
  {
    id: 30,
    tier: 3,
    topic: "Böyük Final Sınağı (ƏDV və Ardıcıl Dəyişmə)",
    obstacleName: "Riyaziyyat Tacı Zirvəsi",
    obstacleType: "boss",
    question: "Noutbukun qiyməti əvvəl 25% qaldırıldı, sonra 20% endirildi və üzərinə 18% ƏDV əlavə olunaraq 1180 AZN-ə satıldı. İlkin qiymət neçə manat idi?",
    options: ["900 AZN", "950 AZN", "1000 AZN", "1080 AZN"],
    correctIndex: 2,
    hint: "Əvvəlcə 1,25 × 0,80 hasilini tap, sonra 1,18-ə böl!",
    explanation: "1,25 × 0,80 = 1,00 (qiymət əvvəlki halına qayıdır). 18% ƏDV ilə 1,18 × ilkin qiymət = 1180 AZN. İlkin qiymət = 1180 : 1,18 = 1000 AZN."
  }
];
