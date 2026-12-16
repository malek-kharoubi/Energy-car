"""Generates the 4 public pages (shared header/footer/drawer) into ../docs/.
Run: python tools/build_pages.py   — the output is plain static HTML (no build step needed to host it).

Every page lives in its own folder (docs/flotte/index.html → /flotte/) and every link is RELATIVE,
so the site works on any static host, at the domain root or in a sub-folder (GitHub Pages project sites)."""
import base64
import hashlib
import re
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent / "docs"
# Full public address of the site, e.g. "https://www.energy-rentacar.com" or "https://user.github.io/energy-rentacar".
# Needed only for link previews (WhatsApp, Facebook…), which require an absolute image URL. Empty = no preview image.
SITE_URL = ""
WA_SVG = '<svg viewBox="0 0 32 32" width="{s}" height="{s}" aria-hidden="true"><path fill="currentColor" d="M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3zm5.8 15.7c-.3-.2-1.9-.9-2.2-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7 0a8.7 8.7 0 0 1-2.6-1.6 9.6 9.6 0 0 1-1.8-2.2c-.2-.3 0-.5.1-.7l.5-.6.3-.5a.6.6 0 0 0 0-.5l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6a1.2 1.2 0 0 0-.9.4 3.7 3.7 0 0 0-1.1 2.7 6.4 6.4 0 0 0 1.3 3.4 14.6 14.6 0 0 0 5.6 5c.8.3 1.4.5 1.9.7a4.6 4.6 0 0 0 2.1.1 3.4 3.4 0 0 0 2.2-1.6 2.8 2.8 0 0 0 .2-1.6c-.1-.1-.3-.2-.6-.4z"/></svg>'


def head(title, desc, page, sub):
    # sub-pages: if a host serves /flotte without the final slash, add it (relative links need it)
    og_image = f'  <meta property="og:image" content="{SITE_URL.rstrip("/")}/assets/img/cars/tucson.jpg">\n' if SITE_URL else ""
    slash_js = 'var p=location.pathname.replace(/^\\/+/,"/");if(!/\\/$|\\.html$/.test(p))location.replace(p+"/"+location.search+location.hash)'  # "//x/…" never becomes an off-site URL
    slash = f"\n  <script>{slash_js}</script>" if sub else ""
    # Content-Security-Policy (as a <meta>: GitHub Pages cannot send headers). Only this site's own scripts run
    # (+ the inline trailing-slash script, allowed by its hash); data can never inject executable code.
    script_src = "'self'" + (f" 'sha256-{base64.b64encode(hashlib.sha256(slash_js.encode()).digest()).decode()}'" if sub else "")
    csp = ("default-src 'self'; script-src " + script_src + "; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
           "font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self' https://open.er-api.com; "
           "frame-src https://www.google.com https://maps.google.com; object-src 'none'; base-uri 'self'; form-action 'self'")
    return f"""<!DOCTYPE html>
<html lang="fr" dir="ltr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="{csp}">
  <meta name="referrer" content="strict-origin-when-cross-origin">{slash}
  <title>{title}</title>
  <meta name="description" content="{desc}">
  <meta property="og:title" content="{title}">
{og_image}  <meta name="theme-color" content="#f6f6f3">
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='16' fill='%2308b808'/%3E%3Ctext x='32' y='45' font-family='Arial Black,Arial' font-weight='900' font-size='36' text-anchor='middle' fill='white'%3EE%3C/text%3E%3C/svg%3E">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@500;600;700;900&family=Inter:wght@400;500;600;700&family=Noto+Sans+Arabic:wght@400;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/assets/css/styles.css">
</head>
<body data-page="{page}">
"""


def nav(current):
    def a(href, key, label, name):
        cur = ' aria-current="page"' if current == name else ""
        return f'<a href="{href}" data-i18n="{key}"{cur}>{label}</a>'
    links = (a("/flotte", "nav.cars", "Nos voitures", "fleet") + a("/tarifs", "nav.prices", "Tarifs", "prices")
             + a("/contact#livraison", "nav.delivery", "Livraison", "delivery") + a("/contact", "nav.contact", "Contact", "contact"))
    return f"""<header class="nav">
  <div class="nav__pill">
    <a href="/" class="logo" aria-label="Energy Car"><span class="logo__energy">ENERGY</span><span class="logo__car">car</span></a>
    <nav class="nav__links" aria-label="Navigation">{links}</nav>
    <div class="prefs">
      <div class="pick" data-pick="lang"></div>
      <div class="pick" data-pick="cur"></div>
    </div>
    <a class="nav__wa" data-wa target="_blank" rel="noopener" aria-label="WhatsApp">{WA_SVG.format(s=20)}</a>
    <a class="btn btn--blue btn--sm nav__book" href="/flotte" data-i18n="nav.book">Réserver</a>
    <button class="nav__burger" aria-label="Menu" aria-expanded="false"><span></span><span></span></button>
  </div>
  <div class="nav__mobile" hidden>{links}</div>
</header>
"""


FOOTER = f"""<footer class="footer">
  <div class="wrap footer__inner">
    <div class="footer__brand">
      <a href="/" class="logo"><span class="logo__energy">ENERGY</span><span class="logo__car">car</span></a>
      <p data-i18n="footer.about">Location de voiture en Tunisie depuis El Menzah 6. Livraison aux aéroports Tunis-Carthage, Enfidha, Monastir, à Hammamet et au port de La Goulette.</p>
    </div>
    <div class="footer__cols">
      <div><h4 data-i18n="footer.rent">Location</h4><a href="/flotte" data-i18n="nav.cars">Nos voitures</a><a href="/tarifs" data-i18n="nav.prices">Tarifs</a><a href="/contact#livraison" data-i18n="footer.points">Points de livraison</a></div>
      <div><h4 data-i18n="footer.help">Aide</h4><a href="/tarifs#faq" data-i18n="footer.faq">Questions fréquentes</a><a href="/contact" data-i18n="nav.contact">Contact</a><a data-wa target="_blank" rel="noopener">WhatsApp</a></div>
    </div>
  </div>
  <div class="wrap footer__bottom"><span>© <span data-year></span> Energy-RentaCar</span><a href="/assets/img/CREDITS.md" data-i18n="footer.credits">Crédits photos</a></div>
</footer>

<a class="wa-float" data-wa target="_blank" rel="noopener" aria-label="WhatsApp">{WA_SVG.format(s=26)}</a>
"""

SCRIPTS = """<script src="/assets/js/i18n.js"></script>
<script src="/assets/js/data.js"></script>
<script src="/assets/js/app.js"></script>
</body>
</html>
"""


def when(prefix, label_key, label):
    """date + time in one field"""
    return f"""<div class="field field--when"><label for="{prefix}Date" data-i18n="{label_key}">{label}</label>
          <div class="when"><input type="date" id="{prefix}Date"><select id="{prefix}Time" aria-label="Heure"></select></div></div>"""


DRAWER = f"""<div class="drawer" id="drawer" hidden>
  <div class="drawer__backdrop" data-close></div>
  <div class="drawer__panel" role="dialog" aria-modal="true" aria-labelledby="drawerTitle">
    <button class="drawer__close" data-close data-i18n-attr="aria-label:close" aria-label="Fermer">×</button>
    <div class="drawer__car" id="drawerCar"></div>
    <h3 id="drawerTitle" class="drawer__title"></h3>
    <p class="drawer__meta" id="drawerMeta"></p>
    <div class="drawer__form">
      <div class="field"><label for="dPick" data-i18n="f.pick">Départ</label><select id="dPick"></select></div>
      <div class="field"><label for="dDrop" data-i18n="f.drop">Retour</label><select id="dDrop"></select></div>
      {when("dStart", "f.from", "Du")}
      {when("dEnd", "f.to", "Au")}
    </div>
    <div class="opts" id="drawerOpts"></div>
    <div class="field"><label for="dName" data-i18n="drawer.name">Votre nom</label><input type="text" id="dName" data-i18n-attr="placeholder:drawer.namePh" placeholder="Nom et prénom"></div>
    <div class="drawer__total" id="drawerTotal"></div>
    <a class="btn btn--green btn--lg btn--block" id="drawerWa" target="_blank" rel="noopener" data-i18n="drawer.wa">Envoyer la demande sur WhatsApp</a>
    <a class="drawer__mail" id="drawerMail" data-i18n="drawer.mail">ou par e-mail</a>
    <p class="drawer__note" data-i18n="drawer.note">Aucun paiement en ligne. L'agence confirme la disponibilité par WhatsApp.</p>
  </div>
</div>
"""

HOME = f"""<main>
  <section class="hero">
    <div class="collage collage--top" id="collageTop"><div class="collage__track"></div></div>
    <div class="hero__card">
      <p class="kicker"><span data-i18n="home.kicker">Energy Car · Location de voiture en Tunisie</span></p>
      <h1 class="h-xl" data-i18n-html="home.title">Votre voiture vous <span class="g">attend</span> à l'aéroport.</h1>
      <p class="lead" data-i18n="home.lead">Atterrissez à Tunis, Enfidha ou Monastir : une voiture récente vous est livrée à l'arrivée. Vous payez à la remise des clés.</p>
      <form class="quick" id="quick">
        <div class="field quick__pick"><label for="qPick" data-i18n="f.pickup">Lieu de départ</label><select id="qPick"></select></div>
        {when("qStart", "f.from", "Du")}
        {when("qEnd", "f.to", "Au")}
        <button class="btn btn--blue" type="submit"><span data-i18n="home.cta">Voir les voitures disponibles</span> <span class="arrow">→</span></button>
      </form>
      <div class="trust"><span><span class="star">★</span> <span id="trustReviews"></span></span><span id="trustCars"></span><span id="trustFrom"></span></div>
    </div>
    <div class="collage collage--bottom" id="collageBottom"><div class="collage__track"></div></div>
    <div class="scroll-hint"><span></span></div>
  </section>

  <section class="band band--white" id="choisir">
    <div class="wrap">
      <div class="band__head reveal">
        <h2 class="h-lg" data-i18n-html="home.s1.title">Une voiture pour<br>chaque <span class="b">voyage</span>.</h2>
        <p class="lead" data-i18n="home.s1.lead">De la citadine automatique au van 9 places. Toutes nos voitures ont en moyenne 6 mois.</p>
      </div>
      <div class="switch__tabs" role="tablist" id="switchTabs"></div>
      <div class="switch__stage">
        <div class="switch__photo" id="switchPhoto"><span class="chip" id="switchChip"></span></div>
        <div class="switch__info">
          <div class="switch__fade" id="switchText"><div class="switch__cat" id="switchCat"></div><h3 class="switch__name" id="switchName"></h3><p class="switch__tagline" id="switchTag"></p></div>
          <div class="specs switch__fade" id="switchSpecs"></div>
          <div class="switch__price switch__fade" id="switchPrice"></div>
          <div class="switch__cta"><a class="btn btn--blue" id="switchBook" data-i18n="book">Réserver</a><a class="btn btn--neutral" id="switchMore"></a></div>
          <div class="switch__more"><span data-i18n="switch.fleet">Toute la flotte :</span> <a class="link" href="/flotte"><span id="switchFleet"></span> <span class="arrow">→</span></a></div>
        </div>
      </div>
    </div>
  </section>

  <section class="band">
    <div class="wrap">
      <div class="band__head reveal">
        <h2 class="h-lg" data-i18n-html="home.s2.title">Atterrissez.<br><span class="g">Démarrez.</span></h2>
        <p class="lead" data-i18n="home.s2.lead">On vous livre la voiture là où vous arrivez. Retour possible dans un autre point.</p>
      </div>
      <div class="features">
        <a class="feature reveal" href="/contact#livraison"><div class="feature__img"><img src="/assets/img/places/aeroport-tunis.jpg" alt="" loading="lazy"><span class="badge">TUN · NBE · MIR</span></div><h3 data-i18n="feat1.t">Livrée à l'aéroport</h3><p data-i18n="feat1.p">Tunis-Carthage, Enfidha-Hammamet et Monastir. Aussi à Hammamet et au port de La Goulette.</p></a>
        <a class="feature reveal" href="/flotte"><div class="feature__img"><img src="/assets/img/places/tozeur.jpg" alt="" loading="lazy"><span class="badge" data-i18n="feat2.badge">Nord → Sud</span></div><h3 data-i18n="feat2.t">Des voitures de 6 mois</h3><p data-i18n="feat2.p">Entretien et contrôle avant chaque livraison.</p></a>
        <a class="feature reveal" href="/tarifs"><div class="feature__img"><img src="/assets/img/places/sidi-bou-said.jpg" alt="" loading="lazy"><span class="badge" data-i18n="feat3.badge">0 € en ligne</span></div><h3 data-i18n="feat3.t">Payez à la remise des clés</h3><p data-i18n="feat3.p">Réservez en une minute sur WhatsApp.</p></a>
      </div>
    </div>
  </section>

  <section class="band band--white">
    <div class="wrap drop">
      <div class="reveal">
        <h2 class="h-lg" data-i18n-html="home.s3.title">Plus vous <span class="b">restez</span>,<br>moins vous payez.</h2>
        <p class="lead" style="margin-top:18px" data-i18n="home.s3.lead">Le prix par jour baisse automatiquement à 4, 8, 15 et 31 jours.</p>
        <p style="margin-top:26px"><a class="btn btn--ink" href="/tarifs"><span data-i18n="home.s3.cta">Voir tous les tarifs</span> <span class="arrow">→</span></a></p>
      </div>
      <div class="bars reveal" id="bars"></div>
    </div>
  </section>

  <section class="band">
    <div class="wrap" style="display:grid;gap:20px">
      <div class="rating reveal">
        <div class="rating__num" id="ratingNum">4,6</div>
        <div><div class="rating__stars">★★★★★</div><p id="ratingText"></p></div>
        <a class="btn btn--ghost" id="reviewsLink" target="_blank" rel="noopener"><span data-i18n="rating.cta">Lire les avis</span> <span class="arrow">→</span></a>
      </div>
      <div class="cta-final reveal">
        <h2 class="h-lg" data-i18n-html="cta.title">Prêt à <span class="g">partir</span> ?<br>On s'occupe du reste.</h2>
        <div class="cta-final__btns"><a class="btn btn--green btn--lg" data-wa target="_blank" rel="noopener" data-i18n="cta.wa">Écrire sur WhatsApp</a><a class="btn btn--blue btn--lg" href="/flotte" data-i18n="cta.choose">Choisir ma voiture</a></div>
      </div>
    </div>
  </section>
</main>
"""

FLEET = f"""<main>
  <section class="page-head">
    <div class="wrap">
      <p class="kicker"><span id="fleetKicker"></span></p>
      <h1 class="h-xl" data-i18n-html="fleet.title">Choisissez votre <span class="b">voiture</span>.</h1>
      <p class="lead" data-i18n="fleet.lead">Indiquez vos dates et heures : chaque voiture affiche le prix total de votre location.</p>
      <form class="booking" id="reserver" autocomplete="off">
        <div class="field"><label for="bPick" data-i18n="f.pick">Départ</label><select id="bPick"></select></div>
        <div class="field"><label for="bDrop" data-i18n="f.drop">Retour</label><select id="bDrop"></select></div>
        {when("bStart", "f.from", "Du")}
        {when("bEnd", "f.to", "Au")}
        <button class="btn btn--blue booking__go" type="submit"><span data-i18n="fleet.calc">Calculer</span> <span class="arrow">→</span></button>
      </form>
      <p class="booking__summary" id="bSummary"></p>
    </div>
  </section>
  <section id="flotte"><div class="wrap"><div class="filters" role="tablist" id="filters"></div><div class="fleet__grid" id="fleetGrid"></div></div></section>
</main>
"""

PRICES = """<main>
  <section class="page-head">
    <div class="wrap">
      <p class="kicker"><span id="pricesKicker"></span></p>
      <h1 class="h-xl" data-i18n-html="prices.title">Des prix qui <span class="g">baissent</span><br>avec la durée.</h1>
      <p class="lead" data-i18n="prices.lead">Prix par jour. Paiement à l'agence ou à la livraison, aucun paiement en ligne.</p>
    </div>
  </section>
  <section><div class="wrap">
    <div class="table-wrap reveal"><table class="price-table" id="priceTable"></table></div>
    <p class="rate-note" id="rateNote"></p>
    <p style="margin-top:20px"><a class="btn btn--blue" href="/flotte"><span data-i18n="prices.cta">Calculer le prix de ma location</span> <span class="arrow">→</span></a></p>
  </div></section>
  <section class="band" id="options"><div class="wrap">
    <div class="band__head"><h2 class="h-lg" data-i18n="prices.options">Options</h2><p class="lead" data-i18n="prices.optionsLead">À ajouter à votre réservation.</p></div>
    <div class="opt-cards" id="optCards"></div>
  </div></section>
  <section class="band faq" id="faq"><div class="wrap faq__inner"><h2 class="h-lg" data-i18n="faq.title">Questions</h2><div id="faqList"></div></div></section>
</main>
"""

CONTACT = """<main>
  <section class="page-head" id="livraison">
    <div class="wrap">
      <p class="kicker"><span id="contactKicker"></span></p>
      <h1 class="h-xl" data-i18n-html="contact.title">On vous <span class="g">livre</span>,<br>là où vous arrivez.</h1>
      <p class="lead" data-i18n="contact.lead">Votre voiture vous attend à l'aéroport, au port ou à l'hôtel. Retour possible dans un autre point.</p>
    </div>
  </section>
  <section><div class="wrap"><div class="points" id="points"></div></div></section>
  <section class="band" id="contact"><div class="wrap contact__grid">
    <div>
      <h2 class="h-lg" data-i18n-html="contact.h2">Parlons-<span class="b">en</span>.</h2>
      <p style="margin-top:24px"><a class="btn btn--green btn--lg" data-wa target="_blank" rel="noopener" data-i18n="cta.wa">Écrire sur WhatsApp</a></p>
      <ul class="contact__list" id="contactList"></ul>
    </div>
    <div class="contact__map"><iframe id="mapFrame" title="Energy Car — Google Maps" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
  </div></section>
</main>
"""

PAGES = {
    "": ("Energy Car — Location de voiture en Tunisie, livrée à l'aéroport",
                   "Location de voiture en Tunisie : voitures récentes livrées aux aéroports Tunis-Carthage, Enfidha, Monastir, à Hammamet et au port de La Goulette. Réservation WhatsApp, paiement à la remise des clés.",
                   "home", "home", HOME, ""),
    "flotte": ("Nos voitures — Energy Car", "Les 28 voitures Energy Car : citadines, berlines, SUV et vans 9 places. Prix dégressifs, options, livraison aux aéroports.",
                    "flotte", "fleet", FLEET, DRAWER),
    "tarifs": ("Tarifs — Energy Car", "Grille tarifaire Energy Car par durée, en euros, dinars ou dollars, et options (GPS, conducteur supplémentaire, siège bébé).",
                    "tarifs", "prices", PRICES, ""),
    "contact": ("Contact et livraison — Energy Car", "Agence Energy Car à El Menzah 6, Tunis. Livraison aux aéroports Tunis-Carthage, Enfidha, Monastir, à Hammamet et au port de La Goulette.",
                     "contact", "contact", CONTACT, ""),
}

PAGE_DIRS = {"flotte", "tarifs", "contact", "admin"}


def relative(html, prefix):
    """/assets/x → {prefix}assets/x · /flotte → {prefix}flotte/ · /contact#livraison → {prefix}contact/#livraison · / → {prefix or ./}"""
    def fix(m):
        attr, path = m.group(1), m.group(2)
        if path == "":
            return f'{attr}="{prefix or "./"}"'
        name, rest = re.match(r"([^?#]*)(.*)", path).groups()
        if name in PAGE_DIRS:
            return f'{attr}="{prefix}{name}/{rest}"'
        return f'{attr}="{prefix}{path}"'
    return re.sub(r'\b(href|src|content)="/(?!/)([^"]*)"', fix, html)


for folder, (title, desc, page, current, main, extra) in PAGES.items():
    html = head(title, desc, page, bool(folder)) + "\n" + nav(current) + "\n" + main + "\n" + FOOTER + extra + "\n" + SCRIPTS
    html = relative(html, "../" if folder else "")
    out = SITE / folder / "index.html" if folder else SITE / "index.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(html, encoding="utf-8", newline="\n")
    print("wrote", out.relative_to(SITE).as_posix())
