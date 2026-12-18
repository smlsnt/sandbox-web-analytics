/**
 * data/products.js
 * ------------------------------------------------------------------
 * Source de vérité du catalogue. Le panier ne stocke que { id, quantity } :
 * nom, prix, stock... sont TOUJOURS relus ici.
 *
 * Marques 100% fictives : Hydrélia Lab, Ombrine Paris, Sève & Sel, Maison Ivéane.
 *
 * Champs :
 *  id, sku, name, category (slug), brand, price (number, € TTC),
 *  compare_at_price (optionnel, prix barré => promo), description,
 *  contenance, type_de_peau (optionnel, soins), stock, image (SVG local),
 *  is_new (optionnel, badge « Nouveau »), bestseller (optionnel, accueil).
 *
 * Chargé en <script> classique (pas en module ES) pour que le site
 * fonctionne aussi en ouvrant les fichiers directement (file://).
 */
(function (global) {
  'use strict';

  /** Catégories : slug => libellé, couleur d'accent, icône d'accueil */
  var CATEGORIES = [
    { slug: 'soin-visage', label: 'Soin visage', accent: '#3E7FA6', tint: '#E3EEF5', tagline: 'Sérums, crèmes et nettoyants formulés pour chaque type de peau.' },
    { slug: 'maquillage', label: 'Maquillage', accent: '#B4677D', tint: '#F6E8EC', tagline: 'Teint, regard et lèvres : des textures testées, des tenues mesurées.' },
    { slug: 'corps-bain', label: 'Corps & bain', accent: '#3F8A73', tint: '#E1F0EA', tagline: 'Hydratation et douceur au quotidien, du gommage au soin mains.' },
    { slug: 'parfums', label: 'Parfums', accent: '#6D64AE', tint: '#ECEAF7', tagline: 'Des compositions nettes et lumineuses, en plusieurs formats.' }
  ];

  var PRODUCTS = [
    /* ---------------- SOIN VISAGE ---------------- */
    {
      id: 'p01', sku: 'HYD-SER-030', name: 'Sérum Hydra-Concentré 3B', category: 'soin-visage', brand: 'Hydrélia Lab',
      price: 34.90, description: 'Sérum aqueux à trois poids moléculaires d\u2019acide hyaluronique et 5% de panthénol. Texture fluide, absorption immédiate, sans parfum.',
      contenance: '30 ml', type_de_peau: 'Tous types de peau', stock: 24, image: 'assets/products/p01.svg', bestseller: true
    },
    {
      id: 'p02', sku: 'HYD-CRE-050', name: 'Crème Barrière Céramides', category: 'soin-visage', brand: 'Hydrélia Lab',
      price: 29.90, compare_at_price: 36.90, description: 'Crème hydratante riche en céramides et niacinamide 4%. Renforce la barrière cutanée et apaise les tiraillements.',
      contenance: '50 ml', type_de_peau: 'Peaux sèches à très sèches', stock: 18, image: 'assets/products/p02.svg'
    },
    {
      id: 'p03', sku: 'HYD-NET-200', name: 'Gel Nettoyant pH Neutre', category: 'soin-visage', brand: 'Hydrélia Lab',
      price: 14.90, description: 'Gel moussant doux à base de tensioactifs d\u2019origine végétale. Élimine impuretés et excès de sébum sans dessécher.',
      contenance: '200 ml', type_de_peau: 'Peaux mixtes à grasses', stock: 40, image: 'assets/products/p03.svg'
    },
    {
      id: 'p04', sku: 'MIV-MAS-075', name: 'Masque Argile & Zinc', category: 'soin-visage', brand: 'Maison Ivéane',
      price: 22.50, description: 'Masque purifiant au kaolin et gluconate de zinc. Resserre visiblement les pores en 10 minutes de pose.',
      contenance: '75 ml', type_de_peau: 'Peaux grasses à tendance acnéique', stock: 12, image: 'assets/products/p04.svg', is_new: true
    },
    {
      id: 'p05', sku: 'HYD-YEU-015', name: 'Contour des Yeux Caféine 5%', category: 'soin-visage', brand: 'Hydrélia Lab',
      price: 24.90, description: 'Soin défatigant à la caféine et aux peptides. Embout métallique froid pour une action décongestionnante.',
      contenance: '15 ml', type_de_peau: 'Tous types de peau', stock: 0, image: 'assets/products/p05.svg'
    },

    /* ---------------- MAQUILLAGE ---------------- */
    {
      id: 'p06', sku: 'OMB-FDT-030', name: 'Fond de Teint Seconde Peau', category: 'maquillage', brand: 'Ombrine Paris',
      price: 38.00, description: 'Fond de teint fluide couvrance modulable, fini satiné. Enrichi en glycérine, non comédogène.',
      contenance: '30 ml', stock: 15, image: 'assets/products/p06.svg', bestseller: true
    },
    {
      id: 'p07', sku: 'OMB-MAS-008', name: 'Mascara Volume Précis', category: 'maquillage', brand: 'Ombrine Paris',
      price: 19.90, compare_at_price: 24.90, description: 'Brosse en élastomère pour séparer et gainer chaque cil. Formule résistante à l\u2019eau, sans paquets.',
      contenance: '8 ml', stock: 30, image: 'assets/products/p07.svg'
    },
    {
      id: 'p08', sku: 'OMB-RAL-004', name: 'Rouge à Lèvres Satin Nude', category: 'maquillage', brand: 'Ombrine Paris',
      price: 21.00, description: 'Rouge à lèvres crème au beurre de karité. Couleur intense, fini satiné, tenue confortable.',
      contenance: '3,5 g', stock: 26, image: 'assets/products/p08.svg', is_new: true
    },
    {
      id: 'p09', sku: 'OMB-PAL-012', name: 'Palette Fards Neutres x9', category: 'maquillage', brand: 'Ombrine Paris',
      price: 42.00, description: 'Neuf fards mats et satinés aux tons neutres, du beige au taupe. Pigments pressés, estompage facile.',
      contenance: '9 x 1,3 g', stock: 9, image: 'assets/products/p09.svg'
    },
    {
      id: 'p10', sku: 'MIV-BLU-005', name: 'Blush Poudre Rosé', category: 'maquillage', brand: 'Maison Ivéane',
      price: 18.50, description: 'Blush poudre ultra-fine au teint rosé frais. Se superpose pour un résultat naturel ou intense.',
      contenance: '5 g', stock: 22, image: 'assets/products/p10.svg'
    },

    /* ---------------- CORPS & BAIN ---------------- */
    {
      id: 'p11', sku: 'SVS-LAI-400', name: 'Lait Corps Hydratation 48h', category: 'corps-bain', brand: 'Sève & Sel',
      price: 16.90, description: 'Lait fondant à l\u2019urée 5% et à la glycérine. Pénètre vite, laisse la peau souple sans film gras.',
      contenance: '400 ml', stock: 35, image: 'assets/products/p11.svg', bestseller: true
    },
    {
      id: 'p12', sku: 'SVS-GEL-500', name: 'Gel Douche Surgras Neutre', category: 'corps-bain', brand: 'Sève & Sel',
      price: 8.90, description: 'Gel douche surgras sans savon, pH physiologique. Convient à toute la famille, usage quotidien.',
      contenance: '500 ml', stock: 60, image: 'assets/products/p12.svg'
    },
    {
      id: 'p13', sku: 'SVS-HUI-100', name: 'Huile Sèche Corps & Cheveux', category: 'corps-bain', brand: 'Sève & Sel',
      price: 26.00, compare_at_price: 32.00, description: 'Huile sèche multi-usages au squalane végétal. Nourrit et satine sans graisser.',
      contenance: '100 ml', stock: 14, image: 'assets/products/p13.svg'
    },
    {
      id: 'p14', sku: 'SVS-GOM-200', name: 'Gommage Sel Marin & Agrumes', category: 'corps-bain', brand: 'Sève & Sel',
      price: 19.50, description: 'Gommage au sel marin fin dans une base d\u2019huiles végétales. Exfolie et laisse un voile parfumé léger.',
      contenance: '200 g', stock: 20, image: 'assets/products/p14.svg', is_new: true
    },
    {
      id: 'p15', sku: 'HYD-MAI-075', name: 'Crème Mains Réparatrice', category: 'corps-bain', brand: 'Hydrélia Lab',
      price: 9.90, description: 'Crème mains à la glycérine 20% et à l\u2019allantoïne. Répare les mains abîmées, non collante.',
      contenance: '75 ml', stock: 48, image: 'assets/products/p15.svg'
    },

    /* ---------------- PARFUMS ---------------- */
    {
      id: 'p16', sku: 'MIV-EDP-050', name: 'Eau de Parfum Lin Blanc', category: 'parfums', brand: 'Maison Ivéane',
      price: 89.00, description: 'Accord frais de linge propre, iris et musc blanc. Sillage discret, tenue longue durée.',
      contenance: '50 ml', stock: 10, image: 'assets/products/p16.svg', bestseller: true
    },
    {
      id: 'p17', sku: 'MIV-EDT-100', name: 'Eau de Toilette Thé Vert', category: 'parfums', brand: 'Maison Ivéane',
      price: 62.00, compare_at_price: 74.00, description: 'Notes de thé vert, bergamote et bois clairs. Une fraîcheur énergisante pour la journée.',
      contenance: '100 ml', stock: 16, image: 'assets/products/p17.svg'
    },
    {
      id: 'p18', sku: 'SVS-BRU-150', name: 'Brume Parfumée Fleur de Coton', category: 'parfums', brand: 'Sève & Sel',
      price: 24.00, description: 'Brume légère corps et cheveux, notes de coton et de fleur d\u2019oranger. À vaporiser sans modération.',
      contenance: '150 ml', stock: 28, image: 'assets/products/p18.svg'
    },
    {
      id: 'p19', sku: 'MIV-COF-003', name: 'Coffret Découverte Trio', category: 'parfums', brand: 'Maison Ivéane',
      price: 119.00, description: 'Trois eaux de parfum de la maison en 30 ml, présentées dans un coffret rigide. Idéal à offrir.',
      contenance: '3 x 30 ml', stock: 6, image: 'assets/products/p19.svg', is_new: true
    },
    {
      id: 'p20', sku: 'MIV-VOY-010', name: 'Format Voyage Lin Blanc', category: 'parfums', brand: 'Maison Ivéane',
      price: 22.00, description: 'L\u2019Eau de Parfum Lin Blanc en vaporisateur de sac rechargeable. Format autorisé en cabine.',
      contenance: '10 ml', stock: 25, image: 'assets/products/p20.svg'
    }
  ];

  global.SHOP_DATA = {
    categories: CATEGORIES,
    products: PRODUCTS
  };
})(window);
