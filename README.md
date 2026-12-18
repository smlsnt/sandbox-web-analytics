# Épure Lab : sandbox e-commerce beauté (GTM / GA4)

Site e-commerce de démonstration, 100% statique (HTML, CSS, JavaScript vanilla), conçu pour tester une implémentation GTM / GA4 e-commerce. Aucun backend, aucun build, aucune dépendance externe en dehors du conteneur GTM `GTM-WWRR5PV4`, qui est chargé sur toutes les pages. Toutes les marques sont fictives.

## Configuration du projet

| Élément | Valeur |
|---|---|
| Dépôt GitHub | [smlsnt/sandbox-web-analytics](https://github.com/smlsnt/sandbox-web-analytics) |
| Site en ligne (déjà déployé sur GitHub Pages) | [https://smlsnt.github.io/sandbox-web-analytics/index.html](https://smlsnt.github.io/sandbox-web-analytics/index.html) |
| Conteneur GTM | Beauté Sandbox [Épure Labs], ID `GTM-WWRR5PV4` |
| Flux de données GA4 | Beauté Sandbox [Épure Labs], ID de mesure `G-R34942WYMQ` |

## 1. Principes de design : « Skincare clinique »

| Principe | Règle appliquée |
|---|---|
| **Palette** | Fond `#FFFFFF`, surfaces `#F5F8FA`, bleu glacier `#E3EEF5`, menthe `#DCEFE7`, texte `#1B2A36`, texte secondaire `#536573`, primaire `#2C6A8A` (survol `#22566F`), succès `#2A6F55`, alerte `#B3261E`. Accents par catégorie : visage `#3E7FA6`, maquillage `#B4677D`, corps `#3F8A73`, parfums `#6D64AE`. Contrastes texte AA vérifiés (texte secondaire 6:1, blanc sur primaire 5,9:1). |
| **Typographie** | Sans-serif système (`Inter` si installée, puis `-apple-system`, `Segoe UI`, `Roboto`, `Arial`). Titres en 650-700, sur-titres en capitales espacées. Police mono pour les références, numéros de commande et champs carte. |
| **Formes** | Arrondis 6 / 10 / 16 px, pastilles 999 px. Bordures fines `#D5E0E7`. |
| **Ombres** | Légères et froides (`rgba(27,42,54,.06 à .14)`), utilisées seulement au survol et sur les éléments flottants. |
| **Ton** | Factuel et rassurant, à la façon d'une pharmacie premium : actifs et concentrations cités, aucune promesse excessive, boutons à l'infinitif (« Ajouter au panier », « Valider la commande »). |

Tous ces choix sont déclarés en variables CSS dans `css/styles.css` (section 1).

## 2. Arborescence

```
sandbox-web-analytics/   (racine du dépôt)
├── index.html            Accueil : hero, 4 catégories, 4 best-sellers
├── catalogue.html        Liste : ?cat= (filtre), ?q= (recherche), ?sort= (tri)
├── produit.html          Fiche produit dynamique : ?id=
├── panier.html           Panier
├── checkout.html         Faux checkout
├── confirmation.html     Confirmation de commande
├── css/styles.css        Feuille de style unique (tokens en variables)
├── data/products.js      Catalogue : 20 produits, 4 catégories (source de vérité)
├── js/
│   ├── utils.js          Formatage prix, normalisation, paramètres d'URL
│   ├── tracking.js       dataLayer GA4 e-commerce + mode debug
│   ├── cart.js           Panier localStorage + règles de prix
│   ├── search.js         Recherche insensible à la casse et aux accents
│   ├── ui.js             Header/footer injectés, cartes produits, toast
│   └── pages/            Un script par page
│       ├── home.js, catalogue.js, product.js
│       ├── cart-page.js, checkout.js, confirmation.js
├── assets/
│   ├── products/p01.svg … p20.svg   Visuels placeholders générés
│   └── icons/favicon.svg
├── tools/generate_product_svgs.py   (optionnel) régénère les SVG
├── .nojekyll
└── README.md
```

**Choix technique :** les scripts sont des `<script>` classiques et non des modules ES (`import/export`). Chrome bloque les modules ES ouverts en `file://` à cause de CORS. Avec des scripts classiques, le site fonctionne aussi par simple double-clic. Le découpage en modules est conservé grâce à un espace de noms global (`window.Shop.cart`, `Shop.tracking`…).

## 3. Lancer en local

Option A, la plus simple : double-cliquer sur `index.html`. Le site et le dataLayer fonctionnent, mais le mode Preview de GTM n'est pas disponible en `file://`.

Option B, nécessaire pour le mode Preview de GTM :

```bash
git clone https://github.com/smlsnt/sandbox-web-analytics.git
cd sandbox-web-analytics
python3 -m http.server 8000
# puis ouvrir http://localhost:8000/?debug=1
```

`?debug=1` affiche chaque push du dataLayer dans la console. Le mode reste actif pendant toute la session de l'onglet, et `?debug=0` le désactive. Le footer propose aussi un lien pour l'activer ou le désactiver.

## 4. Déployer

### GitHub Pages

1. Pousser le contenu du dossier à la racine du dépôt [smlsnt/sandbox-web-analytics](https://github.com/smlsnt/sandbox-web-analytics). `index.html` doit se trouver à la racine, pas dans un sous-dossier.
   ```bash
   git init && git add . && git commit -m "Sandbox GA4"
   git branch -M main
   git remote add origin https://github.com/smlsnt/sandbox-web-analytics.git
   git push -u origin main
   ```
2. Sur GitHub : **Settings > Pages > Build and deployment > Source : Deploy from a branch**, puis choisir la branche `main` et le dossier `/ (root)`.
3. Le site est publié sur `https://smlsnt.github.io/sandbox-web-analytics/`. Comme tous les liens sont relatifs, il fonctionne aussi dans un sous-dossier.

### Netlify

Glisser-déposer le dossier sur https://app.netlify.com/drop. Il n'y a ni commande de build ni dossier de publication à configurer.

### GTM : conteneur Beauté Sandbox [Épure Labs] (`GTM-WWRR5PV4`) actif

Le snippet GTM est **actif** sur les 6 pages. Rien n'est à décommenter.

| Emplacement | Contenu |
|---|---|
| `<head>`, juste après `window.dataLayer = window.dataLayer \|\| [];` | Script `gtm.js?id=GTM-WWRR5PV4` (chargement asynchrone) |
| Juste après `<body>` | `<noscript>` avec l'iframe `ns.html?id=GTM-WWRR5PV4` |

Ordre de chargement : `dataLayer` initialisé, puis GTM (asynchrone), puis CSS, puis les scripts du site en bas de page. Les événements e-commerce sont poussés après `gtm.js` dans la file du dataLayer, ce qui garantit que GTM les traite tous, même s'il finit de se charger après eux.

**Tester avec le mode Preview (Tag Assistant)**

1. Dans GTM, ouvrir le conteneur **Beauté Sandbox [Épure Labs]** (`GTM-WWRR5PV4`) puis cliquer sur **Prévisualiser**.
2. Saisir `https://smlsnt.github.io/sandbox-web-analytics/` ou `http://localhost:8000`. **Le mode Preview ne fonctionne pas en `file://`** : pour tester GTM, utilisez l'option B de la section 3 ou une URL déployée.
3. Dérouler la checklist de la section 7. Chaque événement doit apparaître une seule fois dans la colonne de gauche de Tag Assistant, avec l'objet `ecommerce` correspondant dans l'onglet *Data Layer*.

**Configuration GTM suggérée**

- Balise **Google Tag** avec l'ID de mesure `G-R34942WYMQ` (flux GA4 Beauté Sandbox [Épure Labs]) et le déclencheur *Initialization - All Pages*.
- Vérification côté GA4 : ouvrir **Admin > DebugView** de la propriété qui contient le flux Beauté Sandbox [Épure Labs]. Les événements y apparaissent pendant une session Preview GTM.
- Balise **GA4 Event** avec le nom d'événement `{{Event}}`, l'option « Envoyer les données d'e-commerce » cochée et la source « Data Layer ».
- Déclencheur **Événement personnalisé** avec l'expression régulière `^(view_item_list|select_item|view_item|add_to_cart|remove_from_cart|view_cart|begin_checkout|add_shipping_info|add_payment_info|purchase)$`.
- Pour `search` : une balise GA4 Event séparée, avec le paramètre `search_term` = variable de couche de données `search_term`. Désactiver aussi « Recherche sur site » dans la mesure améliorée (voir section 5).

**À savoir**

- Les bloqueurs de publicité empêchent souvent le chargement de `googletagmanager.com`. Le navigateur affiche alors une erreur réseau (`ERR_BLOCKED_BY_CLIENT` ou équivalent), qui n'est pas une erreur JavaScript du site. La boutique et le dataLayer continuent de fonctionner normalement : désactivez le bloqueur pour tester GTM.
- GTM est la seule ressource externe du site. Sans connexion, tout fonctionne, sauf l'envoi des données à GTM.
- Pour changer de conteneur, remplacer `GTM-WWRR5PV4` dans les 6 fichiers HTML (2 occurrences par page).

## 5. Spécification du tracking

| Événement | Déclencheur | Anti doublon |
|---|---|---|
| `view_item_list` | Chargement : best-sellers (accueil), liste du catalogue, produits similaires (fiche) | Une fois par affichage de page. Le changement de tri ne le redéclenche pas. |
| `select_item` | Clic sur le nom ou l'image d'un produit dans une liste | Une fois par clic |
| `view_item` | Chargement de la fiche produit | Une fois par affichage |
| `add_to_cart` | Bouton de la fiche, bouton « Ajouter » d'une carte, « + » dans le panier | La quantité poussée est celle **réellement ajoutée** après plafonnement au stock. Rien n'est poussé si 0 article est ajouté. |
| `remove_from_cart` | « − », saisie d'une quantité plus faible ou bouton « Supprimer » | Poussé avec la quantité retirée |
| `view_cart` | Chargement du panier non vide | Une fois par affichage |
| `begin_checkout` | Chargement de `checkout.html` | Une fois par contenu de panier : un rechargement avec le même panier ne le redéclenche pas (`sessionStorage`) |
| `add_shipping_info` | Validation réussie du formulaire | Le bouton est verrouillé après le clic |
| `add_payment_info` | Juste après `add_shipping_info` | Idem |
| `purchase` | Chargement de `confirmation.html` | Flag `tracked` enregistré dans `sandbox_last_order`. Un rechargement ne renvoie pas l'événement. |
| `search` | Page de résultats affichée après une recherche soumise depuis le header | Pas de nouvel envoi au rechargement ni lors d'un accès direct à l'URL `?q=` |

Format des `items` : `item_id` (SKU), `item_name`, `item_brand`, `item_category` (libellé), `item_variant` (contenance), `price`, `quantity`, `discount` (écart avec le prix barré, sinon 0) et `index`. `item_list_id` et `item_list_name` sont ajoutés sur les événements de liste. `view_item` et `add_to_cart` reprennent la liste d'origine du dernier `select_item`. Toutes les valeurs numériques sont de type Number.

Règles de valeur :

- `value` = valeur des articles après le bon d'achat, **hors livraison**. C'est la convention GA4 : `shipping` est envoyé à part.
- `tax` = TVA à 20% **incluse** dans le montant payé (articles + livraison), car les prix affichés sont TTC.
- `coupon` = `TEST10` uniquement si le bon est appliqué.
- `payment_type` = `carte_factice` | `paiement_livraison` | `bon_achat`.
- Aucune donnée personnelle (nom, email, adresse) ni aucune donnée de carte n'est envoyée dans le dataLayer.

Pour modifier une règle, tout est centralisé dans `cart.computeTotals()` (calculs) et `js/tracking.js` (format GA4).

**Points d'attention pour la configuration GTM / GA4**

- La mesure améliorée de GA4 détecte déjà la recherche via le paramètre `q`. Si vous créez une balise pour l'événement `search` du dataLayer, désactivez « Recherche sur site » dans la mesure améliorée, sinon chaque recherche sera comptée deux fois.
- Dans la balise GA4 Event, cochez « Envoyer les données d'e-commerce » avec la source « Data Layer ».
- Ne créez aucune variable GTM de type « Élément DOM » ou « Auto-événement » qui lirait les champs de la carte.

## 6. Données locales

| Clé | Stockage | Contenu |
|---|---|---|
| `sandbox_cart` | localStorage | `[{ id, quantity }]` |
| `sandbox_last_order` | localStorage | Numéro de commande, lignes, totaux, mode de livraison, type de paiement, prénom, flag `tracked`. **Aucune donnée de carte**, ni email, ni adresse, ni téléphone. |
| `sandbox_last_list` | sessionStorage | Liste d'origine du dernier `select_item` |
| `sandbox_checkout_signature` | sessionStorage | Empreinte du panier, utilisée par l'anti doublon de `begin_checkout` |
| `sandbox_pending_search` | sessionStorage | Terme recherché en attente d'affichage |
| `sandbox_debug` | sessionStorage | Mode debug actif |

Pour remettre la sandbox à zéro : `localStorage.clear(); sessionStorage.clear();` dans la console.

## 7. Checklist de test (parcours complet)

Ouvrir `index.html?debug=1` avec la console ouverte, ou lancer le mode Preview de GTM sur l'URL locale ou déployée. Dans la console, `dataLayer.filter(e => e.event && !e.event.startsWith('gtm.'))` liste les événements du site. Le filtre écarte `gtm.js`, `gtm.dom` et `gtm.load`, qui sont poussés automatiquement par GTM. Le log `?debug=1` n'affiche que les pushes du site.

| # | Action | Événements attendus | Contrôles |
|---|---|---|---|
| 1 | Ouvrir l'accueil | `view_item_list` (Accueil - Best-sellers, 4 items) | Le bandeau « Site de démonstration » est visible et le compteur panier est masqué si le panier est vide. |
| 2 | Cliquer sur « Sérum Hydra-Concentré 3B » | `select_item` puis, sur la fiche, `view_item` et `view_item_list` (Produits similaires, 3 items) | `view_item.items[0].item_list_name` vaut « Accueil - Best-sellers ». |
| 3 | Quantité 2, cliquer sur « Ajouter au panier » | `add_to_cart` (quantity 2, value 69.8) | Toast affiché, compteur à 2. |
| 4 | Recharger la fiche | `view_item`, `view_item_list` | Le panier est toujours à 2. |
| 5 | Rechercher « creme » dans le header | `search` (search_term « creme »), `view_item_list` (Résultats de recherche) | 3 résultats. La recherche ignore les accents. |
| 6 | Recharger les résultats | `view_item_list` uniquement | Pas de second `search`. |
| 7 | Rechercher « xyz » | `search`, aucun `view_item_list` | Message « Aucun résultat » avec les catégories proposées. |
| 8 | Menu Soin visage, trier par prix décroissant | `view_item_list` (Catalogue - Soin visage) au chargement, rien au tri | L'URL contient `sort=prix-desc`. Le contour des yeux est en « Rupture » avec un bouton désactivé. |
| 9 | « Ajouter » sur le Gel Nettoyant (carte) | `add_to_cart` avec item_list_name « Catalogue - Soin visage » | |
| 10 | Ouvrir le panier | `view_cart` (2 lignes) | Sous-total, frais de livraison et barre de progression vers les 50 €. |
| 11 | « + » puis « − » puis « Supprimer » sur une ligne | `add_to_cart` (qté 1), `remove_from_cart` (qté 1), `remove_from_cart` (qté restante) | Saisir 999 plafonne la quantité au stock. |
| 12 | Cliquer sur « Passer commande » | `begin_checkout` | Recharger : aucun nouvel événement. |
| 13 | Cliquer sur « Valider la commande » avec le formulaire vide | Aucun | 7 erreurs inline, le focus va sur « Prénom ». |
| 14 | Remplir le formulaire (code postal sur 4 chiffres) puis valider | Aucun | Erreur sur le code postal. |
| 15 | Choisir « Bon d'achat de test » et appliquer `TEST10` | Aucun | -10% visible dans le récapitulatif. |
| 16 | Revenir sur la carte, vider ou modifier les champs carte, choisir Express, valider | `add_shipping_info` (shipping_tier « Express »), `add_payment_info` (payment_type « carte_factice ») | Spinner de 1,5 s, « Paiement accepté (simulation) », puis redirection. |
| 17 | Arrivée sur la confirmation | `purchase` (transaction_id `CMD-AAAAMMJJ-XXXX`, value, tax, shipping, currency EUR) | Le compteur panier revient à 0. |
| 18 | Recharger la confirmation | Aucun | La commande reste affichée, pas de second `purchase`. |
| 19 | Contrôle sécurité | Aucun | Les valeurs saisies dans les champs carte n'apparaissent nulle part : rechercher-les dans les onglets Application (localStorage, sessionStorage, cookies), Console et Réseau, dans l'URL et dans `JSON.stringify(dataLayer)`. |
| 20 | Contrôle des types | Aucun | `dataLayer.filter(e => e.ecommerce).every(e => typeof (e.ecommerce.value ?? 0) === 'number')` doit renvoyer `true`. |

Cas limites du panier à tester dans la console :

```js
localStorage.setItem('sandbox_cart', '{json cassé');               // puis recharger : réinitialisé à []
localStorage.setItem('sandbox_cart', JSON.stringify([
  { id: 'inconnu', quantity: 2 }, { id: 'p02', quantity: -1 }, { id: 'p05', quantity: 3 }
]));                                                               // puis recharger : []
```

Le produit `p05` (Contour des Yeux Caféine 5%) a un stock à 0. Il est affiché avec le badge « Rupture » et ne peut pas être ajouté au panier.
