/* ENERGY CAR — site data. Edit with /admin (recommended) or by hand.
   Texts with several languages use { "fr", "en", "ar" }. Car prices are per day, in the base currency (EUR).
   Source: energy-rentacar.com, collected 16 Dec 2026 (prices valid until 31/12/2026). */

window.ENERGY = {
  "version": 2,
  "brand": { "name": "Energy Car", "rating": 4.6, "reviews": 188, "pricesValidUntil": "31/12/2026" },

  "currency": {
    "base": "EUR",
    "list": ["EUR", "TND", "USD"],
    "default": "EUR",
    "auto": true,
    "rates": { "EUR": 1, "TND": 3.355, "USD": 1.096 }
  },

  "booking": { "timeFrom": "00:00", "timeTo": "23:30", "timeStep": 30, "defaultTime": "10:00", "graceMinutes": 60 },

  "contact": {
    "whatsapp": "21698459552",
    "phones": [
      { "label": "Agence", "number": "+216 71 236 937", "tel": "+21671236937" },
      { "label": "Agence", "number": "+216 71 755 566", "tel": "+21671755566" },
      { "label": "Mobile / WhatsApp", "number": "+216 98 459 552", "tel": "+21698459552" },
      { "label": "Mobile / WhatsApp", "number": "+216 92 108 235", "tel": "+21692108235" }
    ],
    "emails": ["contact@energy-rentacar.com", "ali.essaidi@energy-rentacar.com", "rym.rouissi@energy-rentacar.com"],
    "address": "Bloc 65, Rue Abderrahmen Ibn Aouf, El Menzah 6, Tunis 2091",
    "mapsUrl": "https://www.google.com/maps/place/Energy-rentacar+%7C+Location+voiture+en+Tunisie/data=!4m7!3m6!1s0x12fd335fab9e2869:0x7386d221f95e1c85!8m2!3d36.842053!4d10.1677",
    "mapsEmbed": "https://www.google.com/maps?q=36.842053,10.1677&z=15&output=embed",
    "facebook": "http://www.facebook.com/pages/Energy-Rentacar/535136413175728",
    "hours": [
      { "days": { "fr": "Lundi – Vendredi", "en": "Monday – Friday", "ar": "من الإثنين إلى الجمعة" }, "time": "08:00 – 17:00" },
      { "days": { "fr": "Samedi", "en": "Saturday", "ar": "السبت" }, "time": "08:00 – 15:30" },
      { "days": { "fr": "Dimanche", "en": "Sunday", "ar": "الأحد" }, "time": "08:00 – 13:00" }
    ]
  },

  "points": [
    { "id": "mz6", "code": "MZ6", "type": "agency", "name": { "fr": "Agence Tunis – El Menzah 6", "en": "Tunis agency – El Menzah 6", "ar": "وكالة تونس – المنزه 6" } },
    { "id": "tun", "code": "TUN", "type": "delivery", "name": { "fr": "Aéroport Tunis-Carthage", "en": "Tunis-Carthage Airport", "ar": "مطار تونس قرطاج" } },
    { "id": "nbe", "code": "NBE", "type": "delivery", "name": { "fr": "Aéroport Enfidha-Hammamet", "en": "Enfidha-Hammamet Airport", "ar": "مطار النفيضة الحمامات" } },
    { "id": "mir", "code": "MIR", "type": "delivery", "name": { "fr": "Aéroport Monastir", "en": "Monastir Airport", "ar": "مطار المنستير" } },
    { "id": "ham", "code": "HAM", "type": "delivery", "name": { "fr": "Hammamet", "en": "Hammamet", "ar": "الحمامات" } },
    { "id": "lgt", "code": "LGT", "type": "delivery", "name": { "fr": "Port La Goulette – Tunis", "en": "La Goulette port – Tunis", "ar": "ميناء حلق الوادي – تونس" } }
  ],

  "tiers": [
    { "label": "1–3", "min": 1, "max": 3 },
    { "label": "4–7", "min": 4, "max": 7 },
    { "label": "8–14", "min": 8, "max": 14 },
    { "label": "15–30", "min": 15, "max": 30 },
    { "label": "31+", "min": 31, "max": null }
  ],

  "categories": [{ "id": "all" }, { "id": "eco" }, { "id": "sedan" }, { "id": "suv" }, { "id": "van" }],

  "options": [
    { "id": "gps", "icon": "gps", "price": 15, "currency": "TND", "per": "day", "visible": true, "label": { "fr": "GPS", "en": "GPS", "ar": "جهاز GPS" } },
    { "id": "driver", "icon": "driver", "price": 0, "currency": "TND", "per": "day", "visible": true, "label": { "fr": "Conducteur supplémentaire", "en": "Additional driver", "ar": "سائق إضافي" } },
    { "id": "baby", "icon": "baby", "price": 2, "currency": "TND", "per": "day", "visible": true, "label": { "fr": "Siège bébé", "en": "Baby seat", "ar": "مقعد أطفال" } }
  ],

  "cars": [
    { "id": "picanto", "name": "Kia Picanto", "cat": "eco", "body": "mini", "gear": "auto", "seats": 4, "bags": 1, "prices": [26.64, 25.16, 23.68, 22.20, 20.72], "img": "assets/img/fleet/picanto.webp", "visible": true },
    { "id": "i10", "name": "Hyundai Grand i10", "cat": "eco", "body": "mini", "gear": "auto", "seats": 5, "bags": 1, "prices": [26.64, 25.16, 23.68, 22.20, 20.72], "img": "assets/img/fleet/i10.webp", "visible": true },
    { "id": "dzire", "name": "Suzuki Dzire", "cat": "eco", "body": "sedan", "gear": "manual", "seats": 5, "bags": 2, "prices": [25.16, 23.68, 22.20, 21.46, 20.72], "img": "assets/img/fleet/dzire.webp", "visible": true },
    { "id": "i20", "name": "Hyundai i20", "cat": "eco", "body": "mini", "gear": "manual", "seats": 5, "bags": 2, "prices": [26.64, 25.16, 23.68, 22.20, 20.72], "img": "assets/img/fleet/i20.webp", "visible": true },
    { "id": "ibiza-m", "name": "Seat Ibiza", "cat": "eco", "body": "mini", "gear": "manual", "seats": 5, "bags": 2, "prices": [26.64, 25.16, 23.68, 22.20, 20.72], "img": "assets/img/fleet/ibiza-m.webp", "visible": true },
    { "id": "clio5", "name": "Renault Clio 5", "cat": "eco", "body": "mini", "gear": "manual", "seats": 5, "bags": 2, "prices": [26.64, 25.16, 23.68, 22.20, 20.72], "img": "assets/img/fleet/clio5.webp", "visible": true },
    { "id": "polo8", "name": "Volkswagen Polo 8", "cat": "eco", "body": "mini", "gear": "tbc", "seats": 5, "bags": 2, "prices": [26.64, 25.16, 23.68, 22.20, 20.72], "img": "assets/img/fleet/polo8.webp", "visible": true },
    { "id": "logan", "name": "Dacia Logan", "cat": "eco", "body": "sedan", "gear": "manual", "seats": 5, "bags": 3, "prices": [26.64, 25.16, 23.68, 22.20, 20.72], "img": "assets/img/fleet/logan.webp", "visible": true },
    { "id": "ibiza-a", "name": "Seat Ibiza", "cat": "eco", "body": "mini", "gear": "auto", "seats": 5, "bags": 2, "prices": [38.48, 35.52, 32.56, 29.60, 28.12], "img": "assets/img/fleet/ibiza-a.webp", "visible": true },
    { "id": "virtus-m", "name": "Volkswagen Virtus", "cat": "sedan", "body": "sedan", "gear": "manual", "seats": 5, "bags": 3, "prices": [31.08, 29.60, 28.12, 26.64, 25.16], "img": "assets/img/fleet/virtus-m.webp", "visible": true },
    { "id": "city", "name": "Honda City", "cat": "sedan", "body": "sedan", "gear": "auto", "seats": 5, "bags": 3, "prices": [42.92, 41.44, 39.96, 38.48, 37.00], "img": "assets/img/fleet/city.webp", "visible": true },
    { "id": "corolla", "name": "Toyota Corolla", "cat": "sedan", "body": "sedan", "gear": "auto", "seats": 5, "bags": 3, "prices": [45.88, 42.92, 41.44, 39.96, 37.00], "img": "assets/img/fleet/corolla.webp", "visible": true },
    { "id": "octavia", "name": "Skoda Octavia", "cat": "sedan", "body": "sedan", "gear": "auto", "seats": 5, "bags": 4, "prices": [47.36, 44.40, 42.92, 41.44, 39.96], "img": "assets/img/fleet/octavia.webp", "visible": true },
    { "id": "virtus-a", "name": "Volkswagen Virtus", "cat": "sedan", "body": "sedan", "gear": "auto", "seats": 5, "bags": 3, "prices": [48.84, 45.88, 44.40, 42.92, 38.48], "img": "assets/img/fleet/virtus-a.webp", "visible": true },
    { "id": "golf8", "name": "Volkswagen Golf 8", "cat": "sedan", "body": "mini", "gear": "auto", "seats": 5, "bags": 2, "prices": [63.64, 60.68, 57.72, 54.76, 51.80], "img": "assets/img/fleet/golf8.webp", "visible": true, "tag": "premium" },
    { "id": "tcross", "name": "Volkswagen T-Cross", "cat": "suv", "body": "suv", "gear": "auto", "seats": 5, "bags": 3, "prices": [51.80, 48.84, 47.36, 44.40, 41.44], "img": "assets/img/fleet/tcross.webp", "visible": true },
    { "id": "chr", "name": "Toyota C-HR", "cat": "suv", "body": "suv", "gear": "auto", "seats": 5, "bags": 3, "prices": [51.80, 48.84, 47.36, 44.40, 41.44], "img": "assets/img/fleet/chr.webp", "visible": true },
    { "id": "zs", "name": "MG ZS", "cat": "suv", "body": "suv", "gear": "auto", "seats": 5, "bags": 3, "prices": [51.80, 48.84, 47.36, 44.40, 41.44], "img": "assets/img/fleet/zs.webp", "visible": true },
    { "id": "hs", "name": "MG HS", "cat": "suv", "body": "suv", "gear": "auto", "seats": 5, "bags": 4, "prices": [90.28, 75.48, 69.56, 60.68, 53.28], "img": "assets/img/fleet/hs.webp", "visible": true },
    { "id": "jolion", "name": "Haval Jolion", "cat": "suv", "body": "suv", "gear": "auto", "seats": 5, "bags": 4, "prices": [74.00, 72.52, 69.56, 66.60, 51.80], "img": "assets/img/fleet/jolion.webp", "visible": true },
    { "id": "sportage", "name": "Kia Sportage", "cat": "suv", "body": "suv", "gear": "auto", "seats": 5, "bags": 4, "prices": [74.00, 69.56, 66.60, 59.20, 51.80], "img": "assets/img/fleet/sportage.webp", "visible": true },
    { "id": "dashing", "name": "Jetour Dashing", "cat": "suv", "body": "suv", "gear": "auto", "seats": 5, "bags": 4, "prices": [74.00, 69.56, 66.60, 59.20, 51.80], "img": "assets/img/fleet/dashing.webp", "visible": true },
    { "id": "h6", "name": "Haval H6", "cat": "suv", "body": "suv", "gear": "auto", "seats": 5, "bags": 4, "prices": [88.80, 74.00, 68.08, 59.20, 51.80], "img": "assets/img/fleet/h6.webp", "visible": true },
    { "id": "tucson", "name": "Hyundai Tucson", "cat": "suv", "body": "suv", "gear": "auto", "seats": 5, "bags": 4, "prices": [88.80, 79.92, 74.00, 69.56, 56.24], "img": "assets/img/fleet/tucson.webp", "visible": true, "tag": "popular" },
    { "id": "tiguan", "name": "Volkswagen Tiguan", "cat": "suv", "body": "suv", "gear": "auto", "seats": 5, "bags": 4, "prices": [88.80, 79.92, 74.00, 69.56, 56.24], "img": "assets/img/fleet/tiguan.webp", "visible": true },
    { "id": "x70", "name": "Jetour X70", "cat": "suv", "body": "suv", "gear": "auto", "seats": 7, "bags": 4, "prices": [88.80, 79.92, 74.00, 69.56, 56.24], "img": "assets/img/fleet/x70.webp", "visible": true },
    { "id": "transporter", "name": "VW Transporter", "cat": "van", "body": "van", "gear": "tbc", "seats": 9, "bags": 6, "prices": [111.00, 103.60, 96.20, 93.24, 87.32], "img": "assets/img/fleet/transporter.webp", "visible": true },
    { "id": "staria", "name": "Hyundai Staria", "cat": "van", "body": "van", "gear": "tbc", "seats": 9, "bags": 6, "prices": [111.00, 103.60, 96.20, 93.24, 87.32], "img": "assets/img/fleet/staria.webp", "visible": true }
  ],

  "switcher": [
    { "car": "picanto", "photo": "assets/img/cars/picanto.jpg", "tab": { "fr": "Citadine", "en": "City car", "ar": "سيارة مدينة" },
      "tagline": { "fr": "Petite, automatique, facile à garer. Idéale pour Tunis et les médinas.", "en": "Small, automatic and easy to park. Ideal for Tunis and the medinas.", "ar": "صغيرة وأوتوماتيكية وسهلة الركن. مثالية لتونس والمدن العتيقة." } },
    { "car": "corolla", "photo": "assets/img/cars/corolla.jpg", "tab": { "fr": "Berline", "en": "Sedan", "ar": "سيدان" },
      "tagline": { "fr": "Confort et grand coffre pour les longues routes, du Nord au Sud.", "en": "Comfort and a big boot for long drives, from north to south.", "ar": "راحة وصندوق واسع للطرقات الطويلة، من الشمال إلى الجنوب." } },
    { "car": "tucson", "photo": "assets/img/cars/tucson.jpg", "tab": { "fr": "SUV", "en": "SUV", "ar": "رباعية الدفع" },
      "tagline": { "fr": "Position haute, espace et caractère. Notre modèle le plus demandé.", "en": "High driving position, space and character. Our most requested model.", "ar": "قيادة مرتفعة ومساحة وشخصية قوية. الطراز الأكثر طلبًا لدينا." } },
    { "car": "staria", "photo": "assets/img/cars/staria.jpg", "tab": { "fr": "9 places", "en": "9 seats", "ar": "9 مقاعد" },
      "tagline": { "fr": "Toute la famille, les bagages, et la clim. Parfait depuis l'aéroport.", "en": "The whole family, the luggage and the A/C. Perfect from the airport.", "ar": "كل العائلة والأمتعة والمكيّف. مثالية من المطار." } }
  ],

  "collage": [
    { "src": "assets/img/places/sidi-bou-said.jpg", "label": { "fr": "Sidi Bou Saïd", "en": "Sidi Bou Said", "ar": "سيدي بوسعيد" } },
    { "src": "assets/img/cars/picanto.jpg", "label": { "fr": "Kia Picanto", "en": "Kia Picanto", "ar": "كيا بيكانتو" } },
    { "src": "assets/img/places/el-jem.jpg", "label": { "fr": "El Jem", "en": "El Jem", "ar": "الجم" } },
    { "src": "assets/img/places/aeroport-tunis.jpg", "label": { "fr": "Aéroport Tunis-Carthage", "en": "Tunis-Carthage Airport", "ar": "مطار تونس قرطاج" } },
    { "src": "assets/img/places/djerba-souk.jpg", "label": { "fr": "Djerba", "en": "Djerba", "ar": "جربة" } },
    { "src": "assets/img/cars/tucson.jpg", "label": { "fr": "Hyundai Tucson", "en": "Hyundai Tucson", "ar": "هيونداي توسان" } },
    { "src": "assets/img/places/el-kantaoui.jpg", "label": { "fr": "Port El Kantaoui", "en": "Port El Kantaoui", "ar": "مرسى القنطاوي" } },
    { "src": "assets/img/places/tozeur.jpg", "label": { "fr": "Tozeur", "en": "Tozeur", "ar": "توزر" } },
    { "src": "assets/img/places/avion-tunis.jpg", "label": { "fr": "Livraison à l'arrivée", "en": "Delivered on arrival", "ar": "التسليم عند الوصول" } }
  ],

  "faq": [
    { "q": { "fr": "Quels documents faut-il ?", "en": "Which documents do I need?", "ar": "ما هي الوثائق المطلوبة؟" },
      "a": { "fr": "Permis de conduire valide et pièce d'identité (CIN ou passeport). Âge minimum et ancienneté du permis : à confirmer avec l'agence.", "en": "A valid driving licence and an ID (national ID card or passport). Minimum age and licence seniority: to be confirmed with the agency.", "ar": "رخصة سياقة سارية وبطاقة هوية (بطاقة تعريف وطنية أو جواز سفر). السن الأدنى وأقدمية الرخصة: يُرجى التأكد مع الوكالة." } },
    { "q": { "fr": "Comment se passe le paiement ?", "en": "How does payment work?", "ar": "كيف يتم الدفع؟" },
      "a": { "fr": "Le paiement se fait à l'agence ou à la livraison du véhicule. Aucun paiement en ligne n'est demandé pour réserver.", "en": "You pay at the agency or when the car is delivered. No online payment is needed to book.", "ar": "يتم الدفع في الوكالة أو عند تسليم السيارة. لا حاجة لأي دفع عبر الإنترنت للحجز." } },
    { "q": { "fr": "Livrez-vous à l'aéroport ?", "en": "Do you deliver to the airport?", "ar": "هل توصلون السيارة إلى المطار؟" },
      "a": { "fr": "Oui : Tunis-Carthage, Enfidha-Hammamet, Monastir, Hammamet et le port de La Goulette. Le retour dans un autre point est possible.", "en": "Yes: Tunis-Carthage, Enfidha-Hammamet, Monastir, Hammamet and La Goulette port. You can return the car at another point.", "ar": "نعم: مطار تونس قرطاج، النفيضة الحمامات، المنستير، الحمامات وميناء حلق الوادي. يمكن إرجاع السيارة في نقطة أخرى." } },
    { "q": { "fr": "Quelles options proposez-vous ?", "en": "Which extras do you offer?", "ar": "ما هي الخيارات الإضافية؟" },
      "a": { "fr": "GPS, conducteur supplémentaire et siège bébé. Cochez-les dans votre demande de réservation : leur prix s'ajoute au total.", "en": "GPS, an additional driver and a baby seat. Tick them in your booking request: their price is added to the total.", "ar": "جهاز GPS وسائق إضافي ومقعد أطفال. اخترها في طلب الحجز وسيُضاف سعرها إلى المجموع." } },
    { "q": { "fr": "Y a-t-il une caution ?", "en": "Is there a deposit?", "ar": "هل هناك ضمان مالي؟" },
      "a": { "fr": "Une caution est demandée à la remise des clés. Montant selon la catégorie : à confirmer avec l'agence.", "en": "A deposit is required when you collect the keys. The amount depends on the category: to be confirmed with the agency.", "ar": "يُطلب ضمان عند استلام المفاتيح. يختلف المبلغ حسب الفئة: يُرجى التأكد مع الوكالة." } },
    { "q": { "fr": "Les prix baissent-ils pour une longue durée ?", "en": "Are long rentals cheaper?", "ar": "هل تنخفض الأسعار للإيجار الطويل؟" },
      "a": { "fr": "Oui, le tarif par jour diminue automatiquement à partir de 4, 8, 15 et 31 jours de location.", "en": "Yes, the daily rate drops automatically from 4, 8, 15 and 31 days.", "ar": "نعم، ينخفض السعر اليومي تلقائيًا ابتداءً من 4 و8 و15 و31 يومًا." } }
  ]
};

/* Preview mode: the admin saves a draft in this browser; ?preview=1 shows the site with that draft.
   The draft is used only if it was made from THIS data.js (fingerprint), so an old draft never shows stale data. */
try {
  if (/[?&]preview=1/.test(location.search)) sessionStorage.setItem("energyPreview", "1");
  if (/[?&]preview=0/.test(location.search)) sessionStorage.removeItem("energyPreview");
  if (!window.__ADMIN__ && sessionStorage.getItem("energyPreview") === "1") {
    const fp = (o) => { const s = JSON.stringify(o); let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(16) + "-" + s.length; };
    const draft = JSON.parse(localStorage.getItem("energyDraft") || "null");
    if (draft && draft.version === window.ENERGY.version && localStorage.getItem("energyDraftBase") === fp(window.ENERGY)) window.ENERGY = draft;
  }
} catch (e) { /* storage unavailable: ignore */ }
