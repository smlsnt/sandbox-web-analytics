#!/usr/bin/env python3
"""
Générateur de faux trafic pour la sandbox Épure Lab (GTM-WWRR5PV4 / G-R34942WYMQ).

Principe : un vrai navigateur (Chromium via Playwright) parcourt le site déployé.
GTM se charge et GA4 reçoit les hits exactement comme pour un humain.
Chaque session = un nouveau contexte navigateur = un nouveau cookie _ga = un nouvel utilisateur
(sauf les "utilisateurs connus", qui réutilisent un état sauvegardé).

Usage :
    python fake_traffic.py --sessions 3 --headed --slow 300            # test visuel
    python fake_traffic.py --sessions 3 --headed --scenario achat      # forcer un parcours
    python fake_traffic.py --sessions 50                               # production de trafic
"""

import argparse
import random
import re
import time
from pathlib import Path
from urllib.parse import urlencode

from playwright.sync_api import sync_playwright

BASE_URL = "https://smlsnt.github.io/sandbox-web-analytics/"

# ---------------------------------------------------------------------------
# 1. PARAMÈTRES DU MIX DE TRAFIC (à ajuster librement)
# ---------------------------------------------------------------------------

# (poids, paramètres UTM, referer)
SOURCES = [
    (30, {}, "https://www.google.com/"),                                        # organic
    (25, {}, None),                                                             # direct
    (15, {"utm_source": "newsletter", "utm_medium": "email",
          "utm_campaign": "noel_2026"}, None),
    (12, {"utm_source": "instagram", "utm_medium": "paid_social",
          "utm_campaign": "skincare_hiver"}, None),
    (10, {"utm_source": "google", "utm_medium": "cpc",
          "utm_campaign": "brand_epure"}, None),
    (8, {}, "https://chatgpt.com/"),                                            # referral IA
]

# Scénarios de parcours (poids)
SCENARIOS = [
    (35, "rebond"),            # 1 page, < 10 s : session non engagée
    (30, "navigation"),        # catégories, recherche, fiches
    (15, "abandon_panier"),    # ajout + vue panier
    (8, "abandon_checkout"),   # begin_checkout sans achat
    (12, "achat"),             # tunnel complet jusqu'à purchase
]

LANDINGS = [(60, "index.html"), (25, "catalogue.html"), (15, "produit")]
PRODUCT_IDS = [f"p{i:02d}" for i in range(1, 21) if i != 5]   # p05 = rupture
SEARCH_TERMS = ["creme", "serum", "parfum", "mascara", "huile", "vitamine",
                "hydratant", "rouge a levres", "gommage", "xyz"]

MOBILE_SHARE = 0.45
RETURNING_SHARE = 0.25          # part de sessions jouées par un utilisateur déjà vu
STATE_DIR = Path("ga_states")   # états navigateur (cookies + localStorage) des utilisateurs connus
MAX_STATES = 30

DESKTOP_UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
              "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36")

# ---------------------------------------------------------------------------
# 2. SÉLECTEURS (CSS d'abord, libellé en secours). À ajuster si un champ n'est pas trouvé.
# ---------------------------------------------------------------------------

CHECKOUT_FIELDS = {
    "prenom": ('input[autocomplete="given-name"], input[name*="prenom" i], input[id*="prenom" i], input[name*="firstname" i]',
               r"^\s*Pr[ée]nom", "Camille"),
    "nom": ('input[autocomplete="family-name"], input[name="nom" i], input[id="nom" i], input[name*="lastname" i]',
            r"^\s*Nom\b", "Martin"),
    "email": ('input[type="email"]', r"mail", "test.sandbox@example.com"),
    "tel": ('input[type="tel"]', r"T[ée]l[ée]phone", "0601020304"),
    "adresse": ('input[autocomplete="street-address"], input[autocomplete="address-line1"], input[name*="adresse" i], input[id*="adresse" i]',
                r"^\s*Adresse(?!.*mail)", "10 rue de Test"),
    "cp": ('input[autocomplete="postal-code"], input[name*="postal" i], input[id*="postal" i], input[name="cp" i], input[id="cp" i]',
           r"Code postal", "75008"),
    "ville": ('input[autocomplete="address-level2"], input[name*="ville" i], input[id*="ville" i]',
              r"^\s*Ville", "Paris"),
}

# ---------------------------------------------------------------------------
# 3. OUTILS
# ---------------------------------------------------------------------------

def wchoice(items):
    """Tirage pondéré sur une liste de tuples (poids, ...)."""
    total = sum(i[0] for i in items)
    r = random.uniform(0, total)
    for item in items:
        r -= item[0]
        if r <= 0:
            return item
    return items[-1]


def pause(a=2.0, b=6.0):
    time.sleep(random.uniform(a, b))


def settle(page):
    """Attend que la page et GTM aient fini leurs envois."""
    try:
        page.wait_for_load_state("networkidle", timeout=8000)
    except Exception:
        pass


def scroll(page, depth=1.0):
    """Défilement progressif (déclenche le scroll 90% de la mesure améliorée si depth=1)."""
    steps = random.randint(3, 6)
    for i in range(1, steps + 1):
        page.evaluate("d => window.scrollTo(0, document.body.scrollHeight * d)", depth * i / steps)
        time.sleep(random.uniform(0.4, 1.2))


def click_and_wait(page, locator, label=""):
    """Clic réel ; si un élément fixe ou un effet de survol bloque la cible,
    repli sur un clic JS (el.click()) : les listeners du site (select_item) et la navigation
    sont déclenchés de la même façon."""
    href = locator.get_attribute("href") or ""
    print(f"      . clic {label} {href}".rstrip())
    locator.scroll_into_view_if_needed(timeout=5000)
    try:
        locator.click(timeout=8000)
    except Exception as e:
        lines = str(e).splitlines()
        cause = next((l.strip() for l in lines if "intercepts pointer events" in l
                      or "not stable" in l or "not visible" in l), lines[0][:80])
        print(f"      ! clic réel impossible : {cause[:160]} -> repli en clic JS")
        locator.evaluate("el => el.click()")
    page.wait_for_load_state("load")
    settle(page)


def click_random(page, css):
    links = page.locator(css)
    n = links.count()
    visibles = [i for i in range(n) if links.nth(i).is_visible()]
    if not visibles:
        return False
    click_and_wait(page, links.nth(random.choice(visibles)))
    return True


def fill_field(page, css, label_re, value):
    loc = page.locator(css)
    if loc.count() == 0:
        loc = page.get_by_label(re.compile(label_re, re.I))
    if loc.count() == 0:
        print(f"      ! champ introuvable ({label_re}) : ajuster CHECKOUT_FIELDS")
        return False
    loc.first.fill(value)
    time.sleep(random.uniform(0.2, 0.8))
    return True


def try_check(page, label_re):
    loc = page.get_by_label(re.compile(label_re, re.I))
    if loc.count():
        try:
            loc.first.check(timeout=5000)
        except Exception:
            loc.first.evaluate("el => el.click()")
        time.sleep(0.5)
        return True
    print(f"      ! option introuvable ({label_re})")
    return False

# ---------------------------------------------------------------------------
# 4. BRIQUES DE PARCOURS
# ---------------------------------------------------------------------------

def go_category(page):
    return click_random(page, 'a[href*="catalogue.html?cat="]')


def open_product(page):
    """Clic sur un produit d'une liste (déclenche select_item)."""
    return click_random(page, 'a[data-select-item]')


def do_search(page):
    box = page.locator('header input[type="search"], header input[name="q"], input[type="search"]')
    if box.count() == 0 or not box.first.is_visible():
        return False
    term = random.choice(SEARCH_TERMS)
    print(f"      . recherche « {term} »")
    box.first.click()
    box.first.type(term, delay=random.randint(60, 160))
    box.first.press("Enter")
    page.wait_for_load_state("load")
    settle(page)
    return True


def browse_step(page):
    action = random.choice(["categorie", "recherche", "produit"])
    if action == "categorie":
        go_category(page)
        pause(2, 5)
        scroll(page, random.uniform(0.4, 1.0))
    elif action == "recherche":
        do_search(page)
        pause(2, 4)
    if random.random() < 0.8:
        open_product(page)
        pause(4, 10)
        scroll(page, random.uniform(0.5, 1.0))


def ensure_product_page(page):
    if "produit.html" not in page.url:
        if not open_product(page):
            page.goto(BASE_URL + "catalogue.html")
            settle(page)
            open_product(page)
        pause(3, 8)


def add_to_cart(page):
    """Ajoute le produit courant. Si rupture, essaie un produit similaire."""
    for _ in range(3):
        ensure_product_page(page)
        btn = page.get_by_role("button", name=re.compile(r"Ajouter au panier", re.I))
        if btn.count() and btn.first.is_enabled():
            print("      . ajout au panier")
            btn.first.click()
            pause(1.5, 3)
            return True
        open_product(page)
    print("      ! ajout au panier impossible")
    return False


def go_cart(page):
    click_and_wait(page, page.locator('a[href*="panier.html"]').first, "panier")
    pause(3, 7)
    # De temps en temps, suppression d'une ligne (remove_from_cart)
    remove = page.get_by_role("button", name=re.compile(r"Supprimer", re.I))
    if remove.count() >= 2 and random.random() < 0.2:
        print("      . suppression d'une ligne")
        remove.first.click()
        pause(1, 3)


def start_checkout(page):
    cta = page.get_by_role("link", name=re.compile(r"Passer commande", re.I)).or_(
        page.get_by_role("button", name=re.compile(r"Passer commande", re.I)))
    click_and_wait(page, cta.first, "passer commande")
    pause(3, 6)


def fill_checkout(page, partial=False):
    keys = list(CHECKOUT_FIELDS)
    if partial:
        keys = keys[:random.randint(1, 4)]
    for k in keys:
        css, label_re, value = CHECKOUT_FIELDS[k]
        fill_field(page, css, label_re, value)


def complete_purchase(page):
    fill_checkout(page)
    if random.random() < 0.35:
        try_check(page, r"Express")
    payment = random.choices(["carte", "livraison", "bon"], weights=[70, 20, 10])[0]
    print(f"      . paiement : {payment}")
    if payment == "carte":
        try_check(page, r"Carte bancaire")           # champs carte laissés pré-remplis
    elif payment == "livraison":
        try_check(page, r"Paiement à la livraison")
    else:
        if try_check(page, r"Bon d.achat"):
            code = page.locator('input[name*="coupon" i], input[id*="coupon" i], input[id*="bon" i], input[name*="code" i]')
            if code.count():
                code.first.fill("TEST10")
                apply_btn = page.get_by_role("button", name=re.compile(r"Appliquer", re.I))
                if apply_btn.count():
                    apply_btn.first.click()
                    pause(1, 2)
    pause(2, 4)
    page.get_by_role("button", name=re.compile(r"Valider la commande", re.I)).first.click()
    try:
        page.wait_for_url(re.compile(r"confirmation\.html"), timeout=15000)
    except Exception:
        print("      ! pas de redirection vers confirmation : vérifier les champs du formulaire")
        return False
    settle(page)
    pause(4, 8)
    return True

# ---------------------------------------------------------------------------
# 5. SESSION
# ---------------------------------------------------------------------------

def landing_url(utm):
    kind = wchoice(LANDINGS)[1]
    params = dict(utm)
    if kind == "produit":
        params = {"id": random.choice(PRODUCT_IDS), **params}
        path = "produit.html"
    else:
        path = kind
    return BASE_URL + path + (("?" + urlencode(params)) if params else "")


def run_session(browser, p, idx, forced_scenario=None):
    mobile = random.random() < MOBILE_SHARE
    ctx_args = {"locale": "fr-FR", "timezone_id": "Europe/Paris"}
    if mobile:
        ctx_args.update(p.devices[random.choice(["iPhone 13", "Pixel 7", "iPhone 14 Pro Max"])])
    else:
        ctx_args.update(viewport=random.choice([{"width": 1440, "height": 900},
                                                {"width": 1920, "height": 1080},
                                                {"width": 1366, "height": 768}]),
                        user_agent=DESKTOP_UA)

    STATE_DIR.mkdir(exist_ok=True)
    states = list(STATE_DIR.glob("*.json"))
    returning = bool(states) and random.random() < RETURNING_SHARE
    if returning:
        ctx_args["storage_state"] = str(random.choice(states))

    _, utm, referer = wchoice(SOURCES)
    scenario = forced_scenario or wchoice(SCENARIOS)[1]
    url = landing_url(utm)
    src = utm.get("utm_source") or (referer.split("/")[2] if referer else "direct")
    print(f"[{idx}] {'mobile' if mobile else 'desktop'} | {'connu' if returning else 'nouveau'} "
          f"| {src} | {scenario} | {url.replace(BASE_URL, '')}")

    context = browser.new_context(**ctx_args)
    page = context.new_page()
    page.set_default_timeout(15000)
    result = "ok"
    try:
        page.goto(url, referer=referer) if referer else page.goto(url)
        settle(page)

        if scenario == "rebond":
            pause(2, 7)
        else:
            pause(3, 8)
            scroll(page, random.uniform(0.5, 1.0))
            n_steps = random.randint(1, 3) if scenario == "navigation" else random.randint(0, 2)
            for _ in range(n_steps):
                browse_step(page)

            if scenario in ("abandon_panier", "abandon_checkout", "achat"):
                added = add_to_cart(page)
                if added and random.random() < 0.4:       # 2e produit
                    browse_step(page)
                    add_to_cart(page)
                go_cart(page)
                if scenario in ("abandon_checkout", "achat"):
                    start_checkout(page)
                    if scenario == "abandon_checkout":
                        if random.random() < 0.5:
                            fill_checkout(page, partial=True)
                        pause(3, 10)
                    else:
                        result = "achat" if complete_purchase(page) else "échec achat"

        # Quitter la page proprement : déclenche pagehide, donc l'envoi du user_engagement final
        page.goto("about:blank")
        time.sleep(1.5)

        # Sauvegarde de quelques nouveaux utilisateurs pour les faire revenir plus tard
        if not returning and len(states) < MAX_STATES and random.random() < 0.4:
            context.storage_state(path=str(STATE_DIR / f"user_{int(time.time()*1000)}.json"))
    except Exception as e:
        result = f"erreur : {type(e).__name__} sur {page.url.replace(BASE_URL, '')}"
        Path("erreurs").mkdir(exist_ok=True)
        shot = Path("erreurs") / f"session_{idx}_{int(time.time())}"
        try:
            page.screenshot(path=f"{shot}.png", full_page=False)
        except Exception:
            pass
        shot.with_suffix(".txt").write_text(str(e))
        print("      détail :\n        " + "\n        ".join(str(e).splitlines()[:8]))
    finally:
        context.close()
    print(f"      -> {result}")
    return result


def main():
    ap = argparse.ArgumentParser(description="Faux trafic GA4 pour la sandbox Épure Lab")
    ap.add_argument("--sessions", type=int, default=20)
    ap.add_argument("--headed", action="store_true", help="affiche le navigateur")
    ap.add_argument("--slow", type=int, default=0, help="ralentit chaque action (ms), utile avec --headed")
    ap.add_argument("--seed", type=int, default=None, help="rend le tirage reproductible")
    ap.add_argument("--scenario", choices=[s[1] for s in SCENARIOS], default=None,
                    help="force un scénario pour toutes les sessions (tests)")
    args = ap.parse_args()
    if args.seed is not None:
        random.seed(args.seed)

    stats = {}
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=not args.headed, slow_mo=args.slow)
        for i in range(1, args.sessions + 1):
            r = run_session(browser, p, i, args.scenario)
            key = r if not r.startswith("erreur") else "erreur"
            stats[key] = stats.get(key, 0) + 1
            pause(1, 4)
        browser.close()
    print("\nBilan :", stats)


if __name__ == "__main__":
    main()
