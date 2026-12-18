"""
tools/generate_product_svgs.py
------------------------------------------------------------------
Génère les 20 visuels produits (SVG placeholders) dans assets/products/.
Outil de confort uniquement : les SVG générés sont déjà commités, le site
n'a besoin d'aucune étape de build. Relancer seulement si vous modifiez
noms, couleurs ou formes :  python3 tools/generate_product_svgs.py

Principe : fond teinté de la catégorie + forme évoquant le type de produit
(flacon compte-gouttes, pompe, tube, pot, rouge à lèvres, mascara, palette,
parfum, coffret...) + marque et nom du produit.
"""
from pathlib import Path
from xml.sax.saxutils import escape

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "products"

CATS = {
    "soin-visage": ("#3E7FA6", "#E3EEF5"),
    "maquillage": ("#B4677D", "#F6E8EC"),
    "corps-bain": ("#3F8A73", "#E1F0EA"),
    "parfums": ("#6D64AE", "#ECEAF7"),
}

# id, nom, marque, catégorie, forme
PRODUCTS = [
    ("p01", "Sérum Hydra-Concentré 3B", "Hydrélia Lab", "soin-visage", "dropper"),
    ("p02", "Crème Barrière Céramides", "Hydrélia Lab", "soin-visage", "jar"),
    ("p03", "Gel Nettoyant pH Neutre", "Hydrélia Lab", "soin-visage", "pump"),
    ("p04", "Masque Argile & Zinc", "Maison Ivéane", "soin-visage", "jar"),
    ("p05", "Contour des Yeux Caféine 5%", "Hydrélia Lab", "soin-visage", "tube"),
    ("p06", "Fond de Teint Seconde Peau", "Ombrine Paris", "maquillage", "bottle"),
    ("p07", "Mascara Volume Précis", "Ombrine Paris", "maquillage", "mascara"),
    ("p08", "Rouge à Lèvres Satin Nude", "Ombrine Paris", "maquillage", "lipstick"),
    ("p09", "Palette Fards Neutres x9", "Ombrine Paris", "maquillage", "palette"),
    ("p10", "Blush Poudre Rosé", "Maison Ivéane", "maquillage", "compact"),
    ("p11", "Lait Corps Hydratation 48h", "Sève & Sel", "corps-bain", "pump"),
    ("p12", "Gel Douche Surgras Neutre", "Sève & Sel", "corps-bain", "bottle"),
    ("p13", "Huile Sèche Corps & Cheveux", "Sève & Sel", "corps-bain", "dropper"),
    ("p14", "Gommage Sel Marin & Agrumes", "Sève & Sel", "corps-bain", "jar"),
    ("p15", "Crème Mains Réparatrice", "Hydrélia Lab", "corps-bain", "tube"),
    ("p16", "Eau de Parfum Lin Blanc", "Maison Ivéane", "parfums", "perfume"),
    ("p17", "Eau de Toilette Thé Vert", "Maison Ivéane", "parfums", "perfume"),
    ("p18", "Brume Parfumée Fleur de Coton", "Sève & Sel", "parfums", "spray"),
    ("p19", "Coffret Découverte Trio", "Maison Ivéane", "parfums", "box"),
    ("p20", "Format Voyage Lin Blanc", "Maison Ivéane", "parfums", "travel"),
]


def shape(kind, a):
    """Retourne le SVG de la forme, centrée autour de x=300, posée sur y≈400."""
    w = "#FFFFFF"
    s = f'stroke="{a}" stroke-width="4"'
    if kind == "dropper":
        return (f'<rect x="262" y="150" width="76" height="40" rx="10" fill="{a}"/>'
                f'<rect x="284" y="120" width="32" height="34" rx="14" fill="{a}" opacity=".7"/>'
                f'<rect x="240" y="188" width="120" height="212" rx="22" fill="{w}" {s}/>'
                f'<rect x="258" y="250" width="84" height="80" rx="6" fill="{a}" opacity=".15"/>')
    if kind == "pump":
        return (f'<path d="M300 118 h44 v14 h-30" fill="none" {s} stroke-linecap="round"/>'
                f'<rect x="292" y="118" width="16" height="48" fill="{a}"/>'
                f'<rect x="270" y="160" width="60" height="30" rx="6" fill="{a}"/>'
                f'<rect x="236" y="188" width="128" height="212" rx="26" fill="{w}" {s}/>'
                f'<rect x="254" y="250" width="92" height="86" rx="6" fill="{a}" opacity=".15"/>')
    if kind == "bottle":
        return (f'<rect x="272" y="140" width="56" height="50" rx="12" fill="{a}"/>'
                f'<rect x="240" y="188" width="120" height="212" rx="18" fill="{w}" {s}/>'
                f'<rect x="258" y="250" width="84" height="86" rx="6" fill="{a}" opacity=".15"/>')
    if kind == "jar":
        return (f'<rect x="200" y="250" width="200" height="46" rx="12" fill="{a}"/>'
                f'<rect x="210" y="294" width="180" height="106" rx="24" fill="{w}" {s}/>'
                f'<rect x="240" y="320" width="120" height="50" rx="6" fill="{a}" opacity=".15"/>')
    if kind == "tube":
        return (f'<path d="M244 140 h112 l-18 210 h-76 z" fill="{w}" {s} stroke-linejoin="round"/>'
                f'<rect x="244" y="128" width="112" height="16" rx="3" fill="{a}" opacity=".5"/>'
                f'<rect x="270" y="348" width="60" height="52" rx="8" fill="{a}"/>'
                f'<rect x="268" y="200" width="64" height="70" rx="5" fill="{a}" opacity=".15"/>')
    if kind == "lipstick":
        return (f'<path d="M276 210 v-52 q24 -40 48 -12 v64 z" fill="{a}"/>'
                f'<rect x="268" y="206" width="64" height="44" rx="4" fill="#D9D9D9" {s}/>'
                f'<rect x="256" y="248" width="88" height="152" rx="10" fill="{w}" {s}/>')
    if kind == "mascara":
        return (f'<rect x="282" y="120" width="36" height="130" rx="16" fill="{a}"/>'
                f'<rect x="276" y="244" width="48" height="12" fill="#D9D9D9"/>'
                f'<rect x="270" y="254" width="60" height="146" rx="20" fill="{w}" {s}/>')
    if kind == "palette":
        cells = ""
        tones = ["#EAD7C9", "#D9BBA6", "#C49A80", "#E6CFC6", "#B98A78", "#9C7360", "#CDB9AE", "#8C6B5E", "#6E5247"]
        for i, t in enumerate(tones):
            cx = 225 + (i % 3) * 75
            cy = 225 + (i // 3) * 62
            cells += f'<rect x="{cx-30}" y="{cy-24}" width="60" height="48" rx="8" fill="{t}"/>'
        return (f'<rect x="170" y="180" width="260" height="220" rx="18" fill="{w}" {s}/>' + cells)
    if kind == "compact":
        return (f'<circle cx="300" cy="290" r="110" fill="{w}" {s}/>'
                f'<circle cx="300" cy="290" r="78" fill="{a}" opacity=".35"/>'
                f'<circle cx="300" cy="290" r="78" fill="none" stroke="{a}" stroke-width="2" stroke-dasharray="4 6"/>')
    if kind == "perfume":
        return (f'<rect x="276" y="132" width="48" height="44" rx="6" fill="{a}"/>'
                f'<rect x="290" y="172" width="20" height="20" fill="#D9D9D9"/>'
                f'<rect x="216" y="190" width="168" height="210" rx="14" fill="{w}" {s}/>'
                f'<rect x="236" y="212" width="128" height="166" rx="8" fill="{a}" opacity=".12"/>'
                f'<rect x="256" y="270" width="88" height="44" rx="4" fill="{w}" stroke="{a}" stroke-width="2"/>')
    if kind == "spray":
        return (f'<rect x="282" y="134" width="36" height="40" rx="6" fill="{a}"/>'
                f'<rect x="276" y="172" width="48" height="16" fill="#D9D9D9"/>'
                f'<rect x="246" y="186" width="108" height="214" rx="40" fill="{w}" {s}/>'
                f'<rect x="266" y="256" width="68" height="78" rx="6" fill="{a}" opacity=".15"/>')
    if kind == "travel":
        return (f'<rect x="284" y="150" width="32" height="40" rx="6" fill="{a}"/>'
                f'<rect x="276" y="186" width="48" height="214" rx="20" fill="{w}" {s}/>'
                f'<rect x="284" y="240" width="32" height="90" rx="4" fill="{a}" opacity=".18"/>')
    if kind == "box":
        return (f'<rect x="170" y="220" width="260" height="180" rx="10" fill="{w}" {s}/>'
                f'<path d="M170 262 h260" {s}/>'
                f'<rect x="206" y="160" width="46" height="102" rx="6" fill="{a}" opacity=".85"/>'
                f'<rect x="277" y="144" width="46" height="118" rx="6" fill="{a}"/>'
                f'<rect x="348" y="160" width="46" height="102" rx="6" fill="{a}" opacity=".6"/>')
    raise ValueError(kind)


def wrap(text, max_chars=22):
    words, lines, cur = text.split(), [], ""
    for w in words:
        if len(cur) + len(w) + (1 if cur else 0) <= max_chars:
            cur = f"{cur} {w}".strip()
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines[:2]


def build(pid, name, brand, cat, kind):
    accent, tint = CATS[cat]
    lines = wrap(name)
    text = "".join(
        f'<text x="300" y="{470 + i * 38}" text-anchor="middle" font-size="30" font-weight="600" fill="#1B2A36">{escape(l)}</text>'
        for i, l in enumerate(lines)
    )
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600" role="img" aria-label="{escape(name)}">
  <rect width="600" height="600" fill="{tint}"/>
  <circle cx="300" cy="280" r="190" fill="#FFFFFF" opacity=".55"/>
  <ellipse cx="300" cy="404" rx="130" ry="10" fill="{accent}" opacity=".12"/>
  {shape(kind, accent)}
  <g font-family="-apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif">
    <text x="300" y="70" text-anchor="middle" font-size="22" letter-spacing="4" fill="{accent}">{escape(brand.upper())}</text>
    {text}
  </g>
</svg>
'''


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for p in PRODUCTS:
        (OUT / f"{p[0]}.svg").write_text(build(*p), encoding="utf-8")
    print(f"{len(PRODUCTS)} SVG générés dans {OUT}")
