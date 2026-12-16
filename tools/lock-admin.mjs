// Locks the admin page with a username + password → docs/admin/index.html (encrypted, AES-256-GCM).
// No server, database or hosting setting is needed: the page itself can only be read with the right login.
// Run from the energy-rentacar folder:
//   node tools/lock-admin.mjs                 → asks the username and the password (hidden)
//   node tools/lock-admin.mjs --default       → admin / admin, with a warning on the login page (local preview only)
// Run it again whenever admin-src/ changes, or to reset a forgotten password.
import { createCipheriv, createHash, pbkdf2Sync, randomBytes } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { Writable } from "node:stream";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "admin-src");
const OUT = path.join(ROOT, "docs", "admin", "index.html");
const ITER = 310000;
const MIN = 14;
const args = process.argv.slice(2);
const isDefault = args.includes("--default");

function ask(question, hidden) {
  return new Promise((resolve) => {
    if (!hidden) {
      const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
      rl.question(question, (a) => { rl.close(); resolve(a); });
      return;
    }
    // hidden: readline writes to a muted stream, so nothing typed is ever echoed (not even after Backspace)
    if (!process.stdin.isTTY) process.stdout.write("(Attention : ce terminal peut afficher le mot de passe. Utilisez de préférence PowerShell ou cmd.)\n");
    process.stdout.write(question);
    const muted = new Writable({ write(_chunk, _enc, cb) { cb(); } });
    const rl = readline.createInterface({ input: process.stdin, output: muted, terminal: !!process.stdin.isTTY });
    rl.question("", (a) => { rl.close(); process.stdout.write("\n"); resolve(a); });
  });
}

let user, pass;
if (isDefault) { user = "admin"; pass = "admin"; }
else {
  user = args.find((a) => a.startsWith("--user="))?.slice(7) ?? (await ask("Identifiant admin : ", false));
  pass = args.find((a) => a.startsWith("--pass="))?.slice(7);
  if (pass !== undefined) console.warn("Attention : --pass= laisse le mot de passe dans l'historique du terminal. Préférez la saisie masquée (sans --pass=).");
  if (pass === undefined) {
    pass = await ask("Mot de passe admin : ", true);
    const again = await ask("Confirmer le mot de passe : ", true);
    if (again !== pass) { console.error("Les deux mots de passe ne correspondent pas."); process.exit(1); }
  }
  if (!user.trim()) { console.error("Identifiant vide."); process.exit(1); }
  if (pass.length < MIN) { console.error(`Mot de passe trop court : au moins ${MIN} caractères.`); process.exit(1); }
}

// admin source → { css, body, js }
const html = readFileSync(path.join(SRC, "admin.html"), "utf8");
const css = (html.match(/<style>([\s\S]*?)<\/style>/) || [, ""])[1];
const body = ((html.match(/<body[^>]*>([\s\S]*?)<\/body>/) || [, ""])[1]).replace(/<script[\s\S]*?<\/script>/g, "").trim();
const js = readFileSync(path.join(SRC, "admin.js"), "utf8");
if (!body || !js) { console.error("admin-src/admin.html ou admin.js introuvable ou vide."); process.exit(1); }
const payload = JSON.stringify({ css, body, js });

// encrypt (same scheme as the page: key = PBKDF2-SHA256(lowercase(user) + "\n" + password, salt, ITER))
const salt = randomBytes(16), iv = randomBytes(12);
const key = pbkdf2Sync(user.trim().toLowerCase() + "\n" + pass, salt, ITER, 32, "sha256");
const c = createCipheriv("aes-256-gcm", key, iv);
const ct = Buffer.concat([c.update(payload, "utf8"), c.final(), c.getAuthTag()]);
const blob = JSON.stringify({ v: 1, iter: ITER, salt: salt.toString("base64"), iv: iv.toString("base64"), ct: ct.toString("base64"), isDefault });

let template = readFileSync(path.join(SRC, "lock.html"), "utf8");
// Content-Security-Policy for the admin page: only the page's own inline scripts and the (decrypted) admin script
// may run, identified by their SHA-256 hashes. Injected HTML can never run code (no inline event handlers).
if (!template.includes("<!--CSP-->")) { console.error("admin-src/lock.html : repère <!--CSP--> manquant."); process.exit(1); }
const sha = (s) => `'sha256-${createHash("sha256").update(s, "utf8").digest("base64")}'`;
const inline = [...template.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
const csp = `default-src 'self'; script-src 'self' ${[...inline, js].map(sha).join(" ")}; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; ` +
  "font-src https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'";
template = template.replace("<!--CSP-->", () => `<meta http-equiv="Content-Security-Policy" content="${csp}">`);
if (!template.includes("<!--LOCKED-->") || !template.includes("<!--TEMPLATE-->")) { console.error("admin-src/lock.html : repère <!--LOCKED--> ou <!--TEMPLATE--> manquant."); process.exit(1); }
mkdirSync(path.dirname(OUT), { recursive: true });
const tplB64 = JSON.stringify(Buffer.from(template, "utf8").toString("base64")); // clean template, reused by the Compte tab to re-lock
writeFileSync(OUT, template.replace("<!--LOCKED-->", () => blob).replace("<!--TEMPLATE-->", () => tplB64));
console.log(`\nPage admin verrouillée : ${path.relative(ROOT, OUT)}  (identifiant : ${user.trim().toLowerCase()}${isDefault ? ", mot de passe : admin — PAR DÉFAUT, à changer avant la mise en ligne" : ""})`);
console.log("Publiez ce fichier avec le reste du site. Personne ne peut lire l'admin sans l'identifiant et le mot de passe.\n");
