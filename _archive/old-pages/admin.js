/* ENERGY CAR — admin: edit a draft in the browser, preview it, download data.js.
   Access to /admin is protected server-side (functions/_middleware.js). */
(function () {
  "use strict";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const KEY = "energyDraft";
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const PUBLISHED = clone(window.ENERGY);
  let D = (() => { try { const d = JSON.parse(localStorage.getItem(KEY)); return d && d.version === PUBLISHED.version ? d : clone(PUBLISHED); } catch { return clone(PUBLISHED); } })();
  const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  const LANGS = [["fr", "FR"], ["en", "EN"], ["ar", "AR"]];
  const uid = (p) => p + "-" + Date.now().toString(36).slice(-5);

  /* ---------- save / status ---------- */
  let tm;
  function save(msg) {
    localStorage.setItem(KEY, JSON.stringify(D));
    $("#status").textContent = JSON.stringify(D) !== JSON.stringify(PUBLISHED) ? "Brouillon enregistré · pas encore en ligne" : "Identique à la version en ligne";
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
    if (el.dataset.type === "int") v = parseInt(v, 10) || 0;
    if (el.dataset.type === "bool") v = el.value === "true";
    setPath(el.dataset.path, v);
    if (el.type === "checkbox") el.closest("tr")?.classList.toggle("is-hidden", !v);
    if (el.dataset.path.endsWith(".img")) { const img = el.closest("tr")?.querySelector(".thumb"); if (img) img.src = v || ""; }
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
  const sel = (path, opts, v) => `<select class="in" data-path="${path}">${opts.map(([k, l]) => `<option value="${k}" ${k === v ? "selected" : ""}>${l}</option>`).join("")}</select>`;
  function renderCars() {
    $("#carsTbl").innerHTML = `<thead><tr><th>Visible</th><th>Photo</th><th>Nom</th><th>Catégorie</th><th>Boîte</th><th>Places</th><th>Bagages</th><th>Étiquette</th><th>Image</th><th></th></tr></thead><tbody>` +
      D.cars.map((c, i) => `<tr class="${c.visible === false ? "is-hidden" : ""}">
        <td data-l="Visible"><label class="switch"><input type="checkbox" data-path="cars.${i}.visible" ${c.visible !== false ? "checked" : ""}><span></span></label></td>
        <td class="c-photo"><img class="thumb" src="${esc(c.img)}" alt="" onerror="this.style.visibility='hidden'" onload="this.style.visibility='visible'"></td>
        <td class="c-name" data-l="Nom"><input class="in" style="min-width:160px" data-path="cars.${i}.name" value="${esc(c.name)}"></td>
        <td data-l="Catégorie">${sel(`cars.${i}.cat`, CATS, c.cat)}</td>
        <td data-l="Boîte">${sel(`cars.${i}.gear`, [["auto", "Automatique"], ["manual", "Manuelle"], ["tbc", "À confirmer"]], c.gear)}</td>
        <td data-l="Places"><input class="in in--xs" type="number" min="1" data-type="int" data-path="cars.${i}.seats" value="${c.seats}"></td>
        <td data-l="Bagages"><input class="in in--xs" type="number" min="0" data-type="int" data-path="cars.${i}.bags" value="${c.bags}"></td>
        <td data-l="Étiquette">${sel(`cars.${i}.tag`, [["", "—"], ["popular", "Populaire"], ["premium", "Premium"]], c.tag || "")}</td>
        <td class="c-img" data-l="Image"><div style="display:flex;gap:4px;align-items:center"><input class="in" style="min-width:200px" data-path="cars.${i}.img" value="${esc(c.img)}" placeholder="/assets/img/fleet/…"><label class="icon-btn" title="Choisir une image" style="cursor:pointer"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/></svg><input type="file" accept="image/*" data-pick="${i}" hidden></label></div></td>
        <td class="c-act"><div class="row-actions"><button class="icon-btn" data-up="${i}" title="Monter">↑</button><button class="icon-btn" data-dup="${i}" title="Dupliquer">⧉</button><button class="icon-btn icon-btn--danger" data-del="${i}" title="Supprimer">✕</button></div></td>
      </tr>`).join("") + "</tbody>";
  }
  $("#carsTbl").addEventListener("change", (e) => {
    const f = e.target.closest("[data-pick]"); if (!f || !f.files[0]) return;
    D.cars[+f.dataset.pick].img = "/assets/img/fleet/" + f.files[0].name;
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
    $("#bulkCat").innerHTML = `<option value="all">toutes les voitures</option>` + CATS.map(([k, l]) => `<option value="${k}">${l}</option>`).join("");
    $("#validUntil").value = D.brand.pricesValidUntil;
    $("#pricesTbl").innerHTML = `<thead><tr><th>Voiture</th>${D.tiers.map((x) => `<th style="text-align:right">${x.label} j</th>`).join("")}</tr></thead><tbody>` +
      D.cars.map((c, i) => `<tr class="${c.visible === false ? "is-hidden" : ""}"><td><strong>${esc(c.name)}</strong></td>${c.prices.map((p, k) =>
        `<td style="text-align:right" data-l="${D.tiers[k]?.label || ""} j"><input class="in in--num" inputmode="decimal" data-type="num" data-path="cars.${i}.prices.${k}" value="${p.toFixed(2)}"></td>`).join("")}</tr>`).join("") + "</tbody>";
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
      <div class="grid3"><label>Prix<input class="in" type="number" step="0.5" min="0" data-type="num" data-min="0" data-path="options.${i}.price" value="${o.price}"></label>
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
    $("#brandForm").innerHTML = `<label>Note Google<input class="in" type="number" step="0.1" min="1" max="5" data-type="num" data-path="brand.rating" value="${D.brand.rating}"></label>
      <label>Nombre d'avis<input class="in" type="number" min="0" data-type="int" data-path="brand.reviews" value="${D.brand.reviews}"></label>`;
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
      ${c.list.filter((x) => x !== c.base).map((x) => `<label>1 ${c.base} = … ${x} (taux manuel / secours)<input class="in" type="number" step="0.001" data-type="num" data-path="currency.rates.${x}" value="${c.rates[x]}"></label>`).join("")}`;
    $("#curForm select[data-path='currency.auto']").dataset.type = "bool";
    $("#bookForm").innerHTML = `
      <label>Première heure proposée<input class="in" type="time" data-path="booking.timeFrom" value="${b.timeFrom}"></label>
      <label>Dernière heure proposée<input class="in" type="time" data-path="booking.timeTo" value="${b.timeTo}"></label>
      <label>Intervalle (minutes)<input class="in" type="number" min="15" step="15" data-type="int" data-path="booking.timeStep" value="${b.timeStep}"></label>
      <label>Heure par défaut<input class="in" type="time" data-path="booking.defaultTime" value="${b.defaultTime}"></label>
      <label>Tolérance de retour (minutes, avant de compter un jour de plus)<input class="in" type="number" min="0" step="15" data-type="int" data-path="booking.graceMinutes" value="${b.graceMinutes}"></label>`;
  }

  /* ---------- PUBLISH ---------- */
  function buildFile() {
    return `/* ENERGY CAR — site data. Generated by /admin on ${new Date().toLocaleString("fr-FR")}.
   Edit with /admin (recommended) or by hand. */

window.ENERGY = ${JSON.stringify(D, null, 2)};

/* Preview mode: /admin saves a draft in this browser; ?preview=1 shows the site with that draft. */
try {
  if (/[?&]preview=1/.test(location.search)) sessionStorage.setItem("energyPreview", "1");
  if (/[?&]preview=0/.test(location.search)) sessionStorage.removeItem("energyPreview");
  if (!window.__ADMIN__ && sessionStorage.getItem("energyPreview") === "1") {
    const draft = JSON.parse(localStorage.getItem("energyDraft") || "null");
    if (draft && draft.version === window.ENERGY.version) window.ENERGY = draft;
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
      if (!obj.cars || !obj.tiers) throw new Error("format");
      obj.version = PUBLISHED.version; D = obj; save("Fichier importé"); render();
    } catch { toast("Fichier non reconnu (utilisez un data.js généré par l'admin)"); }
  });

  /* ---------- ACCOUNT (password change, handled by the server: functions/_middleware.js) ---------- */
  let acct = null;
  async function renderAccount() {
    if (acct) return;
    const info = $("#pwInfo");
    try {
      const r = await fetch("/admin/account", { cache: "no-store", credentials: "same-origin" });
      if (!r.ok) throw new Error(r.status === 401 ? "Session expirée : rechargez la page pour vous reconnecter." : "Indisponible");
      acct = await r.json();
    } catch (e) { info.textContent = e.message === "Indisponible" ? "Le changement de mot de passe n'est disponible que sur le site en ligne (ou avec npm run dev)." : e.message; return; }
    const when = acct.changedAt ? ` Dernier changement : ${new Date(acct.changedAt).toLocaleString("fr-FR")}.` : "";
    if (!acct.canChange) { info.innerHTML = `Utilisateur : <b>${esc(acct.user)}</b>. Sur cet hébergement, le mot de passe ne peut pas être changé ici : générez-en un nouveau avec <code>node tools/hash-password.mjs</code> et remplacez-le chez l'hébergeur (variable <code>ADMIN_PASS_HASH</code>, ou fichier <code>energy-admin-config.php</code> sur un hébergement PHP). Voir WEBSITE.md.`; return; }
    info.innerHTML = `Utilisateur : <b>${esc(acct.user)}</b>. Au moins ${acct.minLength} caractères. Les autres appareils connectés seront déconnectés.${when}`;
    $("#pwUser").value = acct.user;
    $("#pwForm").hidden = false;
  }
  const pwScore = (p) => (p.length >= 10) + (p.length >= 14) + (/[a-z]/.test(p) && /[A-Z]/.test(p)) + /\d/.test(p) + /[^\w\s]/.test(p);
  $("#pwNew").addEventListener("input", (e) => { const s = pwScore(e.target.value), m = $("#pwMeter"); m.style.width = `${(s / 5) * 100}%`; m.style.background = s < 2 ? "#e5484d" : s < 4 ? "#f5a524" : "var(--green)"; });
  $("#pwShow").addEventListener("change", (e) => $$("#pwForm input[type=password], #pwForm input[data-pw]").forEach((i) => { i.dataset.pw = 1; i.type = e.target.checked ? "text" : "password"; }));
  $("#pwForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = $("#pwMsg"), btn = $("#pwSave"), cur = $("#pwCurrent").value, nw = $("#pwNew").value;
    const say = (t, ok) => { msg.textContent = t; msg.className = "msg " + (ok ? "ok" : "err"); };
    if (nw.length < (acct?.minLength || 10)) return say(`Le nouveau mot de passe doit faire au moins ${acct?.minLength || 10} caractères.`);
    if (nw !== $("#pwConfirm").value) return say("Les deux nouveaux mots de passe ne correspondent pas.");
    if (nw === cur) return say("Le nouveau mot de passe est identique à l'actuel.");
    btn.disabled = true; say("Enregistrement…", true);
    try {
      const r = await fetch("/admin/password", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ current: cur, next: nw }) });
      const out = await r.json().catch(() => ({}));
      if (!r.ok) return say(out.error || "Erreur, réessayez.");
      $("#pwForm").reset(); $("#pwMeter").style.width = 0;
      say("Mot de passe changé. Utilisez-le à votre prochaine connexion.", true); toast("Mot de passe changé");
    } catch { say("Connexion impossible, réessayez."); } finally { btn.disabled = false; }
  });

  /* ---------- render current tab ---------- */
  function render() {
    const tab = $(".ad__tab.is-active").dataset.tab;
    ({ cars: renderCars, prices: renderPrices, options: renderOptions, points: renderPoints, home: renderHome, infos: renderInfos, faq: renderFaq, settings: renderSettings, account: renderAccount })[tab]?.();
  }
  render(); save();
})();
