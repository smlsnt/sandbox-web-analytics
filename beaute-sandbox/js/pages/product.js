/**
 * js/pages/product.js : fiche produit dynamique (?id=)
 * Tracking : view_item au chargement, add_to_cart au clic,
 * view_item_list pour les 3 produits similaires.
 */
(function (global) {
  'use strict';

  var Shop = global.Shop;
  var u = Shop.utils;
  Shop.ui.init();

  var root = document.getElementById('product-root');
  var product = u.getProduct(u.getParam('id'));

  if (!product) {
    root.innerHTML =
      '<div class="empty-state"><h1>Produit introuvable</h1>' +
      '<p>Ce produit n\u2019existe pas ou n\u2019est plus disponible.</p>' +
      '<a class="btn" href="catalogue.html">Voir le catalogue</a></div>';
    document.getElementById('similar-section').hidden = true;
    return;
  }

  var cat = u.getCategory(product.category);
  var out = product.stock === 0;
  document.title = product.name + ' | ' + Shop.ui.SHOP_NAME;

  var stockText = out ? 'Rupture de stock' : (product.stock <= 10 ? 'Plus que ' + product.stock + ' en stock' : 'En stock');

  root.style.setProperty('--cat-accent', cat.accent);
  root.style.setProperty('--cat-tint', cat.tint);
  root.innerHTML =
    '<nav class="breadcrumb" aria-label="Fil d\u2019Ariane"><ol>' +
      '<li><a href="index.html">Accueil</a></li>' +
      '<li><a href="catalogue.html?cat=' + cat.slug + '">' + u.escapeHtml(cat.label) + '</a></li>' +
      '<li aria-current="page">' + u.escapeHtml(product.name) + '</li>' +
    '</ol></nav>' +
    '<div class="product-detail">' +
      '<div class="product-detail-media">' +
        '<img src="' + product.image + '" alt="' + u.escapeHtml(product.name + ', ' + product.brand + ', ' + product.contenance) + '" width="600" height="600">' +
        Shop.ui.badgesHtml(product) +
      '</div>' +
      '<div class="product-detail-info">' +
        '<p class="product-brand">' + u.escapeHtml(product.brand) + '</p>' +
        '<h1>' + u.escapeHtml(product.name) + '</h1>' +
        '<p class="product-detail-price">' + Shop.ui.priceHtml(product) + '</p>' +
        '<p class="product-detail-desc">' + u.escapeHtml(product.description) + '</p>' +
        '<dl class="spec-list">' +
          '<div><dt>Contenance</dt><dd>' + u.escapeHtml(product.contenance) + '</dd></div>' +
          (product.type_de_peau ? '<div><dt>Type de peau</dt><dd>' + u.escapeHtml(product.type_de_peau) + '</dd></div>' : '') +
          '<div><dt>Référence</dt><dd>' + u.escapeHtml(product.sku) + '</dd></div>' +
          '<div><dt>Disponibilité</dt><dd class="stock ' + (out ? 'stock--out' : 'stock--in') + '">' + stockText + '</dd></div>' +
        '</dl>' +
        '<form class="add-form" id="add-form" novalidate>' +
          '<div class="qty-field">' +
            '<label for="qty-input">Quantité</label>' +
            '<div class="qty">' +
              '<button type="button" class="qty-btn" data-step="-1" aria-label="Diminuer la quantité"' + (out ? ' disabled' : '') + '>−</button>' +
              '<input id="qty-input" type="number" inputmode="numeric" min="1" max="' + Math.max(product.stock, 1) + '" value="1"' + (out ? ' disabled' : '') + '>' +
              '<button type="button" class="qty-btn" data-step="1" aria-label="Augmenter la quantité"' + (out ? ' disabled' : '') + '>+</button>' +
            '</div>' +
          '</div>' +
          '<button type="submit" class="btn btn--large' + (out ? ' btn--disabled' : '') + '"' + (out ? ' disabled aria-disabled="true"' : '') + '>' +
            (out ? 'Produit indisponible' : 'Ajouter au panier') + '</button>' +
        '</form>' +
        '<ul class="reassurance">' +
          '<li>Livraison standard offerte dès 50 €</li>' +
          '<li>Formule détaillée, sans ingrédient caché</li>' +
        '</ul>' +
      '</div>' +
    '</div>';

  /* ---------- Quantité ---------- */
  var qtyInput = document.getElementById('qty-input');
  function clampQty(v) {
    var n = Math.floor(Number(v));
    if (!isFinite(n) || n < 1) n = 1;
    return Math.min(n, Math.max(product.stock, 1));
  }
  root.querySelectorAll('.qty-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      qtyInput.value = clampQty(Number(qtyInput.value) + Number(btn.getAttribute('data-step')));
    });
  });
  qtyInput.addEventListener('change', function () { qtyInput.value = clampQty(qtyInput.value); });

  /* ---------- Ajout au panier ---------- */
  document.getElementById('add-form').addEventListener('submit', function (e) {
    e.preventDefault();
    if (out) return;
    var qty = clampQty(qtyInput.value);
    qtyInput.value = qty;
    Shop.ui.addProduct(product, qty); // contexte de liste : dernier select_item (sessionStorage)
  });

  /* ---------- Tracking view_item ---------- */
  Shop.tracking.viewItem(product);

  /* ---------- Produits similaires ---------- */
  var LIST = { listId: 'similar_products', listName: 'Produits similaires' };
  var similar = global.SHOP_DATA.products
    .filter(function (p) { return p.category === product.category && p.id !== product.id; })
    .sort(function (a, b) { return (b.stock > 0) - (a.stock > 0); }) // produits disponibles d'abord
    .slice(0, 3);
  Shop.ui.renderProductGrid(document.getElementById('similar-grid'), similar, LIST);
  Shop.tracking.viewItemList(similar, LIST.listId, LIST.listName);
})(window);
