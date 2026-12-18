/**
 * js/tracking.js
 * ------------------------------------------------------------------
 * Couche de tracking : pousse les événements e-commerce GA4 recommandés
 * dans window.dataLayer. Exposé sous window.Shop.tracking.
 *
 * Analogie : ce module est le « traducteur officiel ». Le reste du site
 * lui parle en langage métier (un produit, une quantité) ; lui seul sait
 * formater ça au schéma GA4. Si le schéma change, on ne touche qu'ici.
 *
 * Règles appliquées :
 *  - dataLayer.push({ ecommerce: null }) avant chaque push e-commerce,
 *    pour éviter que GTM fusionne l'objet ecommerce avec le précédent.
 *  - price, value, quantity, tax, shipping, discount : toujours des Number.
 *  - Aucune donnée personnelle (nom, email, adresse) ni donnée de carte.
 *  - ?debug=1 dans l'URL : chaque push est aussi loggé en console.
 *    Le mode debug est mémorisé pour l'onglet (sessionStorage) afin de
 *    suivre tout le parcours ; ?debug=0 le désactive.
 */
(function (global) {
  'use strict';

  var Shop = (global.Shop = global.Shop || {});
  var u = Shop.utils;

  var CURRENCY = 'EUR';
  var DEBUG_KEY = 'sandbox_debug';
  var LAST_LIST_KEY = 'sandbox_last_list'; // liste d'origine du dernier select_item

  global.dataLayer = global.dataLayer || [];

  /* ---------- Mode debug ---------- */
  var debug = (function () {
    var param = u.getParam('debug');
    try {
      if (param === '1') sessionStorage.setItem(DEBUG_KEY, '1');
      if (param === '0') sessionStorage.removeItem(DEBUG_KEY);
      return sessionStorage.getItem(DEBUG_KEY) === '1';
    } catch (e) {
      return param === '1';
    }
  })();

  function push(payload) {
    global.dataLayer.push(payload);
    if (debug) {
      // Copie profonde pour figer l'état loggé (le dataLayer peut être muté par GTM)
      console.log('%c[dataLayer]', 'color:#3E7FA6;font-weight:bold', JSON.parse(JSON.stringify(payload)));
    }
  }

  /** Push e-commerce : reset de l'objet ecommerce puis événement */
  function pushEcommerce(eventName, ecommerce) {
    push({ ecommerce: null });
    push({ event: eventName, ecommerce: ecommerce });
  }

  /**
   * Transforme un produit (products.js) en item GA4.
   * @param {object} product
   * @param {object} opts { quantity, index, listId, listName }
   */
  function toItem(product, opts) {
    opts = opts || {};
    var category = u.getCategory(product.category);
    var item = {
      item_id: product.sku,
      item_name: product.name,
      item_brand: product.brand,
      item_category: category ? category.label : product.category,
      item_variant: product.contenance,
      price: u.round2(product.price),
      quantity: Number(opts.quantity) || 1,
      discount: u.getDiscount(product),
      index: Number(opts.index) || 0
    };
    if (opts.listName) {
      item.item_list_id = opts.listId;
      item.item_list_name = opts.listName;
    }
    return item;
  }

  /** Lignes panier [{product, quantity}] -> items GA4 + valeur */
  function linesToItems(lines) {
    return lines.map(function (line, i) {
      return toItem(line.product, { quantity: line.quantity, index: i });
    });
  }

  function itemsValue(items) {
    var cents = items.reduce(function (sum, it) {
      return sum + Math.round(it.price * 100) * it.quantity;
    }, 0);
    return cents / 100;
  }

  /** Liste d'origine mémorisée au select_item (pour attribuer view_item / add_to_cart) */
  function getLastList(productId) {
    try {
      var last = JSON.parse(sessionStorage.getItem(LAST_LIST_KEY) || 'null');
      return last && last.productId === productId ? last : null;
    } catch (e) {
      return null;
    }
  }

  var tracking = {
    isDebug: function () {
      return debug;
    },

    /** view_item_list : une liste de produits est affichée */
    viewItemList: function (products, listId, listName) {
      if (!products.length) return;
      pushEcommerce('view_item_list', {
        item_list_id: listId,
        item_list_name: listName,
        items: products.map(function (p, i) {
          return toItem(p, { index: i, listId: listId, listName: listName });
        })
      });
    },

    /** select_item : clic sur un produit dans une liste */
    selectItem: function (product, index, listId, listName) {
      try {
        sessionStorage.setItem(LAST_LIST_KEY, JSON.stringify({
          productId: product.id, listId: listId, listName: listName, index: index
        }));
      } catch (e) { /* stockage indisponible : on continue sans attribution */ }
      pushEcommerce('select_item', {
        item_list_id: listId,
        item_list_name: listName,
        items: [toItem(product, { index: index, listId: listId, listName: listName })]
      });
    },

    /** view_item : affichage d'une fiche produit */
    viewItem: function (product) {
      var last = getLastList(product.id);
      var item = toItem(product, last ? { index: last.index, listId: last.listId, listName: last.listName } : {});
      pushEcommerce('view_item', {
        currency: CURRENCY,
        value: u.lineTotal(item.price, 1),
        items: [item]
      });
    },

    /**
     * add_to_cart : quantité RÉELLEMENT ajoutée (après plafonnement au stock).
     * @param {object} ctx optionnel { listId, listName, index } (ajout depuis une liste)
     */
    addToCart: function (product, quantity, ctx) {
      if (!quantity || quantity <= 0) return;
      var src = ctx || getLastList(product.id) || {};
      var item = toItem(product, { quantity: quantity, index: src.index, listId: src.listId, listName: src.listName });
      pushEcommerce('add_to_cart', {
        currency: CURRENCY,
        value: u.lineTotal(item.price, quantity),
        items: [item]
      });
    },

    /** remove_from_cart : quantité retirée (suppression ou diminution) */
    removeFromCart: function (product, quantity) {
      if (!quantity || quantity <= 0) return;
      var item = toItem(product, { quantity: quantity });
      pushEcommerce('remove_from_cart', {
        currency: CURRENCY,
        value: u.lineTotal(item.price, quantity),
        items: [item]
      });
    },

    /** view_cart : affichage du panier (non vide) */
    viewCart: function (lines) {
      if (!lines.length) return;
      var items = linesToItems(lines);
      pushEcommerce('view_cart', { currency: CURRENCY, value: itemsValue(items), items: items });
    },

    /** begin_checkout : clic sur « Passer commande » */
    beginCheckout: function (lines) {
      if (!lines.length) return;
      var items = linesToItems(lines);
      pushEcommerce('begin_checkout', { currency: CURRENCY, value: itemsValue(items), items: items });
    },

    /**
     * add_shipping_info : coordonnées validées.
     * @param {object} totals { value, coupon }
     */
    addShippingInfo: function (lines, shippingTier, totals) {
      var payload = {
        currency: CURRENCY,
        value: totals.value,
        shipping_tier: shippingTier,
        items: linesToItems(lines)
      };
      if (totals.coupon) payload.coupon = totals.coupon;
      pushEcommerce('add_shipping_info', payload);
    },

    /**
     * add_payment_info : mode de paiement choisi.
     * paymentType ∈ "carte_factice" | "paiement_livraison" | "bon_achat".
     * AUCUNE donnée de carte n'est transmise ici, ni nulle part ailleurs.
     */
    addPaymentInfo: function (lines, paymentType, totals) {
      var payload = {
        currency: CURRENCY,
        value: totals.value,
        payment_type: paymentType,
        items: linesToItems(lines)
      };
      if (totals.coupon) payload.coupon = totals.coupon;
      pushEcommerce('add_payment_info', payload);
    },

    /**
     * purchase : à appeler UNE fois par commande (voir confirmation.js,
     * protégé par le flag order.tracked).
     * @param {object} order commande stockée dans "sandbox_last_order"
     */
    purchase: function (order) {
      var items = order.lines.map(function (line, i) {
        var p = u.getProduct(line.id);
        // Fallback sur le snapshot de commande si le produit a disparu du catalogue
        var source = p || {
          sku: line.sku, name: line.name, brand: line.brand, category: line.category,
          contenance: line.contenance, price: line.price
        };
        var item = toItem(source, { quantity: line.quantity, index: i });
        item.price = u.round2(line.price); // prix au moment de la commande
        return item;
      });
      var payload = {
        transaction_id: order.orderNumber,
        currency: CURRENCY,
        value: order.totals.value,
        tax: order.totals.tax,
        shipping: order.totals.shipping,
        items: items
      };
      if (order.totals.coupon) payload.coupon = order.totals.coupon;
      pushEcommerce('purchase', payload);
    },

    /** search : recherche soumise depuis le header (événement non e-commerce) */
    search: function (term) {
      push({ event: 'search', search_term: term });
    }
  };

  Shop.tracking = tracking;
})(window);
