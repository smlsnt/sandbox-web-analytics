/**
 * js/cart.js
 * ------------------------------------------------------------------
 * Panier persistant en localStorage, clé "sandbox_cart".
 * Structure stockée : [{ id, quantity }] uniquement.
 * Les infos produit (nom, prix, stock) sont toujours relues depuis products.js.
 * Exposé sous window.Shop.cart.
 *
 * Analogie : le panier stocke des « tickets de vestiaire » (id + quantité),
 * pas les manteaux. Pour connaître le manteau, on retourne au vestiaire
 * (products.js), qui fait foi.
 *
 * Cas limites gérés :
 *  - quantité <= 0 => suppression de la ligne
 *  - quantité plafonnée au stock (stock 0 => produit non ajoutable)
 *  - id inexistant => ignoré
 *  - localStorage corrompu => réinitialisation propre
 *  - doublons d'id => fusionnés
 *
 * Chaque modification émet l'événement window "cart:updated".
 */
(function (global) {
  'use strict';

  var Shop = (global.Shop = global.Shop || {});
  var u = Shop.utils;
  var KEY = 'sandbox_cart';

  function toInt(value) {
    var n = Math.floor(Number(value));
    return isFinite(n) ? n : 0;
  }

  /** Nettoie une structure brute : renvoie un panier valide */
  function sanitize(raw) {
    if (!Array.isArray(raw)) return [];
    var map = {};
    var order = [];
    raw.forEach(function (entry) {
      if (!entry || typeof entry !== 'object') return;
      var product = u.getProduct(entry.id);
      if (!product) return; // id inexistant ignoré
      var qty = toInt(entry.quantity);
      if (qty <= 0) return;
      if (!map[product.id]) {
        map[product.id] = 0;
        order.push(product.id);
      }
      map[product.id] += qty;
    });
    return order
      .map(function (id) {
        var stock = u.getProduct(id).stock;
        return { id: id, quantity: Math.min(map[id], stock) };
      })
      .filter(function (line) {
        return line.quantity > 0;
      });
  }

  function read() {
    var raw;
    try {
      raw = localStorage.getItem(KEY);
    } catch (e) {
      return [];
    }
    if (!raw) return [];
    var parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (e) {
      // JSON invalide : réinitialisation propre
      save([]);
      return [];
    }
    var clean = sanitize(parsed);
    if (JSON.stringify(clean) !== JSON.stringify(parsed)) save(clean);
    return clean;
  }

  function save(cart) {
    u.writeJSON(localStorage, KEY, cart);
  }

  function commit(cart) {
    save(cart);
    global.dispatchEvent(new CustomEvent('cart:updated', { detail: { cart: cart } }));
  }

  function findLine(cart, id) {
    for (var i = 0; i < cart.length; i++) if (cart[i].id === id) return cart[i];
    return null;
  }

  var cart = {
    KEY: KEY,

    /** Retourne une copie du panier nettoyé : [{ id, quantity }] */
    getCart: function () {
      return read();
    },

    /**
     * Ajoute une quantité d'un produit.
     * @returns {{added:number, quantity:number, capped:boolean}}
     *   added = quantité réellement ajoutée (0 si rupture / stock max atteint)
     */
    addToCart: function (id, quantity) {
      var product = u.getProduct(id);
      var qty = toInt(quantity === undefined ? 1 : quantity);
      if (!product || qty <= 0) return { added: 0, quantity: 0, capped: false };
      var current = read();
      var line = findLine(current, id);
      var before = line ? line.quantity : 0;
      var after = Math.min(before + qty, product.stock);
      var added = after - before;
      if (added > 0) {
        if (line) line.quantity = after;
        else current.push({ id: id, quantity: after });
        commit(current);
      }
      return { added: added, quantity: after, capped: added < qty };
    },

    /** Supprime une ligne. @returns {number} quantité retirée */
    removeFromCart: function (id) {
      var current = read();
      var line = findLine(current, id);
      if (!line) return 0;
      commit(current.filter(function (l) { return l.id !== id; }));
      return line.quantity;
    },

    /**
     * Fixe la quantité d'une ligne (<= 0 => suppression, plafonnée au stock).
     * @returns {{quantity:number, delta:number}} delta = après - avant
     */
    updateQuantity: function (id, quantity) {
      var product = u.getProduct(id);
      var current = read();
      var line = findLine(current, id);
      if (!product || !line) return { quantity: 0, delta: 0 };
      var before = line.quantity;
      var qty = toInt(quantity);
      if (qty <= 0) {
        commit(current.filter(function (l) { return l.id !== id; }));
        return { quantity: 0, delta: -before };
      }
      line.quantity = Math.min(qty, product.stock);
      if (line.quantity !== before) commit(current);
      return { quantity: line.quantity, delta: line.quantity - before };
    },

    /** Lignes enrichies : [{ product, quantity, lineTotal }] */
    getDetailedCart: function () {
      return read().map(function (line) {
        var product = u.getProduct(line.id);
        return { product: product, quantity: line.quantity, lineTotal: u.lineTotal(product.price, line.quantity) };
      });
    },

    /** Sous-total articles (€, Number) */
    getCartTotal: function () {
      var cents = read().reduce(function (sum, line) {
        return sum + Math.round(u.getProduct(line.id).price * 100) * line.quantity;
      }, 0);
      return cents / 100;
    },

    /** Nombre total d'articles (pour le compteur du header) */
    getCount: function () {
      return read().reduce(function (sum, line) { return sum + line.quantity; }, 0);
    },

    clearCart: function () {
      commit([]);
    },

    /* ---------------- Règles de prix (livraison, bon d'achat, TVA) ---------------- */

    SHIPPING_METHODS: {
      standard: { id: 'standard', label: 'Standard (3 à 5 jours ouvrés)', tier: 'Standard', price: 4.90, freeFrom: 50 },
      express: { id: 'express', label: 'Express (24 h)', tier: 'Express', price: 9.90, freeFrom: null }
    },

    COUPONS: { TEST10: 0.10 },

    /** Renvoie le code normalisé s'il est valide, sinon null */
    validateCoupon: function (code) {
      var c = String(code || '').trim().toUpperCase();
      return Object.prototype.hasOwnProperty.call(cart.COUPONS, c) ? c : null;
    },

    /**
     * Calcule les totaux de commande (tous en Number, arrondis au centime).
     *  subtotal : somme des lignes
     *  discount : remise du bon d'achat
     *  value    : subtotal - discount (valeur articles, utilisée pour GA4 "value")
     *  shipping : frais de port (standard offert si value >= 50 €)
     *  total    : value + shipping (montant payé)
     *  tax      : TVA 20% incluse dans le total (prix affichés TTC)
     */
    computeTotals: function (subtotal, shippingId, couponCode) {
      var coupon = cart.validateCoupon(couponCode);
      var discount = coupon ? u.round2(subtotal * cart.COUPONS[coupon]) : 0;
      var value = u.round2(subtotal - discount);
      var method = cart.SHIPPING_METHODS[shippingId] || cart.SHIPPING_METHODS.standard;
      var shipping = method.freeFrom !== null && value >= method.freeFrom ? 0 : method.price;
      var total = u.round2(value + shipping);
      var tax = u.round2(total - total / 1.2);
      return {
        subtotal: u.round2(subtotal), discount: discount, value: value,
        shipping: shipping, total: total, tax: tax, coupon: coupon
      };
    }
  };

  // Synchronisation entre onglets : un autre onglet a modifié le panier
  global.addEventListener('storage', function (e) {
    if (e.key === KEY) global.dispatchEvent(new CustomEvent('cart:updated', { detail: { cart: read() } }));
  });

  Shop.cart = cart;
})(window);
