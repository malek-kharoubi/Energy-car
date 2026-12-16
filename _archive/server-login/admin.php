<?php
/* Energy Car — admin login for classic PHP hosting (Apache + PHP 7.4 or newer, e.g. cPanel / the current hosting).
   No Cloudflare or Vercel needed. Same URLs and features as functions/_middleware.js:
     /admin, /admin/login, /admin/logout, /admin/account, /admin/password, and /assets/js/admin.js
   (the .htaccess file sends all of them here).

   Setup: make the config file with   node tools/hash-password.mjs --php
   and upload it as ONE of these (first found wins):
     1. one folder ABOVE the web root:  /home/USER/energy-admin-config.php   (best: never reachable from the web)
     2. inside the site:                public_html/private/admin-config.php  (blocked by .htaccess, and prints nothing anyway)
   The file holds the username and the hashed password only, never the real password. */
declare(strict_types=1);

const MAX_ITER = 100000;
const MIN_LEN = 10;
const TTL = 43200; // 12 h

$CFG_PATH = null;
foreach ([dirname(__DIR__) . '/energy-admin-config.php', __DIR__ . '/private/admin-config.php'] as $p) {
  if (@is_file($p)) { $CFG_PATH = $p; break; }
}
$cfg = $CFG_PATH ? (require $CFG_PATH) : [];
if (!is_array($cfg)) $cfg = [];
$USER = (string)($cfg['user'] ?? (getenv('ADMIN_USER') ?: ''));
$HASH_STR = (string)($cfg['pass_hash'] ?? (getenv('ADMIN_PASS_HASH') ?: ''));

function parse_hash(string $h): ?array {
  if (!preg_match('/^pbkdf2-sha256\$(\d+)\$([0-9a-f]+)\$([0-9a-f]{64})$/i', trim($h), $m) || (int)$m[1] > MAX_ITER || (int)$m[1] < 1000) return null;
  return ['iter' => (int)$m[1], 'salt' => $m[2], 'hash' => strtolower($m[3])];
}
function check_pass(string $pass, array $h): bool {
  return hash_equals($h['hash'], hash_pbkdf2('sha256', $pass, $h['salt'], $h['iter'], 64));
}
function no_cache(): void {
  header('Cache-Control: no-store');
  header('X-Robots-Tag: noindex');
  header('X-Frame-Options: DENY');
  header('Referrer-Policy: same-origin');
}
function json_out(array $data, int $status = 200): void {
  http_response_code($status);
  no_cache();
  header('Content-Type: application/json; charset=utf-8');
  echo json_encode($data, JSON_UNESCAPED_UNICODE);
  exit;
}
function login_page(string $msg = '', int $status = 401): void {
  http_response_code($status);
  no_cache();
  header('Content-Type: text/html; charset=utf-8');
  $e = $msg !== '' ? '<p class="e">' . htmlspecialchars($msg, ENT_QUOTES, 'UTF-8') . '</p>' : '';
  echo <<<HTML
<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Admin — Energy Car</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f6f6f3;font:16px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#111417}
form{background:#fff;border-radius:22px;padding:32px;width:min(380px,calc(100% - 32px));box-shadow:0 24px 70px rgba(0,0,0,.1);display:grid;gap:14px}
h1{margin:0 0 4px;font-size:22px;letter-spacing:-.02em}.l{display:flex;align-items:baseline;gap:2px;margin-bottom:6px}.l b{color:#08b808;font-size:22px;font-weight:900}.l i{color:#1d81b1;font-weight:700}
label{display:grid;gap:6px;font-size:13px;font-weight:600;color:#3a4148}input{border:1px solid #e4e4df;background:#f6f6f3;border-radius:12px;padding:12px;font-size:15px;outline:none}input:focus{border-color:#1d81b1;background:#fff}
button{border:0;border-radius:999px;background:#1d81b1;color:#fff;font-weight:600;font-size:15px;padding:14px;cursor:pointer}.e{color:#b3261e;font-size:14px;margin:0}</style></head>
<body><form method="post" action="/admin/login"><div class="l"><b>ENERGY</b><i>car</i></div><h1>Espace administration</h1>{$e}
<label>Utilisateur<input name="user" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" required autofocus></label><label>Mot de passe<input name="pass" type="password" autocomplete="current-password" required></label>
<button>Se connecter</button></form></body></html>
HTML;
  exit;
}

$H = parse_hash($HASH_STR);
if ($HASH_STR !== '' && !$H) login_page("Le mot de passe enregistré n'est pas valide : régénérez le fichier avec node tools/hash-password.mjs --php.", 503);
if ($USER === '' || !$H) login_page("Accès non configuré : envoyez le fichier energy-admin-config.php sur l'hébergement (voir WEBSITE.md).", 503);

$https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
session_name('ec_admin');
session_set_cookie_params(['lifetime' => TTL, 'path' => '/', 'secure' => $https, 'httponly' => true, 'samesite' => 'Strict']);
ini_set('session.use_strict_mode', '1');
session_start();

// a fingerprint of the current password: changing it logs out every other session
$pv = substr(hash('sha256', $H['salt'] . $H['hash']), 0, 16);
$logged = ($_SESSION['ok'] ?? false) === true && ($_SESSION['pv'] ?? '') === $pv && ($_SESSION['exp'] ?? 0) > time() && hash_equals($USER, (string)($_SESSION['user'] ?? ''));

$action = (string)($_GET['action'] ?? '');
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($action === 'logout') {
  $_SESSION = [];
  session_destroy();
  setcookie('ec_admin', '', ['expires' => time() - 3600, 'path' => '/', 'secure' => $https, 'httponly' => true, 'samesite' => 'Strict']);
  header('Location: /admin', true, 303);
  exit;
}

if ($action === 'login' && $method === 'POST') {
  $okUser = hash_equals(strtolower(trim($USER)), strtolower(trim((string)($_POST['user'] ?? '')))); // "Admin " = "admin" (phone keyboards)
  $okPass = check_pass((string)($_POST['pass'] ?? ''), $H);
  if (!($okUser && $okPass)) { sleep(1); login_page('Identifiants incorrects.'); }
  session_regenerate_id(true);
  $_SESSION = ['ok' => true, 'user' => $USER, 'pv' => $pv, 'exp' => time() + TTL];
  header('Location: /admin', true, 303);
  exit;
}

$isApi = $action === 'account' || $action === 'password';
if (!$logged) {
  if ($isApi) json_out(['error' => 'Session expirée, reconnectez-vous.'], 401);
  login_page();
}

if ($action === 'account') {
  json_out(['user' => $USER, 'canChange' => $CFG_PATH !== null && is_writable($CFG_PATH), 'changedAt' => $cfg['changed_at'] ?? null, 'minLength' => MIN_LEN]);
}

if ($action === 'password') {
  if ($method !== 'POST') json_out(['error' => 'Méthode non autorisée'], 405);
  $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
  $host = $_SERVER['HTTP_HOST'] ?? '';
  if ($origin !== '' && parse_url($origin, PHP_URL_HOST) . (parse_url($origin, PHP_URL_PORT) ? ':' . parse_url($origin, PHP_URL_PORT) : '') !== $host) json_out(['error' => 'Origine refusée'], 403);
  if ($CFG_PATH === null || !is_writable($CFG_PATH)) json_out(['error' => "Changement impossible : le fichier de configuration n'est pas modifiable par le serveur. Remplacez-le (node tools/hash-password.mjs --php)."], 501);
  $body = json_decode((string)file_get_contents('php://input'), true);
  if (!is_array($body)) json_out(['error' => 'Requête invalide'], 400);
  $current = (string)($body['current'] ?? '');
  $next = (string)($body['next'] ?? '');
  if (!check_pass($current, $H)) { sleep(1); json_out(['error' => 'Mot de passe actuel incorrect.'], 400); }
  if ((function_exists('mb_strlen') ? mb_strlen($next, 'UTF-8') : strlen($next)) < MIN_LEN) json_out(['error' => 'Le nouveau mot de passe doit faire au moins ' . MIN_LEN . ' caractères.'], 400);
  if ($next === $current) json_out(['error' => "Le nouveau mot de passe est identique à l'actuel."], 400);
  $salt = bin2hex(random_bytes(16));
  $hash = hash_pbkdf2('sha256', $next, $salt, MAX_ITER, 64);
  $cfg['user'] = $USER;
  $cfg['pass_hash'] = 'pbkdf2-sha256$' . MAX_ITER . '$' . $salt . '$' . $hash;
  $cfg['changed_at'] = gmdate('c');
  $php = "<?php\n// Energy Car admin login. Username + HASHED password (the real password is stored nowhere). Keep this file private.\nreturn " . var_export($cfg, true) . ";\n";
  if (file_put_contents($CFG_PATH, $php, LOCK_EX) === false) json_out(['error' => "Impossible d'enregistrer le fichier de configuration."], 500);
  if (function_exists('opcache_invalidate')) @opcache_invalidate($CFG_PATH, true);
  $_SESSION['pv'] = substr(hash('sha256', $salt . $hash), 0, 16);
  session_regenerate_id(true);
  json_out(['ok' => true, 'changedAt' => $cfg['changed_at']]);
}

// logged in: serve the admin page or its script
no_cache();
if (($_GET['asset'] ?? '') === 'js') {
  header('Content-Type: text/javascript; charset=utf-8');
  readfile(__DIR__ . '/assets/js/admin.js');
  exit;
}
header('Content-Type: text/html; charset=utf-8');
readfile(__DIR__ . '/admin.html');
