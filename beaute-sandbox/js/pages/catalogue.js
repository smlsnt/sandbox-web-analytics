/**
 * js/pages/catalogue.js : liste produits
 * Paramètres d'URL : ?cat= (filtre), ?q= (recherche), ?sort= (tri).
 * Tracking :
 *  - search : une seule fois par recherche soumise depuis le header,
 *    au chargement de la page de résultats (pas au rechargement).
 *  - view_item_list : une fois au chargement (le changement de tri ne le
 *    redéclenche pas : la liste affichée reste la même).
 */
(function (global) {
  'use strict';

  var Shop = global.Shop;
  var u = Shop.utils;
  Shop.ui.init();

  var SORTS = {
    'pertinence': { label: 'Pertinence', fn: null },
    'prix-asc': { label: 'Prix croissant', fn: function (a, b) { return a.price - b.price; } },
    'prix-desc': { label: 'Prix décroissant', fn: function (a, b) { return b.price - a.price; } },
    'nom': { label: 'Nom (A à Z)', fn: function (a, b) { return a.name.localeCompare(b.name, 'fr'); } }
  };

  var cat = u.getCategory(u.getParam('cat')) ? u.getParam('cat') : null;
  var category = cat ? u.getCategory(cat) : null;
  var q = (u.getParam('q') || '').trim();
  var sort = SORTS[u.getParam('sort')] ? u.getParam('sort') : 'pertinence';

  /* ---------- Événement search (anti double envoi) ---------- */
  if (q) {
    try {
      if (sessionStorage.getItem(Shop.ui.PENDING_SEARCH_KEY) === q) {
        Shop.tracking.search(q);
      }
      sessionStorage.removeItem(Shop.ui.PENDING_SEARCH_KEY);
    } catch (e) { /* stockage indisponible : pas d'événement search */ }
  }

  /* ---------- Jeu de produits ---------- */
  var base = global.SHOP_DATA.products.filter(function (p) { return !cat || p.category === cat; });
  var results = q ? Shop.search.searchProducts(q, base) : base;

  /* ---------- Contexte de liste GA4 ---------- */
  var list;
  if (q) list = { listId: 'search_results', listName: 'Résultats de recherche' };
  else if (category) list = { listId: 'cat_' + category.slug, listName: 'Catalogue - ' + category.label };
  else list = { listId: 'catalogue_all', listName: 'Catalogue - Tous les produits' };

  /* ---------- En-tête de page ---------- */
  var title = document.getElementById('catalogue-title');
  var intro = document.getElementById('catalogue-intro');
  if (q) {
    title.textContent = 'Résultats pour « ' + q + ' »';
    intro.textContent = results.length + (results.length > 1 ? ' produits trouvés' : ' produit trouvé') + (category ? ' dans ' + category.label : '') + '.';
    document.title = 'Recherche : ' + q + ' | ' + Shop.ui.SHOP_NAME;
  } else if (category) {
    title.textContent = category.label;
    intro.textContent = category.tagline;
    document.title = category.label + ' | ' + Shop.ui.SHOP_NAME;
    document.querySelector('.page-hero').style.setProperty('--cat-tint', category.tint);
  } else {
    title.textContent = 'Tout le catalogue';
    intro.textContent = global.SHOP_DATA.products.length + ' produits sélectionnés, formules détaillées et prix transparents.';
  }

  /* ---------- Filtres catégorie (conservent la recherche) ---------- */
  function catUrl(slug) {
    var params = new URLSearchParams();
    if (slug) params.set('cat', slug);
    if (q) params.set('q', q);
    if (sort !== 'pertinence') params.set('sort', sort);
    var s = params.toString();
    return 'catalogue.html' + (s ? '?' + s : '');
  }
  var chips = [{ slug: null, label: 'Tous' }].concat(global.SHOP_DATA.categories);
  document.getElementById('cat-filters').innerHTML = chips.map(function (c) {
    var active = (c.slug || null) === cat;
    return '<li><a class="chip' + (active ? ' is-active' : '') + '" href="' + catUrl(c.slug) + '"' +
      (c.accent ? ' style="--cat-accent:' + c.accent + '"' : '') + (active ? ' aria-current="true"' : '') + '>' +
      u.escapeHtml(c.label) + '</a></li>';
  }).join('');

  /* ---------- Tri ---------- */
  var sortSelect = document.getElementById('sort-select');
  sortSelect.innerHTML = Object.keys(SORTS).map(function (key) {
    return '<option value="' + key + '"' + (key === sort ? ' selected' : '') + '>' + SORTS[key].label + '</option>';
  }).join('');

  var grid = document.getElementById('product-grid');
  var count = document.getElementById('results-count');

  function sorted() {
    var arr = results.slice();
    if (SORTS[sort].fn) arr.sort(SORTS[sort].fn);
    return arr;
  }

  function render() {
    var items = sorted();
    count.textContent = items.length + (items.length > 1 ? ' produits' : ' produit');
    if (!items.length) {
      grid.hidden = true;
      document.getElementById('no-results').hidden = false;
      document.getElementById('no-results').innerHTML =
        '<h2>Aucun résultat' + (q ? ' pour « ' + u.escapeHtml(q) + ' »' : '') + '</h2>' +
        '<p>Vérifiez l\u2019orthographe ou essayez un terme plus général (ex. « crème », « parfum »). Vous pouvez aussi parcourir nos catégories :</p>' +
        '<ul class="chip-list">' + global.SHOP_DATA.categories.map(function (c) {
          return '<li><a class="chip" style="--cat-accent:' + c.accent + '" href="catalogue.html?cat=' + c.slug + '">' + u.escapeHtml(c.label) + '</a></li>';
        }).join('') + '</ul>';
      return items;
    }
    Shop.ui.renderProductGrid(grid, items, list);
    return items;
  }

  var firstRender = render();
  Shop.tracking.viewItemList(firstRender, list.listId, list.listName);

  sortSelect.addEventListener('change', function () {
    sort = sortSelect.value;
    var params = new URLSearchParams(global.location.search);
    if (sort === 'pertinence') params.delete('sort'); else params.set('sort', sort);
    var s = params.toString();
    history.replaceState(null, '', global.location.pathname + (s ? '?' + s : ''));
    render();
  });
})(window);
