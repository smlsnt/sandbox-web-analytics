/**
 * js/search.js
 * ------------------------------------------------------------------
 * Recherche plein texte côté client, insensible à la casse et aux accents.
 * Champs indexés : name, brand, category (slug + libellé), description.
 * Exposé sous window.Shop.search.
 *
 * Logique : la requête est découpée en mots ; un produit correspond si
 * CHAQUE mot apparaît dans au moins un champ (ET logique).
 * Ex. « serum hydra » trouve « Sérum Hydra-Concentré 3B ».
 */
(function (global) {
  'use strict';

  var Shop = (global.Shop = global.Shop || {});
  var u = Shop.utils;

  /** Texte indexé d'un produit, normalisé (calculé une fois, mis en cache) */
  var indexCache = {};
  function indexOf(product) {
    if (!indexCache[product.id]) {
      var cat = u.getCategory(product.category);
      indexCache[product.id] = u.normalize([
        product.name,
        product.brand,
        product.category,
        cat ? cat.label : '',
        product.description
      ].join(' '));
    }
    return indexCache[product.id];
  }

  var search = {
    /**
     * @param {string} query
     * @param {Array} products liste à filtrer (par défaut tout le catalogue)
     * @returns {Array} produits correspondants (ordre du catalogue)
     */
    searchProducts: function (query, products) {
      var list = products || global.SHOP_DATA.products;
      var terms = u.normalize(query).split(/\s+/).filter(Boolean);
      if (!terms.length) return list.slice();
      return list.filter(function (p) {
        var haystack = indexOf(p);
        return terms.every(function (t) { return haystack.indexOf(t) !== -1; });
      });
    }
  };

  Shop.search = search;
})(window);
