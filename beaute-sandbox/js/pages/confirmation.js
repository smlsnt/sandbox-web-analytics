/**
 * js/pages/confirmation.js : confirmation de commande
 * Lit "sandbox_last_order", vide le panier, pousse purchase UNE seule fois.
 * Protection anti double envoi : flag order.tracked persisté en localStorage.
 * Un rechargement de la page réaffiche la commande sans renvoyer purchase.
 */
(function (global) {
  'use strict';

  var Shop = global.Shop;
  var u = Shop.utils;
  var ORDER_KEY = 'sandbox_last_order';
  Shop.ui.init();

  // Vidage du panier (idempotent : déjà fait au checkout, sécurité si accès direct)
  if (Shop.cart.getCount() > 0) Shop.cart.clearCart();

  var root = document.getElementById('confirmation-root');
  var order = u.readJSON(localStorage, ORDER_KEY, null);

  if (!order || !order.orderNumber || !Array.isArray(order.lines)) {
    root.innerHTML =
      '<div class="empty-state"><h1>Aucune commande récente</h1>' +
      '<p>Aucune commande n\u2019a été trouvée sur ce navigateur.</p>' +
      '<a class="btn" href="catalogue.html">Voir le catalogue</a></div>';
    return;
  }

  /* ---------- purchase (une seule fois par commande) ---------- */
  if (!order.tracked) {
    Shop.tracking.purchase(order);
    order.tracked = true;
    order.trackedAt = new Date().toISOString();
    u.writeJSON(localStorage, ORDER_KEY, order);
  }

  var t = order.totals;
  var date = new Date(order.createdAt).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' });

  root.innerHTML =
    '<div class="confirmation-head">' +
      '<span class="confirmation-icon">' + Shop.ui.ICONS.check + '</span>' +
      '<h1>Merci ' + u.escapeHtml(order.firstName || '') + ', votre commande est confirmée</h1>' +
      '<p>Numéro de commande : <strong class="order-number">' + u.escapeHtml(order.orderNumber) + '</strong></p>' +
      '<p class="muted">Passée le ' + date + '. Ceci est une simulation : aucune commande réelle, aucun prélèvement.</p>' +
    '</div>' +
    '<div class="cart-layout">' +
      '<section class="confirmation-lines" aria-labelledby="recap-title">' +
        '<h2 id="recap-title">Récapitulatif</h2>' +
        '<ul class="summary-lines">' + order.lines.map(function (l) {
          return '<li><img src="' + l.image + '" alt="" width="56" height="56">' +
            '<span class="summary-line-name">' + u.escapeHtml(l.name) + '<span class="muted small">' + u.escapeHtml(l.brand) + ' · ' + u.escapeHtml(l.contenance) + ' · Qté ' + l.quantity + '</span></span>' +
            '<span>' + u.formatPrice(l.lineTotal) + '</span></li>';
        }).join('') + '</ul>' +
      '</section>' +
      '<aside class="summary">' +
        '<h2>Détails</h2>' +
        '<dl class="totals">' +
          '<div><dt>Livraison</dt><dd>' + u.escapeHtml(order.shipping.label) + '</dd></div>' +
          '<div><dt>Paiement</dt><dd>' + u.escapeHtml(order.paymentLabel) + '</dd></div>' +
          '<div><dt>Sous-total</dt><dd>' + u.formatPrice(t.subtotal) + '</dd></div>' +
          (t.discount ? '<div class="totals-discount"><dt>Bon d\u2019achat ' + u.escapeHtml(t.coupon) + '</dt><dd>-' + u.formatPrice(t.discount) + '</dd></div>' : '') +
          '<div><dt>Frais de livraison</dt><dd>' + (t.shipping === 0 ? 'Offerts' : u.formatPrice(t.shipping)) + '</dd></div>' +
          '<div class="totals-grand"><dt>Total payé</dt><dd>' + u.formatPrice(t.total) + '</dd></div>' +
          '<div class="muted small"><dt>dont TVA (20%)</dt><dd>' + u.formatPrice(t.tax) + '</dd></div>' +
        '</dl>' +
        '<a class="btn btn--block" href="index.html">Retour à l\u2019accueil</a>' +
      '</aside>' +
    '</div>';
})(window);
