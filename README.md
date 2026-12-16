# Energy Car: website

A light **100 % static** site (HTML, CSS and JavaScript): no framework, no server code, no database, and no secrets in the hosting settings. It runs on **any** static host, at the domain root or in a sub-folder: GitHub Pages, Netlify, Cloudflare Pages (drag-and-drop works), Vercel, cPanel/Apache, nginx, S3…

## Pages
| URL | What it does |
|---|---|
| `/` | **Landing page (teaser):** photo collage and floating card with quick booking (place, dates and times), a car switcher (City car / Sedan / SUV / 9 seats), image cards, a price-drop chart, the Google rating and a final call to action |
| `/flotte/` | All cars, with filters. Booking bar with dates and times, the total per car, and a booking panel with **extras** (GPS, additional driver, baby seat) that sends to WhatsApp or email. Accepts `?pick=&drop=&start=&st=&end=&et=`, `?cat=eco` and `?car=tucson`. |
| `/tarifs/` | Full price grid (in the visitor's currency), extras and FAQ |
| `/contact/` | Delivery points, contact details, hours and map |
| `/admin/` | Management page, **locked with a username and password** (the page is encrypted) |

Each page is a folder with an `index.html`, and every link is relative. That is why the same files work everywhere, including a GitHub Pages project site such as `user.github.io/energy-rentacar/`.

Every page has a **language switch (FR / EN / عربي, Arabic shown right-to-left)** and a **currency switch (€ / DT / $)**. Both choices are remembered on the visitor's device.

## Folder layout
```
energy-rentacar/
├─ docs/                     ← the website: publish THIS folder, as is (named docs/ for GitHub Pages)
│  ├─ index.html, flotte/, tarifs/, contact/   ← public pages (made by tools/build_pages.py)
│  ├─ admin/index.html       ← the admin, ENCRYPTED (made by tools/lock-admin.mjs)
│  ├─ 404.html               ← "page not found" + redirects old addresses (works on GitHub Pages)
│  ├─ assets/css/styles.css
│  ├─ assets/js/data.js      ← ALL content: cars, prices, extras, points, texts FR/EN/AR, rates
│  ├─ assets/js/i18n.js      ← interface translations FR / EN / AR
│  ├─ assets/js/app.js       ← site logic
│  ├─ assets/img/fleet/      ← car cut-outs (from energy-rentacar.com, upscaled)
│  ├─ assets/img/cars|places ← homepage photos (Wikimedia, plates blurred, see CREDITS.md)
│  ├─ _redirects, .htaccess  ← optional: server-side redirects of old addresses (Netlify/Cloudflare, Apache)
│  └─ .nojekyll              ← tells GitHub Pages to publish the files as they are
├─ admin-src/                ← SOURCE of the admin (admin.html, admin.js, lock.html). Not published.
├─ tools/lock-admin.mjs      ← encrypts the admin with a username + password → docs/admin/index.html
├─ tools/build_pages.py      ← regenerates the 4 public pages (shared header/footer)
├─ tools/dev-server.mjs      ← local preview (behaves like GitHub Pages)
├─ vercel.json               ← Vercel: publish docs/
└─ _archive/                 ← older server-side login versions (Cloudflare/Vercel/PHP), no longer used
```

## Run locally
```
cd energy-rentacar
node tools/dev-server.mjs                                  # http://localhost:8765/
BASE_PATH=energy-rentacar node tools/dev-server.mjs        # http://localhost:8765/energy-rentacar/  (like a GitHub Pages project site)
```
The admin is at `/admin/` (default login **admin / admin**, with a warning until it is changed). Opening the HTML files by double-click (`file://`) is not supported: use the local server.

## Before publishing: set the admin login
From the `energy-rentacar` folder:
```
node tools/lock-admin.mjs
```
Type a username and a password (at least 14 characters, typed twice). This rewrites `docs/admin/index.html`, encrypted with that login. You can also do it later from the admin itself: **Compte** tab → "Créer la nouvelle page admin" → replace `admin/index.html` on the host.

## Deploy (any one; nothing to configure)
- **GitHub Pages:** push this repository, then go to Settings → Pages → "Deploy from a branch" and choose your branch (e.g. `main`) with the **`/docs`** folder. It works at `user.github.io/repo/` or with a custom domain.
- **Netlify / Cloudflare Pages:** drag and drop the `docs/` folder, or connect the repository with `docs` as the output folder.
- **Vercel:** import the `energy-rentacar` folder. `vercel.json` already publishes `docs/`.
- **cPanel / FTP / any web server:** upload the **contents** of `docs/` into `public_html/`, including the hidden files `.htaccess` and `.nojekyll`.

Old energy-rentacar.com addresses (`prix-location-voiture-tunisie.php` and the others) redirect to the new pages everywhere: on the server where `_redirects` or `.htaccess` is supported, and otherwise in the browser through `404.html`.

**Once the final address is known:** set `SITE_URL` at the top of `tools/build_pages.py` (for example `https://www.energy-rentacar.com`) and run `python tools/build_pages.py`. WhatsApp and Facebook link previews then show a car photo. They need a full image address, so the tag is left out while `SITE_URL` is empty.

**The admin needs HTTPS** (or `http://localhost`): browsers only allow its decryption there. GitHub Pages, Netlify, Cloudflare, Vercel and cPanel with AutoSSL all use HTTPS. A bare S3 website endpoint (http only) needs CloudFront in front. Testing from a phone on the local network (`http://192.168.…`) opens the site but not the admin.

## Admin security (no server needed)
- **Encrypted page:** the whole admin (its HTML and script) is published only in encrypted form, using AES-256-GCM.
  - The key is derived from username + password with PBKDF2-SHA256 (310,000 rounds, random salt).
  - Without the right login the page cannot be read or used, even by someone who downloads the file.
  - The password is stored nowhere, not even hashed. Only the encrypted page exists.
- **Username:** capital letters and spaces around it don't matter. The **password** is case-sensitive.
- **Use a strong password** (14 characters or more, used nowhere else). Anyone can download the encrypted file and try passwords offline, so a long password is what keeps it safe.
- **The live site is protected by the host, not by the admin.** The admin only edits a draft in the browser and produces files to download (`data.js`, or a new `admin/index.html`). Nothing changes online until someone with access to the hosting (GitHub, FTP, Netlify…) uploads them.
- **Changing the password:** use the Compte tab (download the new `admin/index.html` and replace it on the host), or run `node tools/lock-admin.mjs` again.
- **Forgotten password:** run `node tools/lock-admin.mjs` again and replace `admin/index.html`.
- **HTTPS required for the admin:** browsers only allow decryption on `https://` or `localhost`. Every host listed above uses https.
- **After editing `admin-src/`:** run `node tools/lock-admin.mjs` again so the published admin includes the change.
- **Content-Security-Policy:** the public pages and the admin page each carry a Content-Security-Policy (as a `<meta>` tag, because GitHub Pages cannot send headers). Only the site's own scripts run, identified by hash for the inline ones, so text from `data.js` or an imported file can never run code. `tools/build_pages.py` and `tools/lock-admin.mjs` compute the hashes. Re-run them after editing the pages or `admin-src/`.
- **GitHub account = the site:** whoever can push to the repository controls the site, including the WhatsApp number. Turn on two-factor login, and keep any tokens or third-party Actions on the account read-only.

## Admin page (`/admin/`)
| Tab | What can be edited |
|---|---|
| Voitures | Show or hide, name, category, gearbox, seats, luggage, label, photo, order, duplicate, delete |
| Tarifs | Grid of every car × 5 rental lengths (in €), bulk ±%, "valid until" date. A warning appears if a longer rental costs more. |
| Options | Extras: name FR/EN/AR, price, currency (DT/€/$), per day or per rental, icon, visible |
| Livraison | Delivery points: code, name FR/EN/AR, type |
| Accueil | The 4 switcher tabs: car, tab name and sentence FR/EN/AR, big photo |
| Contact & horaires | WhatsApp, phones, emails, address, hours FR/EN/AR, Google rating and review count |
| Questions | FAQ in FR/EN/AR |
| Devises & réservation | Default currency, automatic daily rates on or off, manual rates (used as a fallback), booking hours, time step, default time, return grace period |
| Publier | Preview, download `data.js`, import, reset |
| Compte | New username and password: downloads a new locked `admin/index.html` to replace on the host |

How publishing works:
1. Changes are saved as a draft in the browser.
2. "Aperçu" shows the real site with the draft, visible only on that device.
3. "Télécharger data.js" produces the new file.
4. Replace `assets/js/data.js` on the host (GitHub, FTP, Netlify…), and the change is live.

## How prices are calculated
- **Days:** each started 24 hours between pick-up and return counts as one day, after a grace period (60 minutes by default). For example, 10 January 09:00 to 17 January 09:30 is 7 days.
- **Rate:** the price per day depends on the length (1–3, 4–7, 8–14, 15–30, 31+ days).
- **Currencies:** car prices are entered in EUR and extras in their own currency (the defaults are in DT). Everything is converted with the day's rate, fetched once every 12 hours from open.er-api.com, or with the manual rates if automatic rates are off or the service is unreachable.
- **Booking message:** the WhatsApp message lists the car, points, dates and times, number of days, extras and total, in the visitor's language and currency.

## Still to provide before launch
- [ ] 2027 prices (current ones end 31/12/2026)
- [ ] Rental conditions: deposit, age, insurance (FAQ texts marked "à confirmer")
- [ ] Gearbox for Polo 8, Transporter and Staria (marked "à confirmer")
- [ ] Ideally, sharper photos of their own cars in the same cut-out style. The current cut-outs come from their site and are upscaled 2× from about 285 px.
- [ ] Logo file (recreated in text for now)
