/* Cloudflare Pages Function — protects /admin with a username + password (server-side).
   Set two environment variables in Cloudflare (Pages → Settings → Environment variables):
     ADMIN_USER   e.g. energy
     ADMIN_PASS   a long password
       — or, better, ADMIN_PASS_HASH instead of ADMIN_PASS: the hashed password made with
         `node tools/hash-password.mjs` (pbkdf2-sha256$100000$salt$hash). The real password is then stored nowhere.
   Optional: ADMIN_SECRET (used to sign the session cookie; defaults to ADMIN_PASS_HASH / ADMIN_PASS).
   Optional: a KV namespace bound as ADMIN_KV → the password can then be changed from the admin page
     (stored as a salted PBKDF2 hash under the key "admin_auth"; it replaces ADMIN_PASS).
     Forgot it? Delete the key "admin_auth" in the KV namespace → ADMIN_PASS works again.
   Login → signed HttpOnly cookie valid 12 h. Logout: /admin/logout */

const PROTECTED = (p) => p === "/admin" || p === "/admin.html" || p === "/admin.php" || p.startsWith("/admin/") || p === "/assets/js/admin.js";
const COOKIE = "ec_admin";
const TTL = 12 * 3600; // seconds
const enc = new TextEncoder();
const KV_KEY = "admin_auth";
const ITER = 100000; // Cloudflare Workers' PBKDF2 maximum
const MIN_LEN = 10;
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

async function hmac(secret, msg) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(msg));
  return hex(sig);
}
async function pbkdf2(pass, salt, iter = ITER) {
  const key = await crypto.subtle.importKey("raw", enc.encode(pass), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(salt), iterations: iter }, key, 256));
}
// password saved from the admin page (if a KV namespace is bound as ADMIN_KV)
async function savedAuth(env) {
  if (!env.ADMIN_KV) return null;
  try { const r = await env.ADMIN_KV.get(KV_KEY); return r ? JSON.parse(r) : null; } catch { return null; }
}
// ADMIN_PASS_HASH = "pbkdf2-sha256$<iterations>$<salt>$<hash>" (from tools/hash-password.mjs)
function envHash(env) {
  const m = /^pbkdf2-sha256\$(\d+)\$([0-9a-f]+)\$([0-9a-f]{64})$/i.exec(String(env.ADMIN_PASS_HASH || "").trim());
  return m && +m[1] <= ITER ? { iter: +m[1], salt: m[2], hash: m[3].toLowerCase() } : null;
}
async function passwordOk(pass, env, rec, secret) {
  const h = rec || envHash(env);
  return h ? same(await pbkdf2(pass, h.salt, h.iter), h.hash, secret) : same(pass, env.ADMIN_PASS, secret);
}
async function sessionCookie(env, secret, secure) {
  const exp = Math.floor(Date.now() / 1000) + TTL;
  const val = encodeURIComponent(`${env.ADMIN_USER}.${exp}.${await hmac(secret, `${env.ADMIN_USER}.${exp}`)}`);
  return `${COOKIE}=${val}; Path=/; Max-Age=${TTL}; HttpOnly; SameSite=Strict${secure}`;
}
const json = (obj, status = 200, extra = {}) => new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extra } });
const delay = () => new Promise((r) => setTimeout(r, 900));
// constant-time comparison of two strings (compare their HMACs)
async function same(a, b, secret) { const [x, y] = await Promise.all([hmac(secret, "cmp:" + a), hmac(secret, "cmp:" + b)]); let d = 0; for (let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i); return d === 0; }
const cookieOf = (req) => (req.headers.get("Cookie") || "").split(/;\s*/).map((c) => c.split("=")).find(([k]) => k === COOKIE)?.[1];

async function validSession(req, env, secret) {
  const v = cookieOf(req); if (!v) return false;
  const [user, exp, sig] = decodeURIComponent(v).split(".");
  if (!user || !exp || !sig || +exp < Date.now() / 1000) return false;
  return (await hmac(secret, `${user}.${exp}`)) === sig && user === env.ADMIN_USER;
}

let HINT = ""; // shown on the login page by the local preview only (tools/dev-server.mjs)
const normUser = (u) => String(u || "").trim().toLowerCase(); // "Admin " = "admin" (phone keyboards)
const page = (msg, status = 401) => new Response(`<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Admin — Energy Car</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f6f6f3;font:16px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#111417}
form{background:#fff;border-radius:22px;padding:32px;width:min(380px,calc(100% - 32px));box-shadow:0 24px 70px rgba(0,0,0,.1);display:grid;gap:14px}
h1{margin:0 0 4px;font-size:22px;letter-spacing:-.02em}.l{display:flex;align-items:baseline;gap:2px;margin-bottom:6px}.l b{color:#08b808;font-size:22px;font-weight:900}.l i{color:#1d81b1;font-weight:700}
label{display:grid;gap:6px;font-size:13px;font-weight:600;color:#3a4148}input{border:1px solid #e4e4df;background:#f6f6f3;border-radius:12px;padding:12px;font-size:15px;outline:none}input:focus{border-color:#1d81b1;background:#fff}
button{border:0;border-radius:999px;background:#1d81b1;color:#fff;font-weight:600;font-size:15px;padding:14px;cursor:pointer}.e{color:#b3261e;font-size:14px;margin:0}</style></head>
<body><form method="post" action="/admin/login"><div class="l"><b>ENERGY</b><i>car</i></div><h1>Espace administration</h1>${msg ? `<p class="e">${msg}</p>` : ""}
<label>Utilisateur<input name="user" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" required autofocus></label><label>Mot de passe<input name="pass" type="password" autocomplete="current-password" required></label>
${HINT ? `<p style="margin:0;font-size:13px;color:#6b7279">${HINT}</p>` : ""}<button>Se connecter</button></form></body></html>`, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });

export async function onRequest(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);
  if (!PROTECTED(url.pathname)) return next();
  HINT = env.ADMIN_HINT || "";
  if (env.ADMIN_PASS_HASH && !envHash(env)) return page("ADMIN_PASS_HASH n'est pas valide : régénérez-le avec node tools/hash-password.mjs.", 503);
  if (!env.ADMIN_USER || !(env.ADMIN_PASS_HASH || env.ADMIN_PASS)) return page("Accès non configuré : définissez ADMIN_USER et ADMIN_PASS_HASH (ou ADMIN_PASS) chez l'hébergeur.", 503);
  const base = env.ADMIN_SECRET || env.ADMIN_PASS_HASH || env.ADMIN_PASS;
  const rec = await savedAuth(env);
  // the saved hash is part of the signing secret: changing the password logs out every other session
  const secret = base + (rec ? ":" + rec.hash : "");
  const secure = url.protocol === "https:" ? "; Secure" : "";

  if (url.pathname === "/admin/logout") {
    return new Response(null, { status: 303, headers: { Location: "/admin", "Set-Cookie": `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Strict${secure}` } });
  }
  if (url.pathname === "/admin/login" && request.method === "POST") {
    const f = await request.formData();
    const ok = (await same(normUser(f.get("user")), normUser(env.ADMIN_USER), secret)) & (await passwordOk(String(f.get("pass") || ""), env, rec, secret));
    if (!ok) { await delay(); return page("Identifiants incorrects."); }
    return new Response(null, { status: 303, headers: { Location: "/admin", "Set-Cookie": await sessionCookie(env, secret, secure) } });
  }
  const isApi = url.pathname === "/admin/account" || url.pathname === "/admin/password";
  if (!(await validSession(request, env, secret))) return isApi ? json({ error: "Session expirée, reconnectez-vous." }, 401) : page("");

  if (url.pathname === "/admin/account") return json({ user: env.ADMIN_USER, canChange: !!env.ADMIN_KV, changedAt: rec?.at || null, minLength: MIN_LEN });
  if (url.pathname === "/admin/password") {
    if (request.method !== "POST") return json({ error: "Méthode non autorisée" }, 405);
    const origin = request.headers.get("Origin");
    if (origin && origin !== url.origin) return json({ error: "Origine refusée" }, 403);
    if (!env.ADMIN_KV) return json({ error: "Changement impossible ici : modifiez ADMIN_PASS_HASH dans les réglages de l'hébergeur (node tools/hash-password.mjs)." }, 501);
    let body; try { body = await request.json(); } catch { return json({ error: "Requête invalide" }, 400); }
    const current = String(body.current || ""), next1 = String(body.next || "");
    if (!(await passwordOk(current, env, rec, secret))) { await delay(); return json({ error: "Mot de passe actuel incorrect." }, 400); }
    if (next1.length < MIN_LEN) return json({ error: `Le nouveau mot de passe doit faire au moins ${MIN_LEN} caractères.` }, 400);
    if (next1 === current) return json({ error: "Le nouveau mot de passe est identique à l'actuel." }, 400);
    const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
    const saved = { salt, iter: ITER, hash: await pbkdf2(next1, salt), at: new Date().toISOString() };
    await env.ADMIN_KV.put(KV_KEY, JSON.stringify(saved));
    const newSecret = base + ":" + saved.hash;
    return json({ ok: true, changedAt: saved.at }, 200, { "Set-Cookie": await sessionCookie(env, newSecret, secure) });
  }

  const res = await next();
  if (!res) return res; // (Vercel adapter: undefined = continue to the static file)
  const out = new Response(res.body, res);
  out.headers.set("Cache-Control", "no-store"); out.headers.set("X-Robots-Tag", "noindex");
  return out;
}
