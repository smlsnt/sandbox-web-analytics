/**
 * js/pages/home.js : page d'accueil
 * Hero, 4 catégories mises en avant, 4 best-sellers.
 * Tracking : view_item_list (best-sellers), select_item / add_to_cart via la grille.
 */
(function (global) {
  'use strict';

  var Shop = global.Shop;
  var u = Shop.utils;
  Shop.ui.init();

  /* Catégories */
  var catList = document.getElementById('home-categories');
  catList.innerHTML = global.SHOP_DATA.categories.map(function (c) {
    var count = global.SHOP_DATA.products.filter(function (p) { return p.category === c.slug; }).length;
    var sample = global.SHOP_DATA.products.filter(function (p) { return p.category === c.slug; })[0];
    return '<li class="cat-card" style="--cat-accent:' + c.accent + ';--cat-tint:' + c.tint + '">' +
      '<a href="catalogue.html?cat=' + c.slug + '">' +
        '<img src="' + sample.image + '" alt="" width="600" height="600" loading="lazy">' +
        '<span class="cat-card-body">' +
          '<span class="cat-card-title">' + u.escapeHtml(c.label) + '</span>' +
          '<span class="cat-card-text">' + u.escapeHtml(c.tagline) + '</span>' +
          '<span class="cat-card-count">' + count + ' produits</span>' +
        '</span>' +
      '</a></li>';
  }).join('');

  /* Best-sellers */
  var LIST = { listId: 'home_bestsellers', listName: 'Accueil - Best-sellers' };
  var bestsellers = global.SHOP_DATA.products.filter(function (p) { return p.bestseller; }).slice(0, 4);
  Shop.ui.renderProductGrid(document.getElementById('home-bestsellers'), bestsellers, LIST);
  Shop.tracking.viewItemList(bestsellers, LIST.listId, LIST.listName);
})(window);
