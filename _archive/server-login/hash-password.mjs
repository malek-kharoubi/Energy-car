// Makes the hashed admin password. The real password is never shown, saved or sent anywhere.
// Run from the energy-rentacar folder:
//   node tools/hash-password.mjs          → prints the line for ADMIN_PASS_HASH (Cloudflare / Vercel settings)
//   node tools/hash-password.mjs --php    → also asks the username (or --user=NAME) and writes php-hosting/energy-admin-config.php
//                                           (for classic PHP hosting: upload that file, see WEBSITE.md)
import { pbkdf2Sync, randomBytes } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";

const ITER = 100000; // must stay at most 100000 (Cloudflare Workers limit)
const MIN = 10;
const args = process.argv.slice(2);
const php = args.includes("--php");
const fromArg = args.find((a) => !a.startsWith("--"));

function ask(question, hidden = true) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) {
      rl._writeToOutput = (s) => {
        if (s.includes(question)) rl.output.write(s);
        else if (s !== "\r\n" && s !== "\n") rl.output.write("*");
      };
    }
    rl.question(question, (answer) => { rl.close(); if (hidden) process.stdout.write("\n"); resolve(answer); });
  });
}

const userArg = args.find((a) => a.startsWith("--user="))?.slice(7);
let user = userArg || "energy";
if (php && !userArg && fromArg === undefined) user = (await ask("Nom d'utilisateur admin [energy] : ", false)).trim() || "energy";
const pass = fromArg ?? (await ask("Nouveau mot de passe admin : "));
if (pass.length < MIN) { console.error(`Trop court : au moins ${MIN} caractères.`); process.exit(1); }
if (fromArg === undefined) {
  const again = await ask("Confirmer le mot de passe : ");
  if (again !== pass) { console.error("Les deux mots de passe ne correspondent pas."); process.exit(1); }
}
const salt = randomBytes(16).toString("hex");
const hash = pbkdf2Sync(pass, Buffer.from(salt, "utf8"), ITER, 32, "sha256").toString("hex");
const line = `pbkdf2-sha256$${ITER}$${salt}$${hash}`;

if (php) {
  const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "php-hosting");
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, "energy-admin-config.php");
  const esc = (s) => s.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
  writeFileSync(file, `<?php\n// Energy Car admin login. Username + HASHED password (the real password is stored nowhere). Keep this file private.\nreturn array (\n  'user' => '${esc(user)}',\n  'pass_hash' => '${line}',\n);\n`);
  console.log(`\nFichier créé : ${file}`);
  console.log("Envoyez-le sur l'hébergement, UN dossier AU-DESSUS du site (ex. /home/VOTRE_COMPTE/energy-admin-config.php),");
  console.log("ou dans le site sous private/admin-config.php. Voir WEBSITE.md.\n");
} else {
  console.log("\nCollez cette valeur dans la variable ADMIN_PASS_HASH chez l'hébergeur (et supprimez ADMIN_PASS s'il existe) :\n");
  console.log(line + "\n");
}
