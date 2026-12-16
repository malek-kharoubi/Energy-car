/* ENERGY CAR — admin: edit a draft in the browser, preview it, download data.js.
   SOURCE file: it is published only inside the encrypted docs/admin/index.html (node tools/lock-admin.mjs).
   Runs after admin/index.html has been unlocked with the username + password (window.__LOCK__). */
(function () {
  "use strict";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const KEY = "energyDraft", BASE_KEY = "energyDraftBase";
  const clone = (o) => JSON.parse(JSON.stringify(o));
  // fingerprint of a data object: a draft is only reused if it was made from the data.js that is online now
  const fp = (o) => { const s = JSON.stringify(o); let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(16) + "-" + s.length; };
  const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} }, del: (k) => { try { localStorage.removeItem(k); } catch {} } };
  // Shape check for anything that did not come from data.js itself (imported file, stored draft): text stays text,
  // numbers are numbers, ids/codes/times have a strict format. Anything else is refused.
  function validData(o) {
    try {
      const A = Array.isArray, isNum = (v) => typeof v === "number" ? Number.isFinite(v) : v !== "" && v != null && Number.isFinite(+v);
      const id = (v) => /^[a-z0-9_-]+$/.test(String(v ?? "")), cc = (v) => /^[A-Z]{3}$/.test(String(v ?? "")), hm = (v) => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(v ?? ""));
      if (!o || !A(o.cars) || !A(o.tiers) || !A(o.points) || !A(o.categories) || typeof o.contact !== "object" || !o.contact) return false;
      if (!o.cars.every((c) => c && typeof c.name === "string" && id(c.id) && A(c.prices) && c.prices.every(isNum) && isNum(c.seats) && isNum(c.bags) && (c.cat == null || id(c.cat)) && (c.gear == null || id(c.gear)) && (!c.tag || id(c.tag)))) return false;
      if (!o.tiers.every((x) => x && isNum(x.min) && (x.max == null || isNum(x.max)))) return false;
      if (!o.points.every((p) => p && id(p.id)) || !o.categories.every((c) => c && id(c.id))) return false;
      if (o.options && !(A(o.options) && o.options.every((x) => x && id(x.id) && isNum(x.price) && (!x.currency || cc(x.currency)) && (!x.icon || id(x.icon))))) return false;
      const cu = o.currency; if (cu && !(cc(cu.base) && A(cu.list) && cu.list.every(cc) && (!cu.default || cc(cu.default)) && Object.entries(cu.rates || {}).every(([k, v]) => cc(k) && isNum(v)))) return false;
      const b = o.booking; if (b && !([b.timeFrom, b.timeTo, b.defaultTime].every((t) => t == null || hm(t)) && (b.timeStep == null || (Number.isInteger(+b.timeStep) && +b.timeStep >= 5 && +b.timeStep <= 240)) && (b.graceMinutes == null || (isNum(b.graceMinutes) && +b.graceMinutes >= 0)))) return false;
      const c = o.contact;
      if (c.whatsapp != null && !/^\d{6,15}$/.test(String(c.whatsapp))) return false;
      if (c.emails && !(A(c.emails) && c.emails.every((m) => /^[^\s<>"'@?&%#,;]+@[^\s<>"'@?&%#,;]+$/.test(String(m))))) return false;
      if (c.mapsUrl && !/^https:\/\//i.test(String(c.mapsUrl))) return false;
      if (c.mapsEmbed && !/^https:\/\/(www|maps)\.google\.com\/maps/i.test(String(c.mapsEmbed))) return false;
      return true;
    } catch { return false; }
  }
  let rescued = false;
  if (!window.ENERGY || !Array.isArray(window.ENERGY.cars)) {
    // data.js missing or broken online: fall back to the last draft so it can be downloaded again
    let d = null; try { d = JSON.parse(store.get(KEY)); } catch {}
    if (validData(d)) { window.ENERGY = d; rescued = true; }
    else {
      document.querySelector(".ad").insertAdjacentHTML("afterbegin", '<div class="warn" style="max-width:none">Le fichier <code>assets/js/data.js</code> est introuvable ou invalide sur le site : le site public ne peut pas s\'afficher. Remettez en ligne une copie valide (celle du dossier <code>docs/assets/js/</code> du projet), puis rouvrez l\'admin.</div>');
      return;
    }
  }
  const PUBLISHED = clone(window.ENERGY);
  const FP = fp(PUBLISHED);
  let stale = false;
  let D = (() => { try { const d = JSON.parse(store.get(KEY)); if (!d) return clone(PUBLISHED); if (validData(d) && d.version === PUBLISHED.version && (rescued || store.get(BASE_KEY) === FP)) return d; stale = true; return clone(PUBLISHED); } catch { return clone(PUBLISHED); } })();
  const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  const LANGS = [["fr", "FR"], ["en", "EN"], ["ar", "AR"]];
  const uid = (p) => p + "-" + Date.now().toString(36).slice(-5);
  // the admin lives in <site>/admin/ : images are stored relative to the site root ("assets/img/…")
  const BASE = new URL("../", location.href).href;
  const asset = (p) => (!p ? "" : /^(https?:|data:|blob:)/i.test(p) ? p : BASE + String(p).replace(/^\.?\/+/, ""));

  /* ---------- save / status ---------- */
  let tm;
  function status() {
    $("#status").textContent = JSON.stringify(D) !== JSON.stringify(PUBLISHED) ? "Brouillon enregistré · pas encore en ligne" : "Identique à la version en ligne";
  }
  function save(msg) {
    if (JSON.stringify(D) === JSON.stringify(PUBLISHED)) { store.del(KEY); store.del(BASE_KEY); }
    else { store.set(KEY, JSON.stringify(D)); store.set(BASE_KEY, FP); }
    status();
    if (msg) toast(msg);
  }
  function toast(m) { const el = $("#toast"); el.textContent = m; el.hidden = false; el.style.opacity = 1; clearTimeout(tm); tm = setTimeout(() => { el.style.opacity = 0; setTimeout(() => (el.hidden = true), 300); }, 2000); }

  /* ---------- tabs ---------- */
  $("#tabs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-tab]"); if (!b) return;
    $$(".ad__tab").forEach((x) => x.classList.toggle("is-active", x === b));
    $$("[data-view]").forEach((v) => (v.hidden = v.dataset.view !== b.dataset.tab));
    render();
  });

  /* ---------- generic binding: inputs with data-path="cars.3.name" ---------- */
  function setPath(path, value) {
    const keys = path.split("."); let o = D;
    keys.slice(0, -1).forEach((k, i) => { if (o[k] == null || typeof o[k] !== "object") o[k] = /^\d+$/.test(keys[i + 1]) ? [] : {}; o = o[k]; });
    o[keys.at(-1)] = value;
  }
  function getPath(path) { return path.split(".").reduce((o, k) => (o == null ? o : o[k]), D); }
  document.addEventListener("input", (e) => {
    const el = e.target; if (!el.dataset.path) return;
    let v = el.type === "checkbox" ? el.checked : el.value;
    if (el.dataset.type === "num") { v = parseFloat(String(v).replace(",", ".")); const ok = el.dataset.min === "0" ? v >= 0 : v > 0; el.classList.toggle("bad", !ok); if (!ok) return; }
    if (el.dataset.type === "int") { v = parseInt(v, 10); const lo = el.min !== "" ? +el.min : -Infinity, hi = el.max !== "" ? +el.max : Infinity; const ok = Number.isInteger(v) && v >= lo && v <= hi; el.classList.toggle("bad", !ok); if (!ok) return; }
    if (el.dataset.type === "bool") v = el.value === "true";
    setPath(el.dataset.path, v);
    if (el.type === "checkbox") el.closest("tr")?.classList.toggle("is-hidden", !v);
    if (el.dataset.path.endsWith(".img")) { const img = el.closest("tr")?.querySelector(".thumb"); if (img) img.src = asset(v); }
    if (/^cars\.\d+\.cat$/.test(el.dataset.path)) setPath(el.dataset.path.replace(/cat$/, "body"), { eco: "mini", sedan: "sedan", suv: "suv", van: "van" }[v] || "sedan");
    if (el.dataset.path.includes(".prices.")) checkOrder(el);
    save();
  });
  // one input per language for a { fr, en, ar } text
  const ml = (path, area) => `<div class="grid3">${LANGS.map(([k, lab]) => { const v = esc(getPath(`${path}.${k}`) ?? (k === "fr" && typeof getPath(path) === "string" ? getPath(path) : "")); const dir = k === "ar" ? ' dir="rtl"' : "";
    return `<label><span class="lang">${lab}</span>${area ? `<textarea class="in"${dir} data-path="${path}.${k}">${v}</textarea>` : `<input class="in"${dir} data-path="${path}.${k}" value="${v}">`}</label>`; }).join("")}</div>`;
  // turn plain strings into { fr } objects before editing them per language
  const toML = (obj, key) => { if (typeof obj[key] === "string") obj[key] = { fr: obj[key], en: "", ar: "" }; };

  /* ---------- CARS ---------- */
  const CATS = [["eco", "Économique"], ["sedan", "Berline"], ["suv", "SUV"], ["van", "Van 9 places"]];
  const sel = (path, opts, v) => `<select class="in" data-path="${esc(path)}">${opts.map(([k, l]) => `<option value="${esc(k)}" ${k === v ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
  function renderCars() {
    $("#carsTbl").innerHTML = `<thead><tr><th>Visible</th><th>Photo</th><th>Nom</th><th>Catégorie</th><th>Boîte</th><th>Places</th><th>Bagages</th><th>Étiquette</th><th>Image</th><th></th></tr></thead><tbody>` +
      D.cars.map((c, i) => `<tr class="${c.visible === false ? "is-hidden" : ""}">
        <td data-l="Visible"><label class="switch"><input type="checkbox" data-path="cars.${i}.visible" ${c.visible !== false ? "checked" : ""}><span></span></label></td>
        <td class="c-photo"><img class="thumb" src="${esc(asset(c.img))}" alt=""></td>
        <td class="c-name" data-l="Nom"><input class="in" style="min-width:160px" data-path="cars.${i}.name" value="${esc(c.name)}"></td>
        <td data-l="Catégorie">${sel(`cars.${i}.cat`, CATS, c.cat)}</td>
        <td data-l="Boîte">${sel(`cars.${i}.gear`, [["auto", "Automatique"], ["manual", "Manuelle"], ["tbc", "À confirmer"]], c.gear)}</td>
        <td data-l="Places"><input class="in in--xs" type="number" min="1" data-type="int" data-path="cars.${i}.seats" value="${esc(c.seats)}"></td>
        <td data-l="Bagages"><input class="in in--xs" type="number" min="0" data-type="int" data-path="cars.${i}.bags" value="${esc(c.bags)}"></td>
        <td data-l="Étiquette">${sel(`cars.${i}.tag`, [["", "—"], ["popular", "Populaire"], ["premium", "Premium"]], c.tag || "")}</td>
        <td class="c-img" data-l="Image"><div style="display:flex;gap:4px;align-items:center"><input class="in" style="min-width:200px" data-path="cars.${i}.img" value="${esc(c.img)}" placeholder="assets/img/fleet/…"><label class="icon-btn" title="Choisir une image" style="cursor:pointer"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/></svg><input type="file" accept="image/*" data-pick="${i}" hidden></label></div></td>
        <td class="c-act"><div class="row-actions"><button class="icon-btn" data-up="${i}" title="Monter">↑</button><button class="icon-btn" data-dup="${i}" title="Dupliquer">⧉</button><button class="icon-btn icon-btn--danger" data-del="${i}" title="Supprimer">✕</button></div></td>
      </tr>`).join("") + "</tbody>";
  }
  $("#carsTbl").addEventListener("error", (e) => { if (e.target.matches && e.target.matches("img.thumb")) e.target.style.visibility = "hidden"; }, true);
  $("#carsTbl").addEventListener("load", (e) => { if (e.target.matches && e.target.matches("img.thumb")) e.target.style.visibility = "visible"; }, true);
  $("#carsTbl").addEventListener("change", (e) => {
    const f = e.target.closest("[data-pick]"); if (!f || !f.files[0]) return;
    D.cars[+f.dataset.pick].img = "assets/img/fleet/" + f.files[0].name;
    save("Pensez à déposer " + f.files[0].name + " dans assets/img/fleet/"); renderCars();
  });
  $("#carsTbl").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.up) { const i = +b.dataset.up; if (i > 0) [D.cars[i - 1], D.cars[i]] = [D.cars[i], D.cars[i - 1]]; }
    if (b.dataset.dup) { const i = +b.dataset.dup; const c = clone(D.cars[i]); c.id = uid(c.id); c.name += " (copie)"; D.cars.splice(i + 1, 0, c); }
    if (b.dataset.del) { const i = +b.dataset.del; if (!confirm(`Supprimer « ${D.cars[i].name} » ?`)) return; D.cars.splice(i, 1); }
    save(); renderCars();
  });
  $("#addCar").addEventListener("click", () => { D.cars.push({ id: uid("car"), name: "Nouvelle voiture", cat: "eco", body: "mini", gear: "manual", seats: 5, bags: 2, prices: [30, 28, 26, 24, 22], img: "", visible: true }); save("Voiture ajoutée"); renderCars(); });

  /* ---------- PRICES ---------- */
  function checkOrder(el) {
    const i = +el.dataset.path.split(".")[1]; const p = D.cars[i].prices; const tr = el.closest("tr");
    const ok = p.every((v, k) => k === 0 || v <= p[k - 1]);
    tr.title = ok ? "" : "Attention : un prix est plus élevé que celui d'une durée plus courte."; tr.style.background = ok ? "" : "#fff8e6";
  }
  function renderPrices() {
    $("#baseCur").textContent = D.currency.base;
    $("#bulkCat").innerHTML = `<option value="all">toutes les voitures</option>` + CATS.map(([k, l]) => `<option value="${esc(k)}">${esc(l)}</option>`).join("");
    $("#validUntil").value = D.brand.pricesValidUntil;
    $("#pricesTbl").innerHTML = `<thead><tr><th>Voiture</th>${D.tiers.map((x) => `<th style="text-align:right">${esc(x.label)} j</th>`).join("")}</tr></thead><tbody>` +
      D.cars.map((c, i) => `<tr class="${c.visible === false ? "is-hidden" : ""}"><td><strong>${esc(c.name)}</strong></td>${c.prices.map((p, k) =>
        `<td style="text-align:right" data-l="${esc(D.tiers[k]?.label || "")} j"><input class="in in--num" inputmode="decimal" data-type="num" data-path="cars.${i}.prices.${k}" value="${p.toFixed(2)}"></td>`).join("")}</tr>`).join("") + "</tbody>";
    $$("#pricesTbl tbody tr").forEach((tr) => checkOrder(tr.querySelector("input")));
  }
  $("#validUntil").addEventListener("input", (e) => { D.brand.pricesValidUntil = e.target.value; save(); });
  $("#bulkApply").addEventListener("click", () => {
    const pct = parseFloat($("#bulkPct").value); const cat = $("#bulkCat").value; if (!pct) return; let n = 0;
    D.cars.forEach((c) => { if (cat === "all" || c.cat === cat) { c.prices = c.prices.map((p) => Math.round(p * (1 + pct / 100) * 100) / 100); n++; } });
    save(`${n} voitures ajustées de ${pct > 0 ? "+" : ""}${pct} %`); renderPrices();
  });

  /* ---------- OPTIONS ---------- */
  const ICONS = [["gps", "GPS"], ["driver", "Volant"], ["baby", "Siège bébé"], ["plus", "Autre"]];
  function renderOptions() {
    D.options = D.options || [];
    $("#optsForm").innerHTML = D.options.map((o, i) => { toML(o, "label"); return `<div class="card">
      <div class="card__head"><span>Option ${i + 1}</span><div class="row-actions"><label class="switch" title="Visible"><input type="checkbox" data-path="options.${i}.visible" ${o.visible !== false ? "checked" : ""}><span></span></label><button class="icon-btn icon-btn--danger" data-odel="${i}">✕</button></div></div>
      ${ml(`options.${i}.label`)}
      <div class="grid3"><label>Prix<input class="in" type="number" step="0.5" min="0" data-type="num" data-min="0" data-path="options.${i}.price" value="${esc(o.price)}"></label>
      <label>Devise${sel(`options.${i}.currency`, D.currency.list.map((c) => [c, c]), o.currency || D.currency.base)}</label>
      <label>Par${sel(`options.${i}.per`, [["day", "jour"], ["rental", "location"]], o.per || "day")}</label></div>
      <label style="display:grid;gap:6px;font-size:13px;font-weight:600;color:var(--ink-2);max-width:220px">Icône${sel(`options.${i}.icon`, ICONS, o.icon || "plus")}</label></div>`; }).join("");
  }
  $("#optsForm").addEventListener("click", (e) => { const b = e.target.closest("[data-odel]"); if (!b) return; if (!confirm("Supprimer cette option ?")) return; D.options.splice(+b.dataset.odel, 1); save(); renderOptions(); });
  $("#addOpt").addEventListener("click", () => { D.options.push({ id: uid("opt"), icon: "plus", price: 0, currency: "TND", per: "day", visible: true, label: { fr: "Nouvelle option", en: "", ar: "" } }); save("Option ajoutée"); renderOptions(); });

  /* ---------- POINTS ---------- */
  function renderPoints() {
    $("#pointsForm").innerHTML = D.points.map((p, i) => { toML(p, "name"); return `<div class="card">
      <div class="card__head"><div style="display:flex;gap:8px;align-items:center"><input class="in in--xs" data-path="points.${i}.code" value="${esc(p.code)}" maxlength="4">${sel(`points.${i}.type`, [["agency", "Agence"], ["delivery", "Livraison"]], p.type === "Agence" ? "agency" : p.type === "Livraison" ? "delivery" : p.type)}</div>
      <div class="row-actions"><button class="icon-btn" data-pup="${i}">↑</button><button class="icon-btn icon-btn--danger" data-pdel="${i}">✕</button></div></div>${ml(`points.${i}.name`)}</div>`; }).join("");
  }
  $("#pointsForm").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.pup) { const i = +b.dataset.pup; if (i > 0) [D.points[i - 1], D.points[i]] = [D.points[i], D.points[i - 1]]; }
    if (b.dataset.pdel) { const i = +b.dataset.pdel; if (D.points.length <= 1 || !confirm("Supprimer ce point ?")) return; D.points.splice(i, 1); }
    save(); renderPoints();
  });
  $("#addPoint").addEventListener("click", () => { D.points.push({ id: uid("p"), code: "NEW", type: "delivery", name: { fr: "Nouveau point", en: "", ar: "" } }); save("Point ajouté"); renderPoints(); });

  /* ---------- HOME (switcher) ---------- */
  function renderHome() {
    const carOpts = D.cars.map((c) => [c.id, c.name + (c.gear === "auto" ? " (auto)" : "")]);
    $("#homeForm").innerHTML = D.switcher.map((s, i) => { toML(s, "tab"); toML(s, "tagline"); return `<div class="card">
      <div class="card__head"><span>Onglet ${i + 1}</span><label style="display:flex;gap:8px;align-items:center;font-size:13px">Voiture ${sel(`switcher.${i}.car`, carOpts, s.car)}</label></div>
      <span class="lang">NOM DE L'ONGLET</span>${ml(`switcher.${i}.tab`)}<span class="lang">PHRASE</span>${ml(`switcher.${i}.tagline`, true)}
      <label style="display:grid;gap:6px;font-size:13px;font-weight:600;color:var(--ink-2)">Grande photo (optionnel)<input class="in" data-path="switcher.${i}.photo" value="${esc(s.photo || "")}" placeholder="vide = photo de la flotte"></label></div>`; }).join("");
  }

  /* ---------- INFOS ---------- */
  function renderInfos() {
    const c = D.contact;
    $("#contactForm").innerHTML = `
      <label>WhatsApp (format 216XXXXXXXX)<input class="in" data-path="contact.whatsapp" value="${esc(c.whatsapp)}"></label>
      <label>Adresse<input class="in" data-path="contact.address" value="${esc(c.address)}"></label>
      ${c.phones.map((p, i) => `<label>Téléphone ${i + 1} (${esc(p.label)})<input class="in" data-phone="${i}" value="${esc(p.number)}"></label>`).join("")}
      ${c.emails.map((m, i) => `<label>E-mail ${i + 1}<input class="in" data-path="contact.emails.${i}" value="${esc(m)}"></label>`).join("")}
      <label>Lien Google Maps<input class="in" data-path="contact.mapsUrl" value="${esc(c.mapsUrl)}"></label>
      <label>Facebook<input class="in" data-path="contact.facebook" value="${esc(c.facebook)}"></label>`;
    $("#hoursForm").innerHTML = c.hours.map((h, i) => { if (Array.isArray(h)) c.hours[i] = h = { days: { fr: h[0], en: "", ar: "" }, time: h[1] }; return `<div class="card">${ml(`contact.hours.${i}.days`)}<label style="display:grid;gap:6px;font-size:13px;font-weight:600;color:var(--ink-2);max-width:240px">Heures<input class="in" data-path="contact.hours.${i}.time" value="${esc(h.time)}"></label></div>`; }).join("");
    $("#brandForm").innerHTML = `<label>Note Google<input class="in" type="number" step="0.1" min="1" max="5" data-type="num" data-path="brand.rating" value="${esc(D.brand.rating)}"></label>
      <label>Nombre d'avis<input class="in" type="number" min="0" data-type="int" data-path="brand.reviews" value="${esc(D.brand.reviews)}"></label>`;
  }
  $("#contactForm").addEventListener("input", (e) => {
    const i = e.target.dataset.phone; if (i === undefined) return;
    const num = e.target.value; D.contact.phones[i].number = num; D.contact.phones[i].tel = "+" + num.replace(/\D/g, "").replace(/^(?!216)/, "216"); save();
  });

  /* ---------- FAQ ---------- */
  function renderFaq() {
    $("#faqForm").innerHTML = D.faq.map((f, i) => { toML(f, "q"); toML(f, "a"); return `<div class="card">
      <div class="card__head"><span>Question ${i + 1}</span><button class="icon-btn icon-btn--danger" data-fdel="${i}">✕</button></div>
      <span class="lang">QUESTION</span>${ml(`faq.${i}.q`)}<span class="lang">RÉPONSE</span>${ml(`faq.${i}.a`, true)}</div>`; }).join("");
  }
  $("#faqForm").addEventListener("click", (e) => { const b = e.target.closest("[data-fdel]"); if (!b) return; if (!confirm("Supprimer cette question ?")) return; D.faq.splice(+b.dataset.fdel, 1); save(); renderFaq(); });
  $("#addFaq").addEventListener("click", () => { D.faq.push({ q: { fr: "Nouvelle question ?", en: "", ar: "" }, a: { fr: "Réponse.", en: "", ar: "" } }); save(); renderFaq(); });

  /* ---------- SETTINGS ---------- */
  function renderSettings() {
    const c = D.currency, b = D.booking;
    $("#curForm").innerHTML = `
      <label>Devise affichée par défaut${sel("currency.default", c.list.map((x) => [x, x]), c.default)}</label>
      <label>Taux automatiques (mis à jour chaque jour)${sel("currency.auto", [["true", "Oui, taux du jour"], ["false", "Non, taux ci-dessous"]], String(c.auto))}</label>
      ${c.list.filter((x) => x !== c.base).map((x) => `<label>1 ${esc(c.base)} = … ${esc(x)} (taux manuel / secours)<input class="in" type="number" step="0.001" data-type="num" data-path="currency.rates.${esc(x)}" value="${esc(c.rates[x])}"></label>`).join("")}`;
    $("#curForm select[data-path='currency.auto']").dataset.type = "bool";
    $("#bookForm").innerHTML = `
      <label>Première heure proposée<input class="in" type="time" data-path="booking.timeFrom" value="${esc(b.timeFrom)}"></label>
      <label>Dernière heure proposée<input class="in" type="time" data-path="booking.timeTo" value="${esc(b.timeTo)}"></label>
      <label>Intervalle (minutes)<input class="in" type="number" min="15" max="240" step="15" data-type="int" data-path="booking.timeStep" value="${esc(b.timeStep)}"></label>
      <label>Heure par défaut<input class="in" type="time" data-path="booking.defaultTime" value="${esc(b.defaultTime)}"></label>
      <label>Tolérance de retour (minutes, avant de compter un jour de plus)<input class="in" type="number" min="0" max="1440" step="15" data-type="int" data-path="booking.graceMinutes" value="${esc(b.graceMinutes)}"></label>`;
  }

  /* ---------- PUBLISH ---------- */
  function buildFile() {
    return `/* ENERGY CAR — site data. Generated by /admin on ${new Date().toLocaleString("fr-FR")}.
   Edit with /admin (recommended) or by hand. */

window.ENERGY = ${JSON.stringify(D, null, 2)};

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
`;
  }
  function download() {
    const bad = $$(".in.bad"); if (bad.length) { toast("Corrigez les cases en rouge avant de télécharger"); bad[0].focus(); return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([buildFile()], { type: "text/javascript" })); a.download = "data.js"; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast("data.js téléchargé : remplacez assets/js/data.js en ligne");
  }
  $("#download").addEventListener("click", download);
  $("#downloadTop").addEventListener("click", download);
  $("#reset").addEventListener("click", () => { if (!confirm("Revenir à la version en ligne ? Vos modifications non publiées seront perdues.")) return; D = clone(PUBLISHED); save("Brouillon réinitialisé"); render(); });
  $("#importFile").addEventListener("change", async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const m = (await f.text()).match(/window\.ENERGY\s*=\s*(\{[\s\S]*?\});\s*\n/);
      const obj = JSON.parse(m[1]);
      if (!validData(obj)) throw new Error("format");
      obj.version = PUBLISHED.version; D = obj; save("Fichier importé"); render();
    } catch { toast("Fichier non reconnu (utilisez un data.js généré par l'admin)"); }
  });

  /* ---------- ACCOUNT: re-lock this page with a new username + password (no server: the page is encrypted) ---------- */
  const LOCK = window.__LOCK__ || null;
  const MIN_PW = 14;
  function renderAccount() {
    $("#pwDefault").hidden = !(LOCK && LOCK.isDefault);
    if (!$("#pwUser").value) $("#pwUser").value = LOCK && !LOCK.isDefault ? LOCK.user : "";
  }
  const pwScore = (p) => (p.length >= 10) + (p.length >= 14) + (/[a-z]/.test(p) && /[A-Z]/.test(p)) + /\d/.test(p) + /[^\w\s]/.test(p);
  $("#pwNew").addEventListener("input", (e) => { const sc = pwScore(e.target.value), m = $("#pwMeter"); m.style.width = `${(sc / 5) * 100}%`; m.style.background = sc < 2 ? "#e5484d" : sc < 4 ? "#f5a524" : "var(--green)"; });
  $("#pwShow").addEventListener("change", (e) => $$("#pwNew, #pwConfirm").forEach((i) => (i.type = e.target.checked ? "text" : "password")));
  $("#pwForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = $("#pwMsg"), btn = $("#pwSave"), user = $("#pwUser").value.trim(), nw = $("#pwNew").value;
    const say = (t, ok) => { msg.textContent = t; msg.className = "msg " + (ok ? "ok" : "err"); };
    if (!LOCK) return say("Ouvrez cette page depuis admin/index.html (page verrouillée) pour changer le mot de passe.");
    if (!user) return say("Indiquez un identifiant.");
    if (nw.length < MIN_PW) return say(`Le mot de passe doit faire au moins ${MIN_PW} caractères.`);
    if (nw !== $("#pwConfirm").value) return say("Les deux mots de passe ne correspondent pas.");
    btn.disabled = true; say("Chiffrement de la page…", true);
    try {
      const html = await LOCK.lock(user, nw);
      const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
      const link = Object.assign(document.createElement("a"), { href: url, download: "index.html" });
      document.body.appendChild(link); link.click(); link.parentNode.removeChild(link); setTimeout(() => URL.revokeObjectURL(url), 2000);
      $("#pwNew").value = $("#pwConfirm").value = ""; $("#pwMeter").style.width = 0;
      say("Nouvelle page admin téléchargée (index.html). Remplacez admin/index.html chez votre hébergeur : le nouveau mot de passe sera alors actif.", true);
      toast("Page admin téléchargée");
    } catch (err) { say("Impossible de créer la page : " + (err && err.message ? err.message : err)); }
    finally { btn.disabled = false; }
  });
  $("#lockBtn").addEventListener("click", () => location.reload());

  /* ---------- render current tab ---------- */
  function render() {
    const tab = $(".ad__tab.is-active").dataset.tab;
    ({ cars: renderCars, prices: renderPrices, options: renderOptions, points: renderPoints, home: renderHome, infos: renderInfos, faq: renderFaq, settings: renderSettings, account: renderAccount })[tab]?.();
  }
  render(); status();
  if (rescued) document.querySelector(".ad").insertAdjacentHTML("afterbegin", '<div class="warn" style="max-width:none">Le fichier <code>assets/js/data.js</code> est introuvable ou invalide sur le site. L\'admin affiche votre dernier brouillon : téléchargez data.js (onglet Publier) et remettez-le en ligne.</div>');
  else if (stale) setTimeout(() => toast("Ancien brouillon ignoré : le site en ligne a changé depuis"), 300);
})();
