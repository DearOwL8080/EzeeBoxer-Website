// =============================================
// EzeeBoxer Brand — script.js  ✦ PREMIUM EDITION
// Auto BestSeller · Luxury Animations · Popup Notifications
// =============================================

'use strict';

// ─── CONFIG ───────────────────────────────────────────────────────────────────
const CONFIG = {
  WHATSAPP_NUMBER: '255613959899',
  TOAST_DURATION: 3000,
  VIEW_MORE_STEP: 6,
  SEARCH_DEBOUNCE_MS: 280,
  STORAGE_KEY: 'ezeeboxer_cart',
  SALES_KEY: 'ezeeboxer_sales',
  BESTSELLER_THRESHOLD: 3,          // orders needed to earn 🏆 badge
  POPUP_DELAY_MS: 4000,             // first popup after 4s
  POPUP_INTERVAL_MS: 18000,         // repeat every 18s
  RECENT_BUYERS: [                  // simulated social proof names
    'Amina', 'Juma', 'Fatuma', 'Hassan', 'Mariam',
    'Khalid', 'Zuwena', 'Baraka', 'Saidi', 'Rehema',
    'Erick', 'Neema', 'Omari', 'Lulu', 'Daudi',
  ],
};

// ─── UTILITY ──────────────────────────────────────────────────────────────────
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

function escapeHTML(str) {
  return String(str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function formatPrice(n) {
  return `Tsh ${Number(n).toLocaleString('sw-TZ')}`;
}

function randomFrom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function debounce(fn, ms) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

// ─── SALES TRACKER ────────────────────────────────────────────────────────────
// Persists order counts per product to localStorage
const SalesTracker = (() => {
  let data = {};

  function load() {
    try { data = JSON.parse(localStorage.getItem(CONFIG.SALES_KEY)) || {}; }
    catch { data = {}; }
  }

  function save() {
    localStorage.setItem(CONFIG.SALES_KEY, JSON.stringify(data));
  }

  function record(brand, qty = 1) {
    data[brand] = (data[brand] || 0) + qty;
    save();
  }

  function getCount(brand) { return data[brand] || 0; }

  function isBestSeller(brand) {
    return getCount(brand) >= CONFIG.BESTSELLER_THRESHOLD;
  }

  function getTopBrands(n = 5) {
    return Object.entries(data)
      .sort((a, b) => b[1] - a[1])
      .slice(0, n)
      .map(([brand]) => brand);
  }

  return { load, record, getCount, isBestSeller, getTopBrands };
})();

// ─── STATE (CART) ─────────────────────────────────────────────────────────────
const State = (() => {
  let cart = [];

  function load() {
    try { cart = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEY)) || []; }
    catch { cart = []; }
  }

  function save() {
    localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(cart));
  }

  function getCart() { return [...cart]; }

  function addItem(brand, price, size = '') {
    const existing = cart.find(i => i.brand === brand && i.size === size);
    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({ id: Date.now(), brand, price: Number(price), size, qty: 1 });
    }
    save();
  }

  function removeItem(id) {
    cart = cart.filter(i => i.id !== id);
    save();
  }

  function updateQty(id, delta) {
    const item = cart.find(i => i.id === id);
    if (!item) return;
    item.qty = Math.max(0, item.qty + delta);
    if (item.qty === 0) removeItem(id);
    else save();
  }

  function clearCart() { cart = []; save(); }
  function getTotal() { return cart.reduce((s, i) => s + i.price * i.qty, 0); }
  function getTotalItems() { return cart.reduce((s, i) => s + i.qty, 0); }

  return { load, getCart, addItem, removeItem, updateQty, clearCart, getTotal, getTotalItems };
})();

// ─── LUXURY TOAST ─────────────────────────────────────────────────────────────
const Toast = (() => {
  let timer = null;
  let el = null;

  function init() {
    el = $('#toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast';
      el.className = 'toast';
      document.body.appendChild(el);
    }
  }

  function show(msg, type = 'success', icon = '') {
    if (!el) init();
    clearTimeout(timer);
    el.innerHTML = `<span class="toast-icon">${icon}</span><span class="toast-msg">${msg}</span>`;
    el.className = `toast toast--${type} show`;

    // Shimmer sweep
    el.classList.add('shimmer');
    setTimeout(() => el.classList.remove('shimmer'), 800);

    timer = setTimeout(() => {
      el.classList.add('hide');
      setTimeout(() => { el.className = 'toast'; }, 400);
    }, CONFIG.TOAST_DURATION);
  }

  return { init, show };
})();

// ─── POPUP NOTIFICATION SYSTEM ────────────────────────────────────────────────
// Shows real-time style "Someone just bought X" notifications
const PopupNotifier = (() => {
  let popup = null;
  let intervalId = null;

  function init() {
    popup = document.createElement('div');
    popup.className = 'buyer-popup';
    popup.setAttribute('role', 'status');
    popup.setAttribute('aria-live', 'polite');
    popup.innerHTML = `
      <div class="buyer-popup__inner">
        <div class="buyer-popup__avatar">👤</div>
        <div class="buyer-popup__text">
          <strong class="buyer-popup__name"></strong>
          <span class="buyer-popup__action"></span>
          <em class="buyer-popup__time"></em>
        </div>
        <span class="buyer-popup__pulse"></span>
      </div>`;
    document.body.appendChild(popup);
  }

  function getProducts() {
    return $$('.card[data-brand]').map(c => ({
      brand: c.dataset.brand,
      price: c.dataset.price,
    }));
  }

  function show() {
    const products = getProducts();
    if (!products.length) return;

    const product = randomFrom(products);
    const buyer = randomFrom(CONFIG.RECENT_BUYERS);
    const emojis = ['🔥', '⭐', '💎', '👟', '🛒', '✨'];
    const mins = Math.floor(Math.random() * 9) + 1;

    popup.querySelector('.buyer-popup__name').textContent = buyer;
    popup.querySelector('.buyer-popup__action').textContent = `${randomFrom(emojis)} Amenunua ${product.brand}`;
    popup.querySelector('.buyer-popup__time').textContent = `Dakika ${mins} zilizopita`;

    popup.classList.add('visible');
    setTimeout(() => popup.classList.remove('visible'), 4500);
  }

  function start() {
    init();
    setTimeout(() => {
      show();
      intervalId = setInterval(show, CONFIG.POPUP_INTERVAL_MS);
    }, CONFIG.POPUP_DELAY_MS);
  }

  function stop() { clearInterval(intervalId); }

  return { start, stop };
})();

// ─── AUTO BEST SELLER ENGINE ──────────────────────────────────────────────────
const BestSellerEngine = (() => {

  function applyBadges() {
    const topBrands = new Set(SalesTracker.getTopBrands(5));

    $$('.card[data-brand]').forEach(card => {
      const brand = card.dataset.brand;
      const isBest = SalesTracker.isBestSeller(brand) || topBrands.has(brand);

      card.querySelector('.badge--bestseller')?.remove();

      if (isBest) {
        const badge = document.createElement('div');
        badge.className = 'badge--bestseller';
        badge.innerHTML = `🏆 Best Seller`;
        card.style.position = 'relative';
        card.prepend(badge);
        card.classList.add('is-bestseller');
      } else {
        card.classList.remove('is-bestseller');
      }
    });
  }

  function bump(brand) {
    SalesTracker.record(brand);
    applyBadges();
  }

  return { applyBadges, bump };
})();

// ─── CART UI ──────────────────────────────────────────────────────────────────
const CartUI = (() => {

  function updateBadge() {
    const el = $('#cart-count');
    const count = State.getTotalItems();
    if (!el) return;
    el.textContent = count;
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
    el.style.display = count === 0 ? 'none' : 'flex';
  }

  function render() {
    const container = $('#cartItems');
    if (!container) return;

    const cart = State.getCart();

    if (cart.length === 0) {
      container.innerHTML = `
        <div class="empty-cart">
          <div class="empty-cart__icon">🛒</div>
          <p>Cart yako iko empty</p>
          <small>Ongeza bidhaa uanze manunuzi</small>
        </div>`;
      updateSummary(0);
      return;
    }

    container.innerHTML = cart.map(item => `
      <div class="cart-item animate-in" data-id="${item.id}">
        <div class="cart-item__info">
          <strong>${escapeHTML(item.brand)}</strong>
          ${item.size ? `<span class="cart-item__size">Size: ${escapeHTML(item.size)}</span>` : ''}
          <span class="cart-item__unit">${formatPrice(item.price)} / moja</span>
        </div>
        <div class="cart-item__qty">
          <button class="qty-btn" onclick="CartActions.decQty(${item.id})" aria-label="Punguza">−</button>
          <span class="qty-num">${item.qty}</span>
          <button class="qty-btn" onclick="CartActions.incQty(${item.id})" aria-label="Ongeza">+</button>
        </div>
        <div class="cart-item__right">
          <span class="cart-item__total">${formatPrice(item.price * item.qty)}</span>
          <button class="cart-item__remove" onclick="CartActions.remove(${item.id})" aria-label="Ondoa">✕</button>
        </div>
      </div>
    `).join('');

    updateSummary(State.getTotal());
  }

  function updateSummary(total) {
    const el = $('#cartTotal');
    if (!el) return;
    el.textContent = formatPrice(total);
    el.classList.remove('total-updated');
    void el.offsetWidth;
    el.classList.add('total-updated');
  }

  function open() {
    const drawer = $('#cartDrawer');
    if (!drawer) return;
    render();
    drawer.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');

    let bd = $('#cart-backdrop');
    if (!bd) {
      bd = document.createElement('div');
      bd.id = 'cart-backdrop';
      bd.className = 'cart-backdrop';
      bd.onclick = close;
      document.body.appendChild(bd);
    }
    setTimeout(() => bd.classList.add('visible'), 10);
  }

  function close() {
    const drawer = $('#cartDrawer');
    if (!drawer) return;
    drawer.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
    const bd = $('#cart-backdrop');
    if (bd) {
      bd.classList.remove('visible');
      setTimeout(() => bd.remove(), 350);
    }
  }

  return { render, updateBadge, open, close };
})();

// ─── CART ACTIONS (Global API — called from inline HTML onclick) ───────────────
const CartActions = {
  add(brand, price, size = '') {
    State.addItem(brand, price, size);
    CartUI.updateBadge();
    CartUI.render();
    BestSellerEngine.bump(brand);
    LuxuryFX.cartPulse();
    Toast.show(`${escapeHTML(brand)} imeongezwa!`, 'success', '✨');
  },

  remove(id) {
    State.removeItem(id);
    CartUI.updateBadge();
    CartUI.render();
    Toast.show('Bidhaa imeondolewa', 'info', '🗑');
  },

  incQty(id) {
    State.updateQty(id, +1);
    CartUI.render();
    CartUI.updateBadge();
  },

  decQty(id) {
    State.updateQty(id, -1);
    CartUI.render();
    CartUI.updateBadge();
  },

  checkout() {
    const cart = State.getCart();
    if (cart.length === 0) {
      Toast.show('Cart yako iko empty!', 'warning', '⚠️');
      return;
    }

    // Record all items as sold → triggers best seller auto update
    cart.forEach(item => SalesTracker.record(item.brand, item.qty));
    BestSellerEngine.applyBadges();

    const lines = cart.map(i =>
      `- ${i.brand}${i.size ? ' (' + i.size + ')' : ''} x${i.qty}  ${formatPrice(i.price * i.qty)}`
    ).join('\n');
    const total = `\n\nJumla: ${formatPrice(State.getTotal())}`;
    const text = encodeURIComponent(`Habari! Nataka kuagiza:\n${lines}${total}`);
    window.open(`https://wa.me/${CONFIG.WHATSAPP_NUMBER}?text=${text}`, '_blank');
    Toast.show('Unakwenda WhatsApp...', 'success', '🚀');
  },
};

// ─── WHATSAPP — SINGLE PRODUCT ORDER ──────────────────────────────────────────
function orderWhatsApp(brand, price) {
  SalesTracker.record(brand);
  BestSellerEngine.applyBadges();
  const text = encodeURIComponent(`Habari, nataka kuagiza ${brand} - ${formatPrice(price)}`);
  window.open(`https://wa.me/${CONFIG.WHATSAPP_NUMBER}?text=${text}`, '_blank');
}

// ─── LUXURY FX ────────────────────────────────────────────────────────────────
const LuxuryFX = (() => {

  // Gold particle burst toward cart icon
  function cartPulse() {
    const icon = $('#cart-icon') || $('#cart-count') || $('[data-cart-icon]');
    if (!icon) return;
    const rect = icon.getBoundingClientRect();
    spawnParticles(rect.left + rect.width / 2, rect.top + rect.height / 2);
  }

  function spawnParticles(x, y) {
    const symbols = ['✦', '★', '◆', '•', '✸', '⬡'];
    for (let i = 0; i < 9; i++) {
      const p = document.createElement('span');
      p.className = 'luxury-particle';
      p.textContent = randomFrom(symbols);
      const angle = (i / 9) * 360;
      const dist = 38 + Math.random() * 35;
      p.style.cssText = `
        left:${x}px; top:${y}px;
        --dx:${Math.cos(angle * Math.PI / 180) * dist}px;
        --dy:${Math.sin(angle * Math.PI / 180) * dist}px;
        animation-delay:${i * 28}ms;
      `;
      document.body.appendChild(p);
      setTimeout(() => p.remove(), 1000);
    }
  }

  // Cards fade + slide in as they enter viewport
  function initScrollReveal() {
    if (!('IntersectionObserver' in window)) {
      $$('.card').forEach(c => c.classList.add('revealed'));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((e, idx) => {
        if (e.isIntersecting) {
          setTimeout(() => e.target.classList.add('revealed'), idx * 55);
          observer.unobserve(e.target);
        }
      });
    }, { threshold: 0.10 });

    $$('.card').forEach(c => {
      c.classList.add('will-reveal');
      observer.observe(c);
    });
  }

  // Periodic gold shimmer on bestseller cards
  function initBestsellerShimmer() {
    setInterval(() => {
      $$('.is-bestseller').forEach(card => {
        card.classList.add('gold-flash');
        setTimeout(() => card.classList.remove('gold-flash'), 700);
      });
    }, 5000);
  }

  // Subtle gold cursor trail — desktop only
  function initCursorTrail() {
    if (window.matchMedia('(pointer: coarse)').matches) return;
    let last = 0;
    document.addEventListener('mousemove', (e) => {
      const now = Date.now();
      if (now - last < 40) return; // throttle
      last = now;
      const dot = document.createElement('span');
      dot.className = 'cursor-trail';
      dot.style.cssText = `left:${e.clientX}px;top:${e.clientY}px`;
      document.body.appendChild(dot);
      setTimeout(() => dot.remove(), 650);
    });
  }

  return { cartPulse, initScrollReveal, initBestsellerShimmer, initCursorTrail };
})();

// ─── SEARCH & FILTER ──────────────────────────────────────────────────────────
function filterProducts() {
  const search = ($('#searchInput')?.value || '').toLowerCase().trim();
  const price = $('#filterPrice')?.value || '';
  const size = $('#filterSize')?.value || '';
  let visible = 0;

  $$('.card').forEach(card => {
    const match =
      (!search || (card.dataset.brand || '').toLowerCase().includes(search)) &&
      (!price || price === card.dataset.price) &&
      (!size || (card.dataset.size || '').includes(size));

    card.style.display = match ? '' : 'none';
    if (match) visible++;
  });

  // Empty state
  let msg = $('#noResultsMsg');
  if (visible === 0 && !msg) {
    msg = document.createElement('p');
    msg.id = 'noResultsMsg';
    msg.className = 'no-results';
    msg.textContent = '🔍 Bidhaa haikupatikana. Jaribu tena.';
    ($('.products-grid') || $('.cards-container'))?.insertAdjacentElement('afterend', msg);
  } else if (visible > 0 && msg) {
    msg.remove();
  }
}

const debouncedFilter = debounce(filterProducts, CONFIG.SEARCH_DEBOUNCE_MS);

// ─── VIEW MORE ────────────────────────────────────────────────────────────────
function viewMore() {
  const hidden = $$('.card.hidden');
  hidden.slice(0, CONFIG.VIEW_MORE_STEP).forEach((card, i) => {
    setTimeout(() => {
      card.classList.remove('hidden');
      card.classList.add('card-enter');
      setTimeout(() => card.classList.remove('card-enter'), 550);
    }, i * 75);
  });

  if (hidden.length <= CONFIG.VIEW_MORE_STEP) {
    const btn = $('#viewMoreBtn');
    if (btn) {
      btn.style.opacity = '0';
      setTimeout(() => (btn.style.display = 'none'), 400);
    }
  }
}

// ─── HAMBURGER / NAV ──────────────────────────────────────────────────────────
function toggleMenu() {
  const nav = $('#navLinks');
  if (!nav) return;
  const isOpen = nav.classList.toggle('open');
  ($('#menuToggle') || $('.hamburger'))?.classList.toggle('active', isOpen);
}

document.addEventListener('click', (e) => {
  const nav = $('#navLinks');
  const btn = $('#menuToggle') || $('.hamburger');
  if (nav?.classList.contains('open') && !nav.contains(e.target) && !btn?.contains(e.target)) {
    nav.classList.remove('open');
    btn?.classList.remove('active');
  }
});

// ─── GLOBALLY EXPOSED FUNCTIONS (for HTML onclick) ────────────────────────────
function openCart() { CartUI.open(); }
function closeCart() { CartUI.close(); }
function checkoutCart() { CartActions.checkout(); }
function addToCart(brand, price, size) { CartActions.add(brand, price, size); }

// ─── CSS INJECTION — all dynamic luxury styles ─────────────────────────────────
(function injectStyles() {
  const s = document.createElement('style');
  s.textContent = `
    /* ═══ LUXURY PARTICLE ═══════════════════════════════════════════════════ */
    .luxury-particle {
      position: fixed; pointer-events: none; z-index: 9999;
      font-size: 13px; color: #c9a84c;
      transform: translate(-50%,-50%);
      animation: particle-burst 0.9s ease-out forwards;
    }
    @keyframes particle-burst {
      0%   { opacity:1; transform:translate(-50%,-50%) translate(0,0) scale(1.2); }
      100% { opacity:0; transform:translate(-50%,-50%) translate(var(--dx),var(--dy)) scale(0.2); }
    }

    /* ═══ CURSOR TRAIL ══════════════════════════════════════════════════════ */
    .cursor-trail {
      position: fixed; pointer-events: none; z-index: 9998;
      width: 5px; height: 5px; border-radius: 50%;
      background: radial-gradient(circle, rgba(201,168,76,0.8), transparent 70%);
      transform: translate(-50%,-50%);
      animation: trail-fade 0.65s ease-out forwards;
    }
    @keyframes trail-fade {
      0%   { opacity:.8; transform:translate(-50%,-50%) scale(1); }
      100% { opacity:0;  transform:translate(-50%,-50%) scale(0.1); }
    }

    /* ═══ BEST SELLER BADGE ════════════════════════════════════════════════ */
    .badge--bestseller {
      position: absolute; top:10px; left:10px; z-index:10;
      background: linear-gradient(135deg,#8b6914,#ffd700,#b8860b,#ffd700);
      background-size: 300% auto;
      color: #1a1000; font-size:11px; font-weight:800;
      letter-spacing:.07em; padding:4px 11px; border-radius:20px;
      box-shadow: 0 2px 14px rgba(201,168,76,.55);
      animation: badge-shimmer 2.8s linear infinite, badge-in .4s cubic-bezier(.34,1.4,.64,1) both;
    }
    @keyframes badge-shimmer {
      0%   { background-position:0%; }
      100% { background-position:300%; }
    }
    @keyframes badge-in {
      from { opacity:0; transform:scale(.6) translateY(-8px); }
      to   { opacity:1; transform:scale(1) translateY(0); }
    }

    /* Bestseller card gold halo */
    .is-bestseller { box-shadow: 0 0 0 2px rgba(201,168,76,.3); }
    .is-bestseller.gold-flash {
      animation: gold-flash 0.7s ease-out;
    }
    @keyframes gold-flash {
      0%  { box-shadow:0 0 0 0 rgba(201,168,76,0); }
      45% { box-shadow:0 0 0 8px rgba(201,168,76,.5); }
      100%{ box-shadow:0 0 0 2px rgba(201,168,76,.3); }
    }

    /* ═══ BUYER POPUP ═══════════════════════════════════════════════════════ */
    .buyer-popup {
      position: fixed; bottom:24px; left:20px; z-index:9997;
      transform: translateY(130%) scale(.9);
      opacity: 0;
      transition: transform .55s cubic-bezier(.34,1.5,.64,1), opacity .38s ease;
      pointer-events: none;
    }
    .buyer-popup.visible {
      transform: translateY(0) scale(1);
      opacity: 1;
      pointer-events: auto;
    }
    .buyer-popup__inner {
      display: flex; align-items: center; gap: 12px;
      background: rgba(12,9,5,.95);
      border: 1px solid rgba(201,168,76,.38);
      border-radius: 14px;
      padding: 13px 16px;
      box-shadow: 0 10px 45px rgba(0,0,0,.65), inset 0 1px 0 rgba(201,168,76,.12);
      backdrop-filter: blur(14px);
      min-width: 240px; max-width: 295px;
    }
    .buyer-popup__avatar {
      width:38px; height:38px; border-radius:50%; flex-shrink:0;
      background: linear-gradient(135deg,#c9a84c,#6b4f0a);
      display:flex; align-items:center; justify-content:center;
      font-size:18px;
    }
    .buyer-popup__text { display:flex; flex-direction:column; gap:2px; flex:1; min-width:0; }
    .buyer-popup__name   { color:#f0d070; font-size:13px; font-weight:700; }
    .buyer-popup__action { color:#e0e0e0; font-size:12px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .buyer-popup__time   { color:#777; font-size:11px; font-style:normal; }
    .buyer-popup__pulse  {
      width:9px; height:9px; border-radius:50%; background:#4caf50; flex-shrink:0;
      animation: pulse-live 1.3s ease-in-out infinite;
    }
    @keyframes pulse-live {
      0%,100%{ transform:scale(1); opacity:1; }
      50%    { transform:scale(1.6); opacity:.55; }
    }

    /* ═══ TOAST ═════════════════════════════════════════════════════════════ */
    .toast {
      position: fixed; top:18px; right:18px; z-index:10000;
      display: flex; align-items:center; gap:10px;
      background: rgba(8,6,3,.96);
      border: 1px solid rgba(201,168,76,.42);
      color: #f5e8c0; padding:13px 20px; border-radius:12px;
      font-size:14px; font-weight:600; letter-spacing:.02em;
      box-shadow: 0 8px 36px rgba(0,0,0,.6);
      backdrop-filter: blur(12px);
      transform: translateX(120%) scale(.88);
      opacity: 0; overflow: hidden;
      transition: transform .44s cubic-bezier(.34,1.5,.64,1), opacity .3s ease;
      pointer-events: none;
    }
    .toast.show  { transform:translateX(0) scale(1); opacity:1; }
    .toast.hide  { transform:translateX(115%) scale(.85); opacity:0; }
    .toast--success{ border-color:rgba(76,175,80,.5); }
    .toast--warning{ border-color:rgba(255,193,7,.5); }
    .toast--info   { border-color:rgba(100,181,246,.4); }
    .toast-icon { font-size:18px; flex-shrink:0; }
    .toast.shimmer::after {
      content:''; position:absolute; inset:0; border-radius:inherit;
      background:linear-gradient(90deg,transparent 0%,rgba(201,168,76,.18) 50%,transparent 100%);
      animation: shimmer-sweep .8s ease-out forwards;
    }
    @keyframes shimmer-sweep {
      from{ transform:translateX(-100%); }
      to  { transform:translateX(100%); }
    }

    /* ═══ CART BADGE POP ════════════════════════════════════════════════════ */
    @keyframes badge-pop {
      0%  { transform:scale(1); }
      40% { transform:scale(1.5); }
      70% { transform:scale(.88); }
      100%{ transform:scale(1); }
    }
    #cart-count.pop { animation: badge-pop .46s cubic-bezier(.36,.07,.19,.97); }

    /* ═══ CART TOTAL GLOW ═══════════════════════════════════════════════════ */
    @keyframes total-glow {
      0%  { color:#ffd700; text-shadow:0 0 14px rgba(201,168,76,.9); }
      100%{ color:inherit; text-shadow:none; }
    }
    .total-updated { animation:total-glow .75s ease-out; }

    /* ═══ CART ITEM SLIDE IN ════════════════════════════════════════════════ */
    @keyframes item-slide {
      from{ opacity:0; transform:translateX(22px); }
      to  { opacity:1; transform:translateX(0); }
    }
    .cart-item.animate-in { animation:item-slide .35s ease-out; }

    /* ═══ SCROLL REVEAL ═════════════════════════════════════════════════════ */
    .card.will-reveal {
      opacity:0; transform:translateY(30px);
      transition: opacity .58s ease, transform .58s cubic-bezier(.25,.8,.25,1);
    }
    .card.revealed { opacity:1; transform:translateY(0); }

    /* ═══ VIEW MORE CARD ENTER ══════════════════════════════════════════════ */
    @keyframes card-enter {
      from{ opacity:0; transform:scale(.9) translateY(24px); }
      to  { opacity:1; transform:scale(1) translateY(0); }
    }
    .card.card-enter { animation:card-enter .52s cubic-bezier(.34,1.3,.64,1) both; }

    /* ═══ CART BACKDROP ═════════════════════════════════════════════════════ */
    .cart-backdrop {
      position:fixed; inset:0; z-index:998;
      background:rgba(0,0,0,0);
      transition:background .36s ease;
    }
    .cart-backdrop.visible { background:rgba(0,0,0,.6); }

    /* ═══ EMPTY / NO RESULTS ════════════════════════════════════════════════ */
    .empty-cart { text-align:center; padding:44px 20px; }
    .empty-cart__icon { font-size:52px; display:block; margin-bottom:14px; opacity:.45; }
    .empty-cart p  { color:#aaa; margin:4px 0; }
    .empty-cart small{ color:#666; font-size:12px; }
    .no-results { text-align:center; padding:40px 20px; color:#888; font-size:15px; }
  `;
  document.head.appendChild(s);
})();

// ─── INIT ─────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {

  State.load();
  SalesTracker.load();
  Toast.init();

  CartUI.updateBadge();
  BestSellerEngine.applyBadges();

  // Wire search + filters
  $('#searchInput')?.addEventListener('input', debouncedFilter);
  $('#filterPrice')?.addEventListener('change', filterProducts);
  $('#filterSize')?.addEventListener('change', filterProducts);

  // Luxury FX
  LuxuryFX.initScrollReveal();
  LuxuryFX.initBestsellerShimmer();
  LuxuryFX.initCursorTrail();

  // Social proof popups
  PopupNotifier.start();

  // ESC closes cart
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') CartUI.close();
  });

  console.log(
    '%c✦ EzeeBoxer Premium JS ✦',
    'color:#c9a84c;font-weight:900;font-size:15px;letter-spacing:.05em;'
  );
});
