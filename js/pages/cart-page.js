/**
 * js/pages/cart-page.js : panier
 * Tracking :
 *  - view_cart au chargement (si panier non vide)
 *  - quantité +  => add_to_cart (delta)
 *  - quantité -  => remove_from_cart (delta)
 *  - suppression => remove_from_cart (quantité totale de la ligne)
 *  - begin_checkout est poussé sur checkout.html (voir checkout.js)
 */
(function (global) {
  'use strict';

  var Shop = global.Shop;
  var u = Shop.utils;
  var cart = Shop.cart;
  Shop.ui.init();

  var root = document.getElementById('cart-root');

  function lineHtml(line) {
    var p = line.product;
    var cat = u.getCategory(p.category);
    return '<li class="cart-line" data-id="' + p.id + '" style="--cat-tint:' + cat.tint + '">' +
      '<a class="cart-line-media" href="produit.html?id=' + p.id + '" tabindex="-1" aria-hidden="true"><img src="' + p.image + '" alt="" width="96" height="96"></a>' +
      '<div class="cart-line-info">' +
        '<p class="product-brand">' + u.escapeHtml(p.brand) + '</p>' +
        '<h2 class="cart-line-name"><a href="produit.html?id=' + p.id + '">' + u.escapeHtml(p.name) + '</a></h2>' +
        '<p class="product-meta">' + u.escapeHtml(p.contenance) + ' · ' + u.formatPrice(p.price) + ' l\u2019unité</p>' +
      '</div>' +
      '<div class="qty" role="group" aria-label="Quantité pour ' + u.escapeHtml(p.name) + '">' +
        '<button type="button" class="qty-btn" data-action="dec" aria-label="Diminuer la quantité">−</button>' +
        '<label class="visually-hidden" for="qty-' + p.id + '">Quantité</label>' +
        '<input id="qty-' + p.id + '" type="number" inputmode="numeric" min="0" max="' + p.stock + '" value="' + line.quantity + '" data-action="set">' +
        '<button type="button" class="qty-btn" data-action="inc" aria-label="Augmenter la quantité"' + (line.quantity >= p.stock ? ' disabled' : '') + '>+</button>' +
      '</div>' +
      '<p class="cart-line-total">' + u.formatPrice(line.lineTotal) + '</p>' +
      '<button type="button" class="link-btn" data-action="remove" aria-label="Supprimer ' + u.escapeHtml(p.name) + ' du panier">Supprimer</button>' +
    '</li>';
  }

  function render() {
    var lines = cart.getDetailedCart();
    if (!lines.length) {
      root.innerHTML =
        '<div class="empty-state"><h1>Votre panier est vide</h1>' +
        '<p>Parcourez nos soins et trouvez la formule adaptée à votre peau.</p>' +
        '<a class="btn" href="catalogue.html">Découvrir le catalogue</a></div>';
      return lines;
    }
    var totals = cart.computeTotals(cart.getCartTotal(), 'standard', null);
    var freeFrom = cart.SHIPPING_METHODS.standard.freeFrom;
    var remaining = u.round2(freeFrom - totals.value);
    var progress = Math.min(100, Math.round((totals.value / freeFrom) * 100));

    root.innerHTML =
      '<h1>Mon panier <span class="muted">(' + cart.getCount() + ')</span></h1>' +
      '<div class="cart-layout">' +
        '<ul class="cart-lines">' + lines.map(lineHtml).join('') + '</ul>' +
        '<aside class="summary" aria-labelledby="summary-title">' +
          '<h2 id="summary-title">Récapitulatif</h2>' +
          '<div class="free-ship">' +
            '<p>' + (remaining > 0 ? 'Plus que <strong>' + u.formatPrice(remaining) + '</strong> pour la livraison standard offerte.' : 'Livraison standard <strong>offerte</strong>.') + '</p>' +
            '<div class="progress" role="progressbar" aria-label="Progression vers la livraison offerte" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + progress + '"><span style="width:' + progress + '%"></span></div>' +
          '</div>' +
          '<dl class="totals">' +
            '<div><dt>Sous-total</dt><dd>' + u.formatPrice(totals.subtotal) + '</dd></div>' +
            '<div><dt>Livraison standard</dt><dd>' + (totals.shipping === 0 ? 'Offerte' : u.formatPrice(totals.shipping)) + '</dd></div>' +
            '<div class="totals-grand"><dt>Total</dt><dd>' + u.formatPrice(totals.total) + '</dd></div>' +
          '</dl>' +
          '<p class="muted small">TVA incluse. Mode de livraison et bon d\u2019achat à choisir à l\u2019étape suivante.</p>' +
          '<a class="btn btn--large btn--block" href="checkout.html" id="checkout-btn">Passer commande</a>' +
          '<a class="link-btn" href="catalogue.html">Continuer mes achats</a>' +
        '</aside>' +
      '</div>';
    return lines;
  }

  /** Applique une nouvelle quantité et pousse l'événement correspondant au delta */
  function setQuantity(id, qty) {
    var product = u.getProduct(id);
    var res = cart.updateQuantity(id, qty);
    if (res.delta > 0) Shop.tracking.addToCart(product, res.delta);
    if (res.delta < 0) Shop.tracking.removeFromCart(product, -res.delta);
    if (Number(qty) > product.stock) Shop.ui.toast('Quantité limitée au stock disponible (' + product.stock + ').', { type: 'error' });
    if (res.quantity === 0 && res.delta < 0) Shop.ui.toast(product.name + ' retiré du panier.');
    render();
    // Garder le focus sur la ligne modifiée (accessibilité clavier)
    var input = document.getElementById('qty-' + id);
    if (input && document.activeElement === document.body) input.focus();
  }

  root.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-action]');
    if (!btn || btn.tagName === 'INPUT') return;
    var lineEl = btn.closest('.cart-line');
    if (!lineEl) return;
    var id = lineEl.getAttribute('data-id');
    var current = Number(document.getElementById('qty-' + id).value);
    var action = btn.getAttribute('data-action');
    if (action === 'inc') setQuantity(id, current + 1);
    if (action === 'dec') setQuantity(id, current - 1);
    if (action === 'remove') {
      var product = u.getProduct(id);
      var removed = cart.removeFromCart(id);
      Shop.tracking.removeFromCart(product, removed);
      Shop.ui.toast(product.name + ' retiré du panier.');
      render();
    }
  });

  root.addEventListener('change', function (e) {
    if (e.target.getAttribute('data-action') !== 'set') return;
    var id = e.target.closest('.cart-line').getAttribute('data-id');
    setQuantity(id, e.target.value);
  });

  // Synchronisation si le panier change dans un autre onglet
  global.addEventListener('storage', function (e) {
    if (e.key === cart.KEY) render();
  });

  var initial = render();
  Shop.tracking.viewCart(initial);
})(window);
