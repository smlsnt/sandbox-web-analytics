/**
 * js/pages/checkout.js : faux checkout
 * ------------------------------------------------------------------
 * Validation côté client des coordonnées et de l'adresse UNIQUEMENT.
 * Les champs carte bancaire sont décoratifs :
 *   - pas d'attribut name => jamais sérialisés avec le formulaire
 *   - jamais lus par ce script, jamais stockés, jamais loggés, jamais
 *     poussés dans le dataLayer
 *   - seul le mode de paiement choisi est conservé ("carte_factice", ...)
 *
 * Tracking :
 *  - begin_checkout : au chargement, une fois par contenu de panier
 *    (un rechargement avec le même panier ne le redéclenche pas)
 *  - add_shipping_info puis add_payment_info : à la validation réussie
 *  - purchase : sur confirmation.html (voir confirmation.js)
 */
(function (global) {
  'use strict';

  var Shop = global.Shop;
  var u = Shop.utils;
  var cart = Shop.cart;
  Shop.ui.init();

  var ORDER_KEY = 'sandbox_last_order';
  var CHECKOUT_SIG_KEY = 'sandbox_checkout_signature';

  var PAYMENT_TYPES = {
    carte_factice: 'Carte bancaire (factice)',
    paiement_livraison: 'Paiement à la livraison',
    bon_achat: 'Bon d\u2019achat de test'
  };

  var root = document.getElementById('checkout-root');
  var lines = cart.getDetailedCart();

  if (!lines.length) {
    root.innerHTML =
      '<div class="empty-state"><h1>Votre panier est vide</h1>' +
      '<p>Ajoutez des produits avant de passer commande.</p>' +
      '<a class="btn" href="catalogue.html">Voir le catalogue</a></div>';
    return;
  }

  /* ---------- begin_checkout (anti double envoi) ---------- */
  (function () {
    var signature = JSON.stringify(cart.getCart());
    var stored = null;
    try { stored = sessionStorage.getItem(CHECKOUT_SIG_KEY); } catch (e) { /* ignoré */ }
    if (stored !== signature) {
      Shop.tracking.beginCheckout(lines);
      try { sessionStorage.setItem(CHECKOUT_SIG_KEY, signature); } catch (e) { /* ignoré */ }
    }
  })();

  /* ---------- État de la page ---------- */
  var state = { shipping: 'standard', payment: 'carte_factice', coupon: null };

  /* ---------- Récapitulatif ---------- */
  function renderSummary() {
    var totals = cart.computeTotals(cart.getCartTotal(), state.shipping, state.coupon);
    document.getElementById('summary-lines').innerHTML = lines.map(function (l) {
      return '<li><img src="' + l.product.image + '" alt="" width="56" height="56">' +
        '<span class="summary-line-name">' + u.escapeHtml(l.product.name) + '<span class="muted small">' + u.escapeHtml(l.product.contenance) + ' · Qté ' + l.quantity + '</span></span>' +
        '<span>' + u.formatPrice(l.lineTotal) + '</span></li>';
    }).join('');
    document.getElementById('summary-totals').innerHTML =
      '<div><dt>Sous-total</dt><dd>' + u.formatPrice(totals.subtotal) + '</dd></div>' +
      (totals.discount ? '<div class="totals-discount"><dt>Bon d\u2019achat ' + totals.coupon + '</dt><dd>-' + u.formatPrice(totals.discount) + '</dd></div>' : '') +
      '<div><dt>Livraison</dt><dd>' + (totals.shipping === 0 ? 'Offerte' : u.formatPrice(totals.shipping)) + '</dd></div>' +
      '<div class="totals-grand"><dt>Total</dt><dd>' + u.formatPrice(totals.total) + '</dd></div>' +
      '<div class="muted small"><dt>dont TVA (20%)</dt><dd>' + u.formatPrice(totals.tax) + '</dd></div>';
    // Libellé dynamique de la livraison standard (offerte ou non)
    document.getElementById('standard-price').textContent =
      cart.computeTotals(cart.getCartTotal(), 'standard', state.coupon).shipping === 0 ? 'Offerte' : '4,90 €';
    return totals;
  }

  /* ---------- Livraison ---------- */
  document.querySelectorAll('input[name="shipping"]').forEach(function (radio) {
    radio.addEventListener('change', function () {
      state.shipping = radio.value;
      renderSummary();
    });
  });

  /* ---------- Paiement ---------- */
  var cardBlock = document.getElementById('card-block');
  var couponBlock = document.getElementById('coupon-block');
  var couponInput = document.getElementById('coupon-code');
  var couponMsg = document.getElementById('coupon-msg');

  function updatePaymentBlocks() {
    cardBlock.hidden = state.payment !== 'carte_factice';
    couponBlock.hidden = state.payment !== 'bon_achat';
    if (state.payment !== 'bon_achat' && state.coupon) {
      // Le bon d'achat est lié à ce mode de paiement : on le retire
      state.coupon = null;
      couponMsg.textContent = '';
      couponMsg.className = 'field-hint';
    }
    renderSummary();
  }
  document.querySelectorAll('input[name="payment"]').forEach(function (radio) {
    radio.addEventListener('change', function () {
      state.payment = radio.value;
      updatePaymentBlocks();
    });
  });

  document.getElementById('coupon-apply').addEventListener('click', function () {
    var code = cart.validateCoupon(couponInput.value);
    if (code) {
      state.coupon = code;
      couponMsg.textContent = 'Code ' + code + ' appliqué : -10% sur vos articles.';
      couponMsg.className = 'field-hint field-hint--ok';
    } else {
      state.coupon = null;
      couponMsg.textContent = couponInput.value.trim() ? 'Code non reconnu. Essayez TEST10.' : 'Saisissez un code.';
      couponMsg.className = 'field-hint field-hint--error';
    }
    renderSummary();
  });
  couponInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      document.getElementById('coupon-apply').click();
    }
  });

  /*
   * Masque visuel du numéro de carte (groupes de 4 chiffres).
   * Code d'INTERFACE uniquement : la valeur est relue dans le champ pour
   * être reformatée dans ce même champ, puis immédiatement oubliée.
   * Rien n'est conservé dans une variable, stocké, loggé ou transmis.
   */
  document.getElementById('cc-number').addEventListener('input', function (e) {
    var el = e.target;
    el.value = el.value.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ');
  });
  document.getElementById('cc-exp').addEventListener('input', function (e) {
    var el = e.target;
    el.value = el.value.replace(/\D/g, '').slice(0, 4).replace(/^(\d{2})(\d)/, '$1/$2');
  });

  /* ---------- Validation (coordonnées + adresse uniquement) ---------- */
  var form = document.getElementById('checkout-form');
  var RULES = {
    firstname: { test: function (v) { return /^[\p{L}][\p{L}' -]{1,}$/u.test(v); }, msg: 'Indiquez votre prénom (2 caractères minimum, lettres uniquement).' },
    lastname: { test: function (v) { return /^[\p{L}][\p{L}' -]{1,}$/u.test(v); }, msg: 'Indiquez votre nom (2 caractères minimum, lettres uniquement).' },
    email: { test: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }, msg: 'Indiquez une adresse email valide (ex. prenom@exemple.fr).' },
    phone: { test: function (v) { return /^(?:\+33\s?[1-9]|0[1-9])(?:[\s.-]?\d{2}){4}$/.test(v); }, msg: 'Indiquez un numéro français à 10 chiffres (ex. 06 12 34 56 78).' },
    address: { test: function (v) { return v.length >= 5; }, msg: 'Indiquez votre adresse (numéro et rue).' },
    zip: { test: function (v) { return /^\d{5}$/.test(v); }, msg: 'Le code postal doit contenir exactement 5 chiffres.' },
    city: { test: function (v) { return /^[\p{L}][\p{L}' -]{1,}$/u.test(v); }, msg: 'Indiquez votre ville.' }
  };
  var submitted = false;

  /** Valide un champ nommé ; affiche ou masque son message inline */
  function validateField(name) {
    var input = form.elements[name];
    var value = input.value.trim();
    var ok = RULES[name].test(value);
    var err = document.getElementById('err-' + name);
    input.setAttribute('aria-invalid', ok ? 'false' : 'true');
    err.textContent = ok ? '' : RULES[name].msg;
    return ok;
  }

  Object.keys(RULES).forEach(function (name) {
    form.elements[name].addEventListener('blur', function () {
      if (submitted || form.elements[name].value.trim()) validateField(name);
    });
    form.elements[name].addEventListener('input', function () {
      if (form.elements[name].getAttribute('aria-invalid') === 'true') validateField(name);
    });
  });

  /* ---------- Numéro de commande CMD-AAAAMMJJ-XXXX ---------- */
  function orderNumber() {
    var d = new Date();
    var date = d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sans 0/O/1/I ambigus
    var rnd = new Uint32Array(4);
    (global.crypto || global.msCrypto).getRandomValues(rnd);
    var suffix = Array.prototype.map.call(rnd, function (n) { return chars[n % chars.length]; }).join('');
    return 'CMD-' + date + '-' + suffix;
  }

  /* ---------- Soumission ---------- */
  var processing = false;
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (processing) return; // anti double clic
    submitted = true;

    var invalid = Object.keys(RULES).filter(function (name) { return !validateField(name); });
    var summaryErr = document.getElementById('form-errors');
    if (invalid.length) {
      summaryErr.hidden = false;
      summaryErr.textContent = invalid.length + (invalid.length > 1 ? ' champs à corriger' : ' champ à corriger') + ' avant de valider la commande.';
      form.elements[invalid[0]].focus();
      return;
    }
    summaryErr.hidden = true;
    processing = true;

    var totals = renderSummary();
    var shippingMethod = cart.SHIPPING_METHODS[state.shipping];

    // Tracking : uniquement le palier de livraison et le TYPE de paiement
    Shop.tracking.addShippingInfo(lines, shippingMethod.tier, totals);
    Shop.tracking.addPaymentInfo(lines, state.payment, totals);

    // Commande stockée : aucune donnée de carte, données perso minimales (prénom pour le message)
    var order = {
      orderNumber: orderNumber(),
      createdAt: new Date().toISOString(),
      firstName: form.elements.firstname.value.trim(),
      shipping: { id: shippingMethod.id, label: shippingMethod.label, tier: shippingMethod.tier },
      paymentType: state.payment,
      paymentLabel: PAYMENT_TYPES[state.payment],
      lines: lines.map(function (l) {
        return {
          id: l.product.id, sku: l.product.sku, name: l.product.name, brand: l.product.brand,
          category: l.product.category, contenance: l.product.contenance, image: l.product.image,
          price: l.product.price, quantity: l.quantity, lineTotal: l.lineTotal
        };
      }),
      totals: totals,
      tracked: false // passe à true après l'envoi de purchase (anti double envoi)
    };

    // Simulation du paiement : spinner 1,5 s, message, puis redirection
    var overlay = document.getElementById('payment-overlay');
    var overlayText = document.getElementById('payment-overlay-text');
    overlay.hidden = false;
    form.querySelector('button[type="submit"]').disabled = true;

    setTimeout(function () {
      overlay.classList.add('is-success');
      overlayText.textContent = 'Paiement accepté (simulation)';
      u.writeJSON(localStorage, ORDER_KEY, order);
      cart.clearCart();
      try { sessionStorage.removeItem(CHECKOUT_SIG_KEY); } catch (err) { /* ignoré */ }
      setTimeout(function () {
        global.location.href = 'confirmation.html';
      }, 900);
    }, 1500);
  });

  /* ---------- Rendu initial ---------- */
  updatePaymentBlocks();
})(window);
