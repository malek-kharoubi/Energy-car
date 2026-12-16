/* ENERGY CAR — front-end logic for all pages (no framework, no build step).
   Languages: FR / EN / AR (RTL) · Currencies: EUR / TND / USD · Times · Extras · WhatsApp booking. */
(function () {
  "use strict";
  const D = window.ENERGY, DICT = window.I18N;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const DAY = 86400000;
  const PAGE = document.body.dataset.page;
  // Site root, worked out from this script's own address (…/assets/js/app.js): the site works at a domain root
  // or in any sub-folder (e.g. GitHub Pages project sites), with relative paths only.
  const BASE = (() => {
    const me = document.currentScript || document.querySelector('script[src*="assets/js/app.js"]'); // currentScript is null under some script optimizers
    try { return new URL("../../", me.src).href; } catch { return new URL(PAGE === "home" ? "./" : "../", location.href).href; }
  })();
  const asset = (p) => (!p ? "" : /^(https?:|data:|blob:)/i.test(p) ? p : BASE + String(p).replace(/^\.?\/+/, ""));
  const pageUrl = (p) => BASE + p; // pageUrl("flotte/?car=tucson")
  // ---- data hygiene: data.js (or an admin draft in preview) is treated as untrusted TEXT ----
  const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const slug = (s) => String(s ?? "").toLowerCase().replace(/[^a-z0-9_-]/g, "");
  const num = (v, d = 0) => (v !== null && v !== "" && Number.isFinite(+v) ? +v : d);
  const httpsUrl = (u) => (/^https:\/\//i.test(String(u || "")) ? String(u) : "");
  (function clean() {
    D.cars = (D.cars || []).filter(Boolean);
    D.cars.forEach((c) => { c.id = slug(c.id); c.cat = slug(c.cat); c.gear = slug(c.gear); c.tag = slug(c.tag); c.name = String(c.name ?? ""); c.img = String(c.img ?? "");
      c.seats = Math.max(0, Math.round(num(c.seats))); c.bags = Math.max(0, Math.round(num(c.bags))); c.prices = (c.prices || []).map((p) => Math.max(0, num(p))); });
    (D.points || []).forEach((p) => { p.id = slug(p.id); p.type = p.type === "agency" ? "agency" : "delivery"; p.code = String(p.code ?? ""); });
    (D.categories || []).forEach((c) => { c.id = slug(c.id); });
    (D.options || []).forEach((o) => { o.id = slug(o.id); o.icon = slug(o.icon); o.price = Math.max(0, num(o.price)); o.per = o.per === "rental" ? "rental" : "day"; o.currency = slug(o.currency).toUpperCase(); });
    (D.switcher || []).forEach((s) => { s.car = slug(s.car); s.photo = s.photo ? String(s.photo) : ""; });
    (D.collage || []).forEach((c) => { c.src = String(c.src ?? ""); });
    (D.tiers || []).forEach((x) => { x.min = num(x.min, 1); x.max = x.max == null ? null : num(x.max, null); x.label = String(x.label ?? ""); });
    const c = D.contact || (D.contact = {});
    c.whatsapp = String(c.whatsapp || "").replace(/\D/g, "");
    c.mapsUrl = httpsUrl(c.mapsUrl);
    c.mapsEmbed = /^https:\/\/(www|maps)\.google\.com\/maps/i.test(c.mapsEmbed || "") ? String(c.mapsEmbed) : ""; // same hosts as the CSP frame-src
    c.phones = (c.phones || []).map((p) => ({ number: String(p.number ?? ""), tel: String(p.tel || "").replace(/[^\d+]/g, "") }));
    c.emails = (c.emails || []).map(String).filter((m) => /^[^\s<>"'@?&%#,;]+@[^\s<>"'@?&%#,;]+$/.test(m)); // no ?bcc=… tricks
    c.hours = (c.hours || []).map((x) => ({ days: x.days, time: String(x.time ?? "") }));
    c.address = String(c.address ?? "");
    // currencies: 3-letter codes only, positive rates (a currency without a rate is dropped)
    const cu = D.currency || (D.currency = {}); const code = (x) => /^[A-Z]{3}$/.test(String(x ?? ""));
    cu.base = code(cu.base) ? cu.base : "EUR";
    const rt = {}; (Array.isArray(cu.list) ? cu.list : []).filter(code).forEach((k) => { const v = k === cu.base ? 1 : num((cu.rates || {})[k]); if (v > 0) rt[k] = v; });
    rt[cu.base] = 1; cu.rates = rt; cu.list = Object.keys(rt); cu.default = cu.list.includes(cu.default) ? cu.default : cu.base; cu.auto = cu.auto === true;
    // booking hours: valid HH:MM, step 5–240 min (a bad step could freeze the forms), grace 0–24 h
    const bk = D.booking || (D.booking = {}); const hm = (s, d) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(String(s ?? "")) ? String(s) : d);
    bk.timeFrom = hm(bk.timeFrom, "00:00"); bk.timeTo = hm(bk.timeTo, "23:30"); bk.defaultTime = hm(bk.defaultTime, "10:00");
    bk.timeStep = Math.min(240, Math.max(5, Math.round(num(bk.timeStep, 30)))); bk.graceMinutes = Math.min(1440, Math.max(0, Math.round(num(bk.graceMinutes, 60))));
    D.brand = D.brand || {}; D.brand.rating = num(D.brand.rating); D.brand.reviews = Math.round(num(D.brand.reviews)); D.brand.pricesValidUntil = String(D.brand.pricesValidUntil ?? "");
  })();
  const CARS = D.cars.filter((c) => c.visible !== false);
  const OPTIONS = (D.options || []).filter((o) => o.visible !== false);
  const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };

  /* ---------------- language ---------------- */
  const LANGS = ["fr", "en", "ar"];
  const navLang = (navigator.language || "fr").slice(0, 2);
  let LANG = LANGS.includes(store.get("ec_lang")) ? store.get("ec_lang") : LANGS.includes(navLang) ? navLang : "fr";
  const LOCALE = () => ({ fr: "fr-FR", en: "en-GB", ar: "ar-TN" })[LANG];
  function t(key, vars = {}) {
    const v = (DICT[LANG] && DICT[LANG][key]) ?? DICT.fr[key] ?? key;
    if (typeof v === "function") return v(vars.n);
    return String(v).replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ""));
  }
  const L = (v) => (v && typeof v === "object" ? (v[LANG] || v.fr || "") : (v ?? ""));
  function applyI18n() {
    document.documentElement.lang = LANG;
    document.documentElement.dir = LANG === "ar" ? "rtl" : "ltr";
    $$("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n)));
    $$("[data-i18n-html]").forEach((el) => (el.innerHTML = t(el.dataset.i18nHtml)));
    $$("[data-i18n-attr]").forEach((el) => el.dataset.i18nAttr.split(";").forEach((p) => { const [a, k] = p.split(":"); el.setAttribute(a, t(k)); }));
    const tk = { home: "title.home", flotte: "title.fleet", tarifs: "title.prices", contact: "title.contact" }[PAGE];
    if (tk) document.title = t(tk);
  }

  /* ---------------- currency ---------------- */
  const CUR_CFG = D.currency || { base: "EUR", list: ["EUR"], default: "EUR", rates: { EUR: 1 } };
  const RATES = { ...CUR_CFG.rates };
  let CUR = CUR_CFG.list.includes(store.get("ec_cur")) ? store.get("ec_cur") : CUR_CFG.default;
  const conv = (amount, from = CUR_CFG.base, to = CUR) => (amount / (RATES[from] || 1)) * (RATES[to] || 1);
  function money(amount, from = CUR_CFG.base) {
    const v = conv(amount, from, CUR);
    if (CUR === "TND") return `${new Intl.NumberFormat(LOCALE(), { maximumFractionDigits: v < 10 ? 1 : 0 }).format(v)} ${LANG === "ar" ? "د.ت" : "DT"}`;
    return new Intl.NumberFormat(LOCALE(), { style: "currency", currency: CUR, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v);
  }
  async function liveRates() {
    if (!CUR_CFG.auto) return false;
    try {
      const cached = JSON.parse(store.get("ec_rates") || "null");
      if (cached && cached.base === CUR_CFG.base && Date.now() - cached.t < 12 * 3600e3) { Object.assign(RATES, cached.rates); return true; }
      const r = await fetch(`https://open.er-api.com/v6/latest/${CUR_CFG.base}`);
      const j = await r.json();
      if (j.result !== "success") return false;
      const rates = { [CUR_CFG.base]: 1 };
      CUR_CFG.list.forEach((c) => { const v = +j.rates[c], ref = +CUR_CFG.rates[c]; if (Number.isFinite(v) && v > 0 && (!ref || Math.abs(v / ref - 1) < 0.25)) rates[c] = v; });
      Object.assign(RATES, rates);
      store.set("ec_rates", JSON.stringify({ t: Date.now(), base: CUR_CFG.base, rates }));
      return true;
    } catch { return false; }
  }

  /* ---------------- booking state ---------------- */
  const B = D.booking || { timeFrom: "00:00", timeTo: "23:30", timeStep: 30, defaultTime: "10:00", graceMinutes: 60 };
  const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const qs = new URLSearchParams(location.search);
  const okDate = (s) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(s || "")) return false; const d = new Date(s + "T00:00:00"); return !isNaN(d) && iso(d) === s && d >= today && d - today <= 730 * DAY; };
  const okTime = (s) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s || "");
  const state = {
    pick: D.points.some((p) => p.id === qs.get("pick")) ? qs.get("pick") : (D.points[1] || D.points[0]).id,
    drop: null,
    start: okDate(qs.get("start")) ? qs.get("start") : iso(new Date(today.getTime() + DAY)),
    end: okDate(qs.get("end")) ? qs.get("end") : iso(new Date(today.getTime() + 5 * DAY)),
    st: okTime(qs.get("st")) ? qs.get("st") : B.defaultTime,
    et: okTime(qs.get("et")) ? qs.get("et") : B.defaultTime,
    cat: D.categories.some((c) => c.id === qs.get("cat")) ? qs.get("cat") : "all",
    touched: qs.has("start"),
    opts: new Set(),
  };
  state.drop = D.points.some((p) => p.id === qs.get("drop")) ? qs.get("drop") : state.pick;
  const dt = (d, tm) => new Date(`${d}T${tm}:00`);
  function fixOrder() {
    if (dt(state.end, state.et) <= dt(state.start, state.st)) state.end = iso(new Date(dt(state.start, "00:00").getTime() + DAY));
    if (dt(state.end, state.et) - dt(state.start, state.st) > 365 * DAY) state.end = iso(new Date(dt(state.start, "00:00").getTime() + 365 * DAY));
  }
  fixOrder();
  // each started 24 h counts as a day, after a grace period (minutes) set in the admin
  const days = () => Math.max(1, Math.ceil(((dt(state.end, state.et) - dt(state.start, state.st)) / 60000 - (B.graceMinutes || 0)) / 1440));
  const tierIdx = (n) => { const i = D.tiers.findIndex((x) => n >= x.min && n <= (x.max ?? Infinity)); return i < 0 ? (n < (D.tiers[0] || {}).min ? 0 : D.tiers.length - 1) : i; };
  const rate = (car, n = days()) => car.prices[tierIdx(n)];
  const carTotal = (car, n = days()) => rate(car, n) * n;
  const optCost = (o, n = days()) => conv(o.price * (o.per === "rental" ? 1 : n), o.currency || CUR_CFG.base, CUR_CFG.base); // in base currency
  const optsTotal = (n = days()) => OPTIONS.filter((o) => state.opts.has(o.id)).reduce((s, o) => s + optCost(o, n), 0);
  const carById = (id) => CARS.find((c) => c.id === id);
  const pointName = (id) => L((D.points.find((p) => p.id === id) || {}).name);
  const fmtDate = (s) => new Date(`${s}T12:00:00`).toLocaleDateString(LOCALE(), { weekday: "short", day: "numeric", month: "short" });
  const when = (d, tm) => `${fmtDate(d)} ${tm}`;
  const waLink = (text) => `https://wa.me/${D.contact.whatsapp}?text=${encodeURIComponent(text)}`;
  const gearLabel = (g) => t("gear." + (["auto", "manual", "tbc"].includes(g) ? g : "tbc"));
  const catLabel = (id) => t("cat." + id);
  const tagLabel = (tag) => { const k = "tag." + tag; const v = t(k); return v === k ? tag : v; };

  function timeOptions(sel, value) {
    if (!sel) return;
    const [h1, m1] = B.timeFrom.split(":").map(Number), [h2, m2] = B.timeTo.split(":").map(Number);
    const out = [];
    for (let m = h1 * 60 + m1; m <= h2 * 60 + m2; m += B.timeStep || 30) out.push(`${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`);
    if (!out.includes(value)) out.push(value);
    sel.innerHTML = out.map((x) => `<option>${x}</option>`).join(""); sel.value = value;
  }
  function fillPoints(sel, value) {
    if (!sel) return;
    sel.innerHTML = D.points.map((p) => `<option value="${h(p.id)}">${h(L(p.name))}</option>`).join(""); sel.value = value;
  }
  // a booking form uses ids: <p>Pick, <p>Drop, <p>StartDate, <p>StartTime, <p>EndDate, <p>EndTime
  function syncForm(p) {
    fillPoints($(`#${p}Pick`), state.pick); fillPoints($(`#${p}Drop`), state.drop);
    const sd = $(`#${p}StartDate`), ed = $(`#${p}EndDate`);
    if (sd) { sd.value = state.start; sd.min = iso(today); }
    if (ed) { ed.value = state.end; ed.min = state.start; }
    timeOptions($(`#${p}StartTime`), state.st); timeOptions($(`#${p}EndTime`), state.et);
  }
  function readForm(p) {
    const np = $(`#${p}Pick`)?.value || state.pick; let nd = $(`#${p}Drop`)?.value || state.drop;
    if (np !== state.pick && nd === state.pick) nd = np;
    state.pick = np; state.drop = nd;
    state.start = $(`#${p}StartDate`)?.value || state.start; state.end = $(`#${p}EndDate`)?.value || state.end;
    state.st = $(`#${p}StartTime`)?.value || state.st; state.et = $(`#${p}EndTime`)?.value || state.et;
    fixOrder();
  }
  const query = () => new URLSearchParams({ pick: state.pick, drop: state.drop, start: state.start, st: state.st, end: state.end, et: state.et }).toString();

  /* ---------------- icons ---------------- */
  const ICON = {
    seat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="7" r="3.2"/><path d="M5.5 20c.6-3.8 3.1-6 6.5-6s5.9 2.2 6.5 6"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="6" cy="6" r="2"/><circle cx="12" cy="6" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="6" cy="18" r="2"/><circle cx="12" cy="18" r="2"/><path d="M6 8v8M12 8v8M18 8v4H6"/></svg>',
    bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="7" width="16" height="13" rx="2"/><path d="M9 7V4h6v3"/></svg>',
    gps: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11z"/><circle cx="12" cy="10" r="2.3"/></svg>',
    driver: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/><path d="M3.5 10.5h6M14.5 10.5h6M12 14.5V21"/></svg>',
    baby: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4c3 0 5 2 5 6v4h5a2 2 0 0 1 2 2v1H8a3 3 0 0 1-3-3V6a2 2 0 0 1 2-2z"/><path d="M7 21l2-4M17 21l-1-4"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  };
  const optIcon = (o) => ICON[o.icon] || ICON.plus;
  const optPrice = (o) => (o.price === 0 ? t("free") : `${money(o.price, o.currency || CUR_CFG.base)} ${o.per === "rental" ? t("perRental") : t("perDay")}`);
  const carVisual = (car) => (car.img ? `<img src="${h(asset(car.img))}" alt="${h(car.name)}" loading="lazy">` : "");

  /* ---------------- language & currency pickers (SVG flags: emoji flags don't show on Windows) ---------------- */
  const star = (cx, cy, R, r, rot = -90) => "M" + Array.from({ length: 10 }, (_, i) => { const a = ((rot + i * 36) * Math.PI) / 180, k = i % 2 ? r : R; return `${(cx + k * Math.cos(a)).toFixed(2)},${(cy + k * Math.sin(a)).toFixed(2)}`; }).join("L") + "Z";
  const svg = (vb, body) => `<svg viewBox="${vb}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${body}</svg>`;
  const FLAGS = {
    fr: svg("0 0 3 2", '<path fill="#002654" d="M0 0h1v2H0z"/><path fill="#fff" d="M1 0h1v2H1z"/><path fill="#CE1126" d="M2 0h1v2H2z"/>'),
    en: svg("0 0 60 30", '<path fill="#012169" d="M0 0h60v30H0z"/><path stroke="#fff" stroke-width="6" d="M0 0l60 30M60 0L0 30"/><path stroke="#C8102E" stroke-width="2.4" d="M0 0l60 30M60 0L0 30"/><path stroke="#fff" stroke-width="10" d="M30 0v30M0 15h60"/><path stroke="#C8102E" stroke-width="6" d="M30 0v30M0 15h60"/>'),
    ar: svg("0 0 30 20", `<path fill="#E70013" d="M0 0h30v20H0z"/><circle cx="15" cy="10" r="5" fill="#fff"/><circle cx="15" cy="10" r="3.75" fill="#E70013"/><circle cx="15.95" cy="10" r="3" fill="#fff"/><path fill="#E70013" d="${star(16.3, 10, 2.25, 0.9, 180)}"/>`),
    EUR: svg("0 0 30 20", '<path fill="#039" d="M0 0h30v20H0z"/>' + Array.from({ length: 12 }, (_, i) => { const a = (i * 30 * Math.PI) / 180; return `<path fill="#FC0" d="${star(15 + 6 * Math.cos(a), 10 + 6 * Math.sin(a), 1.1, 0.45)}"/>`; }).join("")),
    TND: null,
    USD: svg("0 0 38 20", '<path fill="#fff" d="M0 0h38v20H0z"/>' + Array.from({ length: 7 }, (_, i) => `<path fill="#B22234" d="M0 ${(i * 40) / 13}h38v${20 / 13}H0z"/>`).join("") + '<path fill="#3C3B6E" d="M0 0h15.2v10.77H0z"/>'),
  };
  FLAGS.TND = FLAGS.ar;
  const LANG_ITEMS = [["fr", "FR", "Français"], ["en", "EN", "English"], ["ar", "AR", "العربية"]];
  const CURS = { EUR: ["€", "Euro"], TND: ["DT", "Dinar tunisien"], USD: ["$", "US Dollar"] };
  const pickItems = (kind) => (kind === "lang"
    ? LANG_ITEMS.map(([v, s, n]) => ({ v, s, n, on: v === LANG }))
    : CUR_CFG.list.map((c) => ({ v: c, s: `${c}`, n: `${(CURS[c] || [c])[0]} · ${(CURS[c] || [c, c])[1]}`, on: c === CUR })));
  function renderPicks() {
    $$("[data-pick]").forEach((box) => {
      const kind = box.dataset.pick, items = pickItems(kind), cur = items.find((i) => i.on) || items[0];
      const label = kind === "lang" ? "Langue · Language · اللغة" : "Devise · Currency · العملة";
      box.innerHTML = `<button type="button" class="pick__btn" aria-haspopup="listbox" aria-expanded="false" aria-label="${label}: ${h(cur.n)}">
        <span class="flag">${FLAGS[cur.v] || ""}</span><span class="pick__code">${kind === "cur" ? (CURS[cur.v] || [cur.v])[0] : cur.s}</span><svg class="pick__chev" viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        <ul class="pick__menu" role="listbox" aria-label="${label}" hidden>${items.map((i) => `<li role="option" tabindex="-1" data-v="${h(i.v)}" aria-selected="${i.on}"><span class="flag">${FLAGS[i.v] || ""}</span><span class="pick__name"${kind === "lang" ? ` lang="${h(i.v)}"` : ""}>${h(i.n)}</span>${kind === "cur" ? `<span class="pick__iso">${i.v}</span>` : ""}<svg class="pick__tick" viewBox="0 0 12 10" aria-hidden="true"><path d="M1 5l3.5 3.5L11 1.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></li>`).join("")}</ul>`;
    });
  }
  function closePicks(except) {
    $$("[data-pick]").forEach((box) => { if (box === except) return; const m = $(".pick__menu", box); if (m && !m.hidden) { m.hidden = true; $(".pick__btn", box).setAttribute("aria-expanded", "false"); } });
  }
  function choosePick(box, v) {
    if (box.dataset.pick === "lang") { LANG = v; store.set("ec_lang", LANG); } else { CUR = v; store.set("ec_cur", CUR); }
    renderAll();
    $(`[data-pick="${box.dataset.pick}"] .pick__btn`)?.focus();
  }
  function initPicks() {
    document.addEventListener("click", (e) => {
      const box = e.target.closest("[data-pick]");
      closePicks(box);
      if (!box) return;
      const opt = e.target.closest("[role=option]");
      if (opt) return choosePick(box, opt.dataset.v);
      if (e.target.closest(".pick__btn")) {
        const m = $(".pick__menu", box), open = m.hidden;
        m.hidden = !open; $(".pick__btn", box).setAttribute("aria-expanded", String(open));
        if (open) ($("[aria-selected=true]", m) || $("[role=option]", m)).focus();
      }
    });
    document.addEventListener("keydown", (e) => {
      const box = e.target.closest?.("[data-pick]");
      if (e.key === "Escape") { closePicks(); box && $(".pick__btn", box).focus(); return; }
      if (!box || !e.target.matches("[role=option]")) return;
      const opts = $$("[role=option]", box), i = opts.indexOf(e.target);
      if (e.key === "ArrowDown") { e.preventDefault(); opts[(i + 1) % opts.length].focus(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); opts[(i - 1 + opts.length) % opts.length].focus(); }
      else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choosePick(box, e.target.dataset.v); }
      else if (e.key === "Tab") closePicks();
    });
  }

  /* ---------------- common ---------------- */
  let io;
  function reveal() {
    io = io || new IntersectionObserver((ents) => ents.forEach((en) => { if (!en.isIntersecting) return; en.target.classList.add("is-in"); io.unobserve(en.target); en.target.dispatchEvent(new CustomEvent("revealed")); }), { threshold: 0.15 });
    $$(".reveal:not(.is-in)").forEach((el) => io.observe(el));
  }
  function commonRender() {
    $$("[data-wa]").forEach((a) => (a.href = waLink(t("wa.hello"))));
    $$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));
    renderPicks();
    const pb = $("#previewBar"); if (pb) pb.innerHTML = `${t("preview.bar")} <a href="?preview=0" style="color:#7fd17f;text-decoration:underline">${t("preview.quit")}</a>`;
  }
  function commonInit() {
    if (sessionStorage.getItem("energyPreview") === "1") {
      const bar = document.createElement("div"); bar.id = "previewBar";
      bar.style.cssText = "position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:200;background:#111417;color:#fff;border-radius:999px;padding:10px 16px;font:600 13px Inter,sans-serif;display:flex;gap:12px;align-items:center;box-shadow:0 10px 30px rgba(0,0,0,.25)";
      document.body.appendChild(bar);
    }
    initPicks();
    const burger = $(".nav__burger"), mob = $(".nav__mobile");
    burger?.addEventListener("click", () => { const open = mob.hidden; mob.hidden = !open; burger.setAttribute("aria-expanded", String(open)); });
    mob?.addEventListener("click", (e) => { if (e.target.tagName === "A") { mob.hidden = true; burger.setAttribute("aria-expanded", "false"); } });
    const nv = $(".nav"); const onScroll = () => nv?.classList.toggle("is-scrolled", scrollY > 10);
    addEventListener("scroll", onScroll, { passive: true }); onScroll();
  }

  /* ---------------- HOME ---------------- */
  let si = 0, swTimer;
  const SW = (D.switcher || []).filter((s) => carById(s.car));
  const ratingTxt = () => String(D.brand.rating).replace(".", LANG === "en" ? "." : ",");
  function homeInit() {
    const tile = (c, i, dup) => `<figure class="tile t${i + 1}${dup ? " dup" : ""}" data-depth="${[18, 30, 14, 24, 20, 34, 16, 26, 12][i]}"><img src="${h(asset(c.src))}" alt="" ${i > 4 ? 'loading="lazy"' : ""}><figcaption data-l="${i}"></figcaption></figure>`;
    const top = D.collage.slice(0, 5), bottom = D.collage.slice(5);
    $("#collageTop .collage__track").innerHTML = top.map((c, i) => tile(c, i)).join("") + top.map((c, i) => tile(c, i, true)).join("");
    $("#collageBottom .collage__track").innerHTML = bottom.map((c, i) => tile(c, i + 5)).join("") + bottom.map((c, i) => tile(c, i + 5, true)).join("");
    const hero = $(".hero");
    if (matchMedia("(pointer:fine)").matches) {
      hero.addEventListener("mousemove", (e) => {
        if (innerWidth <= 820) return; const r = hero.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        $$(".tile:not(.dup)", hero).forEach((tl) => { const d = +tl.dataset.depth; tl.style.setProperty("--px", `${-x * d}px`); tl.style.setProperty("--py", `${-y * d}px`); });
      });
      hero.addEventListener("mouseleave", () => $$(".tile", hero).forEach((tl) => { tl.style.setProperty("--px", "0px"); tl.style.setProperty("--py", "0px"); }));
    }
    $("#quick").addEventListener("submit", (e) => { e.preventDefault(); readForm("q"); location.href = pageUrl("flotte/?" + query()); });
    $("#quick").addEventListener("change", () => { readForm("q"); syncForm("q"); });
    $("#switchTabs").addEventListener("click", (e) => { const b = e.target.closest("[data-i]"); if (!b) return; showSwitch(+b.dataset.i); autoSwitch(); });
    new IntersectionObserver(([en]) => (en.isIntersecting ? autoSwitch() : clearInterval(swTimer)), { threshold: 0.4 }).observe($("#switchPhoto"));
    $("#bars").addEventListener("revealed", () => $$(".bar__col").forEach((c, i) => setTimeout(() => (c.style.height = c.dataset.h + "%"), i * 110)));
    $("#reviewsLink").href = D.contact.mapsUrl;
  }
  function homeRender() {
    $$(".tile figcaption").forEach((f) => (f.textContent = L(D.collage[+f.dataset.l].label)));
    syncForm("q");
    const from = Math.min(...CARS.map((c) => Math.min(...c.prices)));
    $("#trustReviews").textContent = t("trust.reviews", { r: ratingTxt(), n: D.brand.reviews });
    $("#trustCars").textContent = t("trust.cars", { n: CARS.length });
    $("#trustFrom").textContent = t("trust.from", { p: money(from) });
    $("#switchTabs").innerHTML = SW.map((s, i) => `<button class="switch__tab ${i === si ? "is-active" : ""}" role="tab" data-i="${i}">${h(L(s.tab))}</button>`).join("");
    $("#switchFleet").textContent = t("switch.fleetLink", { n: CARS.length });
    showSwitch(si, true);
    const car = carById("tucson") || CARS[0]; const max = Math.max(...car.prices);
    const save = Math.round((1 - Math.min(...car.prices) / max) * 100);
    const grown = $("#bars").classList.contains("is-in");
    $("#bars").innerHTML = `<div class="bars__head"><div class="bars__car">${car.img ? `<img src="${h(asset(car.img))}" alt="">` : ""}<div><strong>${h(car.name)}</strong><span>${t("bars.sub")}</span></div></div><span class="bars__save">${t("bars.save", { p: save })}</span></div>
      <div class="bars__grid">${car.prices.map((p, i) => `<div class="bar"><span class="bar__val">${money(p)}</span><div class="bar__col" data-h="${(p / max) * 100}" style="${grown ? `height:${(p / max) * 100}%` : ""}"></div><span class="bar__lbl">${t("prices.days", { t: h((D.tiers[i] || {}).label) })}</span></div>`).join("")}</div>`;
    $("#ratingNum").textContent = ratingTxt();
    $("#ratingText").textContent = t("rating.p", { n: D.brand.reviews });
  }
  function showSwitch(i, instant) {
    if (!SW.length) return;
    si = i; const s = SW[i]; const car = carById(s.car); const from = Math.min(...car.prices);
    const count = CARS.filter((c) => c.cat === car.cat).length;
    $$(".switch__tab").forEach((b, k) => b.classList.toggle("is-active", k === i));
    const photo = $("#switchPhoto"), src = asset(s.photo || car.img);
    const curImg = $("img", photo);
    if (!curImg || curImg.getAttribute("src") !== src) {
      const img = new Image(); img.src = src; img.alt = car.name; img.className = (instant ? "" : "is-out ") + (s.photo ? "" : "is-cutout");
      photo.appendChild(img);
      requestAnimationFrame(() => requestAnimationFrame(() => { img.classList.remove("is-out"); $$("img", photo).forEach((o) => { if (o !== img) { o.classList.add("is-out"); setTimeout(() => o.remove(), 700); } }); }));
    }
    $("#switchChip").textContent = t("switch.models", { cat: catLabel(car.cat), n: count });
    const paint = () => {
      $("#switchCat").textContent = L(s.tab); $("#switchName").textContent = car.name; $("#switchTag").textContent = L(s.tagline);
      $("#switchSpecs").innerHTML = `<span class="spec">${ICON.gear}${gearLabel(car.gear)}</span><span class="spec">${ICON.seat}${t("seats", { n: car.seats })}</span><span class="spec">${ICON.bag}${t("bags", { n: car.bags })}</span>`;
      $("#switchPrice").innerHTML = `<span class="from">${t("from")}</span><span class="num">${money(from)}</span><span class="unit">${t("perDay")}</span>`;
      $("#switchBook").href = pageUrl(`flotte/?car=${car.id}`); $("#switchMore").href = pageUrl(`flotte/?cat=${car.cat}`);
      $("#switchMore").textContent = t("switch.seeAll", { n: count });
      $$(".switch__fade").forEach((f) => f.classList.remove("is-out"));
    };
    if (instant) return paint();
    $$(".switch__fade").forEach((f) => f.classList.add("is-out")); setTimeout(paint, 260);
  }
  const autoSwitch = () => { clearInterval(swTimer); if (SW.length > 1) swTimer = setInterval(() => showSwitch((si + 1) % SW.length), 5000); };

  /* ---------------- FLEET ---------------- */
  let current = null;
  function fleetInit() {
    $("#reserver").addEventListener("submit", (e) => { e.preventDefault(); readForm("b"); state.touched = true; fleetRender(); $("#flotte").scrollIntoView({ behavior: "smooth" }); });
    $("#reserver").addEventListener("change", () => { readForm("b"); state.touched = true; fleetRender(); });
    $("#filters").addEventListener("click", (e) => { const b = e.target.closest("[data-cat]"); if (!b) return; state.cat = b.dataset.cat; fleetRender(); });
    document.addEventListener("click", (e) => {
      const b = e.target.closest("[data-book]"); if (b) return openDrawer(b.dataset.book);
      if (e.target.closest("[data-close]")) closeDrawer();
    });
    $(".drawer__form").addEventListener("change", () => { readForm("d"); syncForm("d"); drawerRender(); });
    $("#dName").addEventListener("input", () => drawerRender());
    $("#drawerOpts").addEventListener("change", (e) => { const c = e.target.closest("[data-opt]"); if (!c) return; c.checked ? state.opts.add(c.dataset.opt) : state.opts.delete(c.dataset.opt); drawerRender(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#drawer").hidden) closeDrawer(); });
    if (qs.get("car")) setTimeout(() => openDrawer(qs.get("car")), 50);
  }
  function fleetRender() {
    syncForm("b");
    $("#fleetKicker").textContent = t("fleet.kicker", { n: CARS.length });
    const n = days();
    $("#bSummary").innerHTML = state.touched ? t("fleet.summary", { days: `<strong>${t("days", { n })}</strong>`, start: when(state.start, state.st), end: when(state.end, state.et), pick: h(pointName(state.pick)), drop: h(pointName(state.drop)), p: `<strong>${money(Math.min(...CARS.map((c) => carTotal(c, n))))}</strong>` }) : "";
    $("#filters").innerHTML = D.categories.map((c) => { const k = c.id === "all" ? CARS.length : CARS.filter((x) => x.cat === c.id).length; return `<button class="filter ${state.cat === c.id ? "is-active" : ""}" data-cat="${c.id}" role="tab">${catLabel(c.id)}<span class="count">${k}</span></button>`; }).join("");
    const list = CARS.filter((c) => state.cat === "all" || c.cat === state.cat).sort((a, b) => Math.min(...a.prices) - Math.min(...b.prices));
    $("#fleetGrid").innerHTML = list.map((c, k) => {
      const price = state.touched
        ? `<span class="from">${t("days", { n })} · ${money(rate(c, n))} ${t("perDay")}</span><span class="amount">${money(carTotal(c, n))}</span><span class="total">${t("totalEst")}</span>`
        : `<span class="from">${t("fromLong")}</span><span class="amount">${money(Math.min(...c.prices))} <small>${t("perDay")}</small></span>`;
      return `<article class="car" style="animation-delay:${Math.min(k, 12) * 35}ms">
        <div class="car__img">${c.tag ? `<span class="car__badge car__badge--hot">${tagLabel(c.tag)}</span>` : `<span class="car__badge">${catLabel(c.cat)}</span>`}${carVisual(c)}</div>
        <div class="car__body"><h3 class="car__name">${h(c.name)}</h3><div class="car__specs"><span>${ICON.gear}${gearLabel(c.gear)}</span><span>${ICON.seat}${t("seats", { n: c.seats })}</span><span>${ICON.bag}${t("bags", { n: c.bags })}</span></div></div>
        <div class="car__foot"><div class="car__price">${price}</div><button class="btn btn--blue" data-book="${c.id}">${t("book")}</button></div></article>`;
    }).join("");
    if (current && !$("#drawer").hidden) drawerRender(true);
  }
  function message() {
    const n = days(), name = $("#dName").value.trim();
    const chosen = OPTIONS.filter((o) => state.opts.has(o.id));
    return [t("msg.hi"), `🚗 ${current.name} (${gearLabel(current.gear)})`,
      `📍 ${t("msg.pick")} : ${pointName(state.pick)} — ${when(state.start, state.st)}`,
      `📍 ${t("msg.drop")} : ${pointName(state.drop)} — ${when(state.end, state.et)}`,
      `🗓️ ${t("days", { n })} × ${money(rate(current, n))} = ${money(carTotal(current, n))}`,
      chosen.length ? `➕ ${t("msg.options")} : ${chosen.map((o) => `${L(o.label)} (${o.price === 0 ? t("free") : money(optCost(o, n))})`).join(", ")}` : "",
      `💰 ${t("msg.total")} : ${money(carTotal(current, n) + optsTotal(n))}`,
      name ? `👤 ${t("msg.name")} : ${name}` : "", t("msg.confirm")].filter(Boolean).join("\n");
  }
  function drawerRender(full) {
    if (full) {
      $("#drawerTitle").textContent = current.name;
      $("#drawerMeta").textContent = `${catLabel(current.cat)} · ${gearLabel(current.gear)} · ${t("seats", { n: current.seats })} · ${t("bags", { n: current.bags })}`;
      syncForm("d");
      $("#drawerOpts").innerHTML = OPTIONS.length ? `<div class="opts__title">${t("drawer.options")}</div>` + OPTIONS.map((o) => `<label class="opt"><input type="checkbox" data-opt="${o.id}" ${state.opts.has(o.id) ? "checked" : ""}><span class="opt__ico">${optIcon(o)}</span><span class="opt__name">${h(L(o.label))}</span><span class="opt__price">${optPrice(o)}</span><span class="opt__check"></span></label>`).join("") : "";
    }
    const n = days(), ot = optsTotal(n);
    $("#drawerTotal").innerHTML = `<div class="drawer__lines"><div><span>${t("drawer.car")} · ${t("days", { n })} × ${money(rate(current, n))}</span><span>${money(carTotal(current, n))}</span></div>${ot ? `<div><span>${t("drawer.optionsTotal")}</span><span>${money(ot)}</span></div>` : ""}<div><small>${t("drawer.tier", { t: h((D.tiers[tierIdx(n)] || {}).label) })}</small></div></div><span class="big">${money(carTotal(current, n) + ot)}</span>`;
    const msg = message();
    $("#drawerWa").href = waLink(msg);
    $("#drawerMail").href = `mailto:${D.contact.emails[0]}?subject=${encodeURIComponent(t("msg.subject") + " " + current.name)}&body=${encodeURIComponent(msg)}`;
  }
  function openDrawer(id) {
    current = carById(id); if (!current) return;
    $("#drawerCar").innerHTML = carVisual(current);
    drawerRender(true);
    $("#drawer").hidden = false; document.body.style.overflow = "hidden";
  }
  function closeDrawer() { $("#drawer").hidden = true; document.body.style.overflow = ""; state.touched = true; fleetRender(); }

  /* ---------------- PRICES ---------------- */
  function pricesRender() {
    $("#pricesKicker").textContent = t("prices.kicker", { d: D.brand.pricesValidUntil });
    const head = `<thead><tr><th>${t("prices.car")}</th>${D.tiers.map((x) => `<th>${t("prices.days", { t: h(x.label) })}</th>`).join("")}</tr></thead>`;
    const rows = D.categories.filter((c) => c.id !== "all").map((cat) => {
      const cars = CARS.filter((c) => c.cat === cat.id); if (!cars.length) return "";
      return `<tr class="group"><td colspan="${D.tiers.length + 1}">${catLabel(cat.id)}</td></tr>` + cars.map((c) => `<tr><td><strong>${h(c.name)}</strong><span class="gear">${gearLabel(c.gear)}</span></td>${c.prices.map((p, i) => `<td class="${i === c.prices.length - 1 ? "best" : ""}" data-l="${h(t("prices.days", { t: D.tiers[i]?.label || "" }))}">${money(p)}</td>`).join("")}</tr>`).join("");
    }).join("");
    $("#priceTable").innerHTML = head + `<tbody>${rows}</tbody>`;
    $("#rateNote").textContent = CUR === CUR_CFG.base ? "" : t("prices.rate", { rate: new Intl.NumberFormat(LOCALE(), { maximumFractionDigits: 3 }).format(conv(1, CUR_CFG.base, CUR)) + " " + (CUR === "TND" ? "DT" : CUR) });
    $("#optCards").innerHTML = OPTIONS.map((o) => `<div class="opt-card"><span class="opt__ico">${optIcon(o)}</span><div><strong>${h(L(o.label))}</strong><span>${optPrice(o)}</span></div></div>`).join("");
    $("#options").hidden = !OPTIONS.length;
    $("#faqList").innerHTML = D.faq.map((f, i) => `<details ${i === 0 ? "open" : ""}><summary>${h(L(f.q))}</summary><p>${h(L(f.a))}</p></details>`).join("");
  }

  /* ---------------- CONTACT ---------------- */
  function contactRender() {
    $("#contactKicker").textContent = t("contact.kicker", { n: D.points.length });
    $("#points").innerHTML = D.points.map((p) => `<div class="point"><span class="point__type ${p.type === "agency" ? "point__type--agence" : ""}">${t("point." + (p.type === "agency" ? "agency" : "delivery"))}</span><span class="point__code">${h(p.code)}</span><span class="point__name">${h(L(p.name))}</span></div>`).join("");
    const c = D.contact;
    $("#contactList").innerHTML = `
      <li><span class="k">${t("contact.phone")}</span><span class="v" dir="ltr">${c.phones.map((p) => `<a href="tel:${h(p.tel)}">${h(p.number)}</a>`).join("<br>")}</span></li>
      <li><span class="k">${t("contact.email")}</span><span class="v" dir="ltr">${c.emails.map((m) => `<a href="mailto:${h(m)}">${h(m)}</a>`).join("<br>")}</span></li>
      <li><span class="k">${t("contact.address")}</span><span class="v"><a href="${h(c.mapsUrl)}" target="_blank" rel="noopener">${h(c.address)}</a></span></li>
      <li><span class="k">${t("contact.hours")}</span><span class="v contact__hours">${c.hours.map((hr) => `<span>${h(L(hr.days))}</span><span dir="ltr">${h(hr.time)}</span>`).join("")}</span></li>`;
    if (c.mapsEmbed && !$("#mapFrame").getAttribute("src")) $("#mapFrame").src = c.mapsEmbed;
  }

  /* ---------------- boot ---------------- */
  const PAGES = { home: [homeInit, homeRender], flotte: [fleetInit, fleetRender], tarifs: [null, pricesRender], contact: [null, contactRender] };
  function renderAll() { applyI18n(); commonRender(); PAGES[PAGE]?.[1]?.(); reveal(); }
  function init() {
    commonInit(); PAGES[PAGE]?.[0]?.(); renderAll();
    liveRates().then((updated) => { if (updated && CUR !== CUR_CFG.base) renderAll(); });
  }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init();
})();
