/**
 * js/ui.js
 * ------------------------------------------------------------------
 * Composants d'interface partagés. Exposé sous window.Shop.ui.
 *  - injection du header et du footer communs (pas de duplication HTML)
 *  - compteur panier temps réel
 *  - cartes produits + grilles (avec select_item / add_to_cart)
 *  - notifications toast
 *
 * Analogie : ui.js est le « décorateur » ; il ne décide de rien côté
 * métier (c'est cart.js) ni côté mesure (c'est tracking.js), il affiche
 * et relaie les clics vers les bons modules.
 */
(function (global) {
  'use strict';

  var Shop = (global.Shop = global.Shop || {});
  var u = Shop.utils;
  var doc = global.document;

  var SHOP_NAME = 'Épure Lab';
  var PENDING_SEARCH_KEY = 'sandbox_pending_search';

  /* ------------------------------------------------------------------
   * Icônes SVG inline (aucune dépendance externe)
   * ------------------------------------------------------------------ */
  var ICONS = {
    logo: '<svg class="logo-mark" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M16 3c5 7 9 11.5 9 16.5A9 9 0 0 1 7 19.5C7 14.5 11 10 16 3z" fill="currentColor"/><path d="M12 20a4 4 0 0 0 4 4" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
    search: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20l-4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    cart: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 7h12l-1.2 11.2a2 2 0 0 1-2 1.8H9.2a2 2 0 0 1-2-1.8L6 7z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 7V6a3 3 0 0 1 6 0v1" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    alert: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7.5v5.5M12 16.5v.01" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'
  };

  /* ------------------------------------------------------------------
   * Header / footer
   * ------------------------------------------------------------------ */
  function renderHeader() {
    var mount = doc.getElementById('site-header');
    if (!mount) return;
    var currentCat = u.getParam('cat');
    var currentQ = u.getParam('q') || '';
    var navItems = global.SHOP_DATA.categories.map(function (c) {
      var active = currentCat === c.slug && /catalogue\.html/.test(global.location.pathname);
      return '<li><a href="catalogue.html?cat=' + c.slug + '" style="--cat-accent:' + c.accent + '"' +
        (active ? ' aria-current="page"' : '') + '>' + u.escapeHtml(c.label) + '</a></li>';
    }).join('');

    mount.innerHTML =
      '<div class="demo-banner" role="note">Site de démonstration, aucune commande réelle</div>' +
      '<header class="site-header">' +
        '<div class="container header-inner">' +
          '<a class="logo" href="index.html" aria-label="' + SHOP_NAME + ', retour à l\u2019accueil">' + ICONS.logo +
            '<span>' + SHOP_NAME + '</span></a>' +
          '<form class="search-form" role="search" action="catalogue.html" method="get" id="search-form">' +
            '<label for="search-input" class="visually-hidden">Rechercher un produit</label>' +
            '<input id="search-input" name="q" type="search" placeholder="Sérum, mascara, parfum..." autocomplete="off" value="' + u.escapeHtml(currentQ) + '">' +
            '<button type="submit" class="search-btn" aria-label="Lancer la recherche">' + ICONS.search + '</button>' +
          '</form>' +
          '<a class="cart-link" href="panier.html" id="cart-link">' + ICONS.cart +
            '<span class="cart-label">Panier</span>' +
            '<span class="cart-count" id="cart-count" aria-hidden="true">0</span>' +
            '<span class="visually-hidden" id="cart-count-sr"></span>' +
          '</a>' +
        '</div>' +
        '<nav class="cat-nav" aria-label="Catégories">' +
          '<ul class="container">' +
            '<li><a href="catalogue.html"' + (!currentCat && /catalogue\.html/.test(global.location.pathname) && !currentQ ? ' aria-current="page"' : '') + '>Tout le catalogue</a></li>' +
            navItems +
          '</ul>' +
        '</nav>' +
      '</header>';

    // Recherche : on mémorise la soumission ; l'événement search est poussé
    // sur la page de résultats (pas au rechargement). Voir catalogue.js.
    doc.getElementById('search-form').addEventListener('submit', function (e) {
      var input = doc.getElementById('search-input');
      var term = input.value.trim();
      e.preventDefault();
      if (!term) {
        input.focus();
        return;
      }
      try { sessionStorage.setItem(PENDING_SEARCH_KEY, term); } catch (err) { /* ignoré */ }
      global.location.href = 'catalogue.html?q=' + encodeURIComponent(term);
    });
  }

  function renderFooter() {
    var mount = doc.getElementById('site-footer');
    if (!mount) return;
    var cats = global.SHOP_DATA.categories.map(function (c) {
      return '<li><a href="catalogue.html?cat=' + c.slug + '">' + u.escapeHtml(c.label) + '</a></li>';
    }).join('');
    var debugOn = Shop.tracking && Shop.tracking.isDebug();
    mount.innerHTML =
      '<footer class="site-footer">' +
        '<div class="container footer-grid">' +
          '<div><p class="footer-brand">' + ICONS.logo + SHOP_NAME + '</p>' +
            '<p>Boutique de démonstration servant de bac à sable pour tester une implémentation GTM / GA4. Toutes les marques sont fictives.</p></div>' +
          '<div><h2 class="footer-title">Catégories</h2><ul>' + cats + '</ul></div>' +
          '<div><h2 class="footer-title">Services</h2><ul>' +
            '<li>Livraison standard offerte dès 50 €</li>' +
            '<li>Express en 24 h : 9,90 €</li>' +
            '<li>Code de test : TEST10 (-10%)</li></ul></div>' +
          '<div><h2 class="footer-title">Sandbox analytics</h2><ul>' +
            '<li><a href="?debug=' + (debugOn ? '0' : '1') + '" id="debug-toggle">' + (debugOn ? 'Désactiver' : 'Activer') + ' le log console du dataLayer</a></li>' +
            '<li>Conteneur GTM : GTM-WWRR5PV4</li></ul></div>' +
        '</div>' +
        '<p class="container footer-legal">© ' + new Date().getFullYear() + ' ' + SHOP_NAME + '. Site de démonstration : aucune donnée n\u2019est envoyée, aucune commande n\u2019est réelle.</p>' +
      '</footer>';

    // Le lien debug conserve les autres paramètres de la page (id, cat, q...)
    var toggle = doc.getElementById('debug-toggle');
    toggle.addEventListener('click', function (e) {
      e.preventDefault();
      var params = new URLSearchParams(global.location.search);
      params.set('debug', debugOn ? '0' : '1');
      global.location.search = params.toString();
    });
  }

  /* ------------------------------------------------------------------
   * Compteur panier
   * ------------------------------------------------------------------ */
  function updateCartCount() {
    var count = Shop.cart.getCount();
    var badge = doc.getElementById('cart-count');
    var sr = doc.getElementById('cart-count-sr');
    if (!badge) return;
    var previous = Number(badge.textContent) || 0;
    badge.textContent = count;
    if (count > previous) {
      // Petite animation de confirmation visuelle
      badge.classList.remove('bump');
      void badge.offsetWidth; // force le redémarrage de l'animation
      badge.classList.add('bump');
    }
    badge.hidden = count === 0;
    sr.textContent = count + (count > 1 ? ' articles' : ' article');
  }

  /* ------------------------------------------------------------------
   * Toast (zone aria-live pour les lecteurs d'écran)
   * ------------------------------------------------------------------ */
  var toastTimer = null;
  function toast(message, opts) {
    opts = opts || {};
    var region = doc.getElementById('toast-region');
    if (!region) {
      region = doc.createElement('div');
      region.id = 'toast-region';
      region.className = 'toast-region';
      region.setAttribute('aria-live', 'polite');
      region.setAttribute('role', 'status');
      doc.body.appendChild(region);
    }
    var type = opts.type || 'success';
    region.innerHTML =
      '<div class="toast toast--' + type + '">' +
        '<span class="toast-icon">' + (type === 'success' ? ICONS.check : ICONS.alert) + '</span>' +
        '<span class="toast-text">' + u.escapeHtml(message) + '</span>' +
        (opts.linkHref ? '<a class="toast-link" href="' + opts.linkHref + '">' + u.escapeHtml(opts.linkLabel || 'Voir') + '</a>' : '') +
      '</div>';
    var el = region.firstChild;
    requestAnimationFrame(function () { el.classList.add('is-visible'); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('is-visible');
    }, opts.duration || 3200);
  }

  /* ------------------------------------------------------------------
   * Badges, prix, cartes produits
   * ------------------------------------------------------------------ */
  function badgesHtml(product) {
    var html = '';
    if (product.stock === 0) html += '<span class="badge badge--out">Rupture</span>';
    if (u.getDiscount(product) > 0) {
      var pct = Math.round((1 - product.price / product.compare_at_price) * 100);
      html += '<span class="badge badge--promo">Promo -' + pct + '%</span>';
    }
    if (product.is_new) html += '<span class="badge badge--new">Nouveau</span>';
    return html ? '<div class="badges">' + html + '</div>' : '';
  }

  function priceHtml(product) {
    var html = '<span class="price">' + u.formatPrice(product.price) + '</span>';
    if (u.getDiscount(product) > 0) {
      html += ' <s class="price-old"><span class="visually-hidden">Prix initial : </span>' + u.formatPrice(product.compare_at_price) + '</s>';
    }
    return html;
  }

  function productCardHtml(product, index) {
    var cat = u.getCategory(product.category);
    var url = 'produit.html?id=' + encodeURIComponent(product.id);
    var out = product.stock === 0;
    return '<li class="product-card" style="--cat-accent:' + cat.accent + ';--cat-tint:' + cat.tint + '">' +
      '<a class="product-media" href="' + url + '" data-select-item="' + product.id + '" data-index="' + index + '" tabindex="-1" aria-hidden="true">' +
        '<img src="' + product.image + '" alt="" width="600" height="600" loading="lazy">' +
      '</a>' +
      badgesHtml(product) +
      '<div class="product-body">' +
        '<p class="product-brand">' + u.escapeHtml(product.brand) + '</p>' +
        '<h3 class="product-name"><a href="' + url + '" data-select-item="' + product.id + '" data-index="' + index + '">' + u.escapeHtml(product.name) + '</a></h3>' +
        '<p class="product-meta">' + u.escapeHtml(product.contenance) + ' · ' + u.escapeHtml(cat.label) + '</p>' +
        '<div class="product-footer">' +
          '<p class="product-price">' + priceHtml(product) + '</p>' +
          '<button type="button" class="btn btn--small' + (out ? ' btn--disabled' : '') + '" data-add="' + product.id + '" data-index="' + index + '"' +
            (out ? ' disabled aria-disabled="true"' : '') + ' aria-label="' + (out ? 'Rupture de stock : ' : 'Ajouter au panier : ') + u.escapeHtml(product.name) + '">' +
            (out ? 'Rupture' : 'Ajouter') + '</button>' +
        '</div>' +
      '</div>' +
    '</li>';
  }

  /**
   * Ajoute un produit au panier + tracking + toast.
   * Utilisé par les cartes et par la fiche produit.
   * @returns {number} quantité réellement ajoutée
   */
  function addProduct(product, quantity, listCtx) {
    if (product.stock === 0) {
      toast('Ce produit est en rupture de stock.', { type: 'error' });
      return 0;
    }
    var res = Shop.cart.addToCart(product.id, quantity);
    if (res.added > 0) {
      Shop.tracking.addToCart(product, res.added, listCtx);
      toast(
        (res.added > 1 ? res.added + ' x ' : '') + product.name + ' ajouté au panier' + (res.capped ? ' (stock maximum atteint)' : ''),
        { linkHref: 'panier.html', linkLabel: 'Voir le panier' }
      );
    } else {
      toast('Stock maximum déjà atteint dans votre panier (' + product.stock + ').', { type: 'error' });
    }
    return res.added;
  }

  /**
   * Rend une grille de produits dans un <ul> et branche les interactions.
   * @param {HTMLElement} container <ul>
   * @param {Array} products
   * @param {{listId:string, listName:string}} list contexte de liste GA4
   */
  function renderProductGrid(container, products, list) {
    container.innerHTML = products.map(productCardHtml).join('');
    container._listCtx = list; // contexte courant (peut changer au re-rendu)
    container._products = products;
    if (container._bound) return; // délégation branchée une seule fois
    container._bound = true;

    container.addEventListener('click', function (e) {
      var ctx = container._listCtx;
      var addBtn = e.target.closest('[data-add]');
      if (addBtn) {
        var p = u.getProduct(addBtn.getAttribute('data-add'));
        if (p) addProduct(p, 1, { listId: ctx.listId, listName: ctx.listName, index: Number(addBtn.getAttribute('data-index')) });
        return;
      }
      var link = e.target.closest('[data-select-item]');
      if (link) {
        var product = u.getProduct(link.getAttribute('data-select-item'));
        if (product) Shop.tracking.selectItem(product, Number(link.getAttribute('data-index')), ctx.listId, ctx.listName);
        // pas de preventDefault : la navigation continue normalement
      }
    });
  }

  /* ------------------------------------------------------------------
   * Initialisation commune à toutes les pages
   * ------------------------------------------------------------------ */
  function init() {
    renderHeader();
    renderFooter();
    updateCartCount();
    global.addEventListener('cart:updated', updateCartCount);
  }

  Shop.ui = {
    SHOP_NAME: SHOP_NAME,
    PENDING_SEARCH_KEY: PENDING_SEARCH_KEY,
    ICONS: ICONS,
    init: init,
    toast: toast,
    badgesHtml: badgesHtml,
    priceHtml: priceHtml,
    renderProductGrid: renderProductGrid,
    addProduct: addProduct,
    updateCartCount: updateCartCount
  };
})(window);
