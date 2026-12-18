/**
 * js/utils.js
 * ------------------------------------------------------------------
 * Fonctions utilitaires partagées (aucune dépendance).
 * Exposées sous window.Shop.utils.
 *
 * Analogie : c'est la « boîte à outils » commune. Les autres modules
 * (cart, search, ui, tracking) piochent dedans plutôt que de réécrire
 * chacun leur propre formatage de prix ou lecture d'URL.
 */
(function (global) {
  'use strict';

  var Shop = (global.Shop = global.Shop || {});

  var priceFormatter = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });

  var utils = {
    /** 12.9 -> "12,90 €" */
    formatPrice: function (value) {
      return priceFormatter.format(Number(value) || 0);
    },

    /**
     * Arrondi monétaire à 2 décimales, en passant par les centimes
     * pour éviter les erreurs de virgule flottante (0.1 + 0.2).
     */
    round2: function (value) {
      return Math.round((Number(value) || 0) * 100) / 100;
    },

    /** Multiplie un prix par une quantité en centimes, puis repasse en euros. */
    lineTotal: function (price, quantity) {
      return Math.round(Math.round(price * 100) * quantity) / 100;
    },

    /** Minuscules + suppression des accents : "Sérum" -> "serum" */
    normalize: function (text) {
      return String(text || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
    },

    /** Lit un paramètre d'URL (?cat=..., ?id=..., ?q=...) */
    getParam: function (name) {
      return new URLSearchParams(global.location.search).get(name);
    },

    /** Échappe le HTML pour injecter du texte en toute sécurité */
    escapeHtml: function (text) {
      return String(text == null ? '' : text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    },

    /** Recherche d'un produit par id dans la source de vérité */
    getProduct: function (id) {
      var list = (global.SHOP_DATA && global.SHOP_DATA.products) || [];
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === id) return list[i];
      }
      return null;
    },

    /** Recherche d'une catégorie par slug */
    getCategory: function (slug) {
      var list = (global.SHOP_DATA && global.SHOP_DATA.categories) || [];
      for (var i = 0; i < list.length; i++) {
        if (list[i].slug === slug) return list[i];
      }
      return null;
    },

    /** Remise unitaire d'un produit en promo (0 sinon) */
    getDiscount: function (product) {
      if (product && product.compare_at_price && product.compare_at_price > product.price) {
        return utils.round2(product.compare_at_price - product.price);
      }
      return 0;
    },

    /** Lecture JSON défensive dans un Storage : renvoie fallback si absent ou corrompu */
    readJSON: function (storage, key, fallback) {
      try {
        var raw = storage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (e) {
        return fallback;
      }
    },

    writeJSON: function (storage, key, value) {
      try {
        storage.setItem(key, JSON.stringify(value));
        return true;
      } catch (e) {
        return false;
      }
    }
  };

  Shop.utils = utils;
})(window);
