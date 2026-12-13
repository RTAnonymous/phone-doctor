/* Phone Doctor - site logic. You normally don't need to edit this file.
   Shop details live in assets/js/config.js. */
(function () {
  "use strict";
  var C = window.PD_CONFIG || {};
  var LIVE = !!(C.appsScriptUrl && /^https:\/\/script\.google(usercontent)?\.com\//.test(C.appsScriptUrl));
  var CART_KEY = "pd_cart_v1";
  var products = [];
  var page = document.body.getAttribute("data-page") || "";

  /* ---------- helpers ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $all(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function money(n) { return (C.currency || "Rs") + " " + Math.round(Number(n) || 0).toLocaleString("en-PK"); }
  function num(v) { var n = Number(String(v == null ? "" : v).replace(/[^0-9.\-]/g, "")); return isFinite(n) ? n : 0; }
  function yes(v) { v = String(v == null ? "" : v).trim().toLowerCase(); return v === "" || v === "yes" || v === "y" || v === "true" || v === "1"; }
  function waLink(text) { return "https://wa.me/" + String(C.whatsappNumber || "").replace(/\D/g, "") + "?text=" + encodeURIComponent(text); }
  function toast(msg) {
    var t = $(".toast"); if (!t) { t = document.createElement("div"); t.className = "toast"; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("show"); clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove("show"); }, 2200);
  }
  function validPhone(p) { var d = String(p).replace(/\D/g, ""); return d.length >= 10 && d.length <= 13; }
  function safeImg(u) { u = String(u || "").trim(); return /^(https:\/\/|assets\/|images\/)/.test(u) ? u : ""; }

  /* ---------- icons ---------- */
  var I = {
    earbuds: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4a3 3 0 0 0-3 3v2a3 3 0 0 0 3 3h1V4z"/><path d="M8 12v7a1.5 1.5 0 0 1-3 0v-7"/><path d="M17 4a3 3 0 0 1 3 3v2a3 3 0 0 1-3 3h-1V4z"/><path d="M16 12v7a1.5 1.5 0 0 0 3 0v-7"/></svg>',
    handsfree: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M6 8.5c0 5 6 5 6 9.5M18 8.5c0 5-6 5-6 9.5"/><path d="M12 18v3"/><rect x="11" y="13" width="2" height="3" rx="1"/></svg>',
    headphones: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="7" rx="1.5"/><rect x="17" y="14" width="4" height="7" rx="1.5"/></svg>',
    chargers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="7" width="12" height="12" rx="2.5"/><path d="M9.5 7V3M14.5 7V3"/><path d="M12.5 10l-2 3.5h3l-2 3.5"/></svg>',
    cables: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="2" width="5" height="7" rx="1"/><path d="M5.5 9v3a5 5 0 0 0 5 5h3a5 5 0 0 0 5-5V9"/><rect x="16" y="2" width="5" height="7" rx="1"/></svg>',
    "screen-protectors": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M9 6l6 6M9 10l4 4"/><path d="M11 19h2"/></svg>',
    "back-covers": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="5.5" y="2" width="13" height="20" rx="3"/><rect x="8" y="4.5" width="4" height="5" rx="1.2"/><circle cx="10" cy="6" r=".6"/></svg>',
    "power-banks": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="3" width="12" height="18" rx="2.5"/><path d="M10 1.5h4"/><path d="M9 15h6M9 12h6M9 18h6"/></svg>',
    "smart-watches": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="6" width="12" height="12" rx="3"/><path d="M9 6l1-4h4l1 4M9 18l1 4h4l1-4"/><path d="M12 9.5V12l1.5 1.5"/></svg>',
    car: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l1.5-5h11L19 13"/><rect x="3" y="13" width="18" height="5" rx="1.5"/><circle cx="7" cy="18" r="1.5"/><circle cx="17" cy="18" r="1.5"/></svg>',
    holders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="2" width="9" height="14" rx="2"/><path d="M6 21h12M12 21l-3-5M12 21l3-5"/></svg>',
    speakers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="11" rx="5.5"/><circle cx="8.5" cy="12.5" r="2.5"/><circle cx="15.5" cy="12.5" r="2.5"/></svg>',
    memory: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7 2h8l3 3v17H7z"/><path d="M10 2v4M13 2v4"/><path d="M10 14h5"/></svg>',
    other: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
    android: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 11a7 7 0 0 1 14 0v7H5z"/><path d="M8 4.5L6.5 2.5M16 4.5l1.5-2"/><circle cx="9.5" cy="8.5" r=".7"/><circle cx="14.5" cy="8.5" r=".7"/></svg>',
    iphone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2" width="12" height="20" rx="3"/><rect x="10" y="3.5" width="4" height="1.5" rx=".75"/><path d="M10.5 19.5h3"/></svg>',
    keypad: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2" width="12" height="20" rx="2.5"/><rect x="8.5" y="4.5" width="7" height="5" rx="1"/><path d="M9 12.5h.01M12 12.5h.01M15 12.5h.01M9 15.5h.01M12 15.5h.01M15 15.5h.01M9 18.5h.01M12 18.5h.01M15 18.5h.01" stroke-width="2.2"/></svg>',
    wa: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3zm0 23.7a10.7 10.7 0 0 1-5.5-1.5l-.4-.2-3.9 1 1-3.8-.3-.4A10.7 10.7 0 1 1 16 26.7zm5.9-8c-.3-.2-1.9-1-2.2-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7 0a8.8 8.8 0 0 1-4.4-3.8c-.3-.6.3-.5.9-1.7.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6a1.2 1.2 0 0 0-.9.4 3.7 3.7 0 0 0-1.1 2.7 6.4 6.4 0 0 0 1.3 3.4 14.7 14.7 0 0 0 5.6 5c2.1.9 2.9 1 4 .8a3.4 3.4 0 0 0 2.2-1.6 2.8 2.8 0 0 0 .2-1.6c-.1-.2-.3-.3-.7-.5z"/></svg>'
  };
  var CATS = [
    ["earbuds", "Earbuds"], ["handsfree", "Handsfree"], ["headphones", "Headphones"],
    ["chargers", "Chargers"], ["cables", "Cables"], ["screen-protectors", "Screen Protectors"],
    ["back-covers", "Back Covers & Jelly Cases"], ["power-banks", "Power Banks"],
    ["smart-watches", "Smart Watches"], ["car", "Car Accessories"], ["holders", "Holders & Stands"],
    ["speakers", "Speakers"], ["memory", "Memory & OTG"], ["other", "Other"]
  ];
  function catLabel(id) { for (var i = 0; i < CATS.length; i++) if (CATS[i][0] === id) return CATS[i][1]; return id ? id.charAt(0).toUpperCase() + id.slice(1) : "Other"; }
  function catIcon(id) { return I[id] || I.other; }
  function imgHtml(p) { var u = safeImg(p.image); return u ? '<img src="' + esc(u) + '" alt="' + esc(p.name) + '" loading="lazy">' : catIcon(p.category); }

  /* ---------- layout (header / footer) ---------- */
  function layout() {
    var links = [["index.html", "Home", "home"], ["repairs.html", "Repairs", "repairs"], ["shop.html", "Shop", "shop"], ["contact.html", "Contact", "contact"]];
    var nav = links.map(function (l) { return '<li><a href="' + l[0] + '"' + (page === l[2] ? ' class="active"' : "") + ">" + l[1] + "</a></li>"; }).join("");
    var head = document.createElement("header");
    head.className = "site-header";
    head.innerHTML =
      (LIVE ? "" : '<div class="preview-bar">Preview mode: sample products and prices. Orders are not saved until the Google Sheet is connected.</div>') +
      '<div class="container nav">' +
      '<a class="logo" href="index.html" aria-label="' + esc(C.shopName) + ' home"><img src="assets/img/logo.svg" alt="' + esc(C.shopName) + '" width="211" height="40" onerror="this.outerHTML=\'<span class=logo-text>Phone <span>Doctor</span></span>\'"></a>' +
      '<ul class="nav-links" id="navLinks">' + nav + "</ul>" +
      '<div class="nav-actions"><button class="cart-btn" type="button" data-open-cart aria-label="Open cart">🛒 <span class="cart-count" id="cartCount">0</span></button>' +
      '<button class="menu-toggle" type="button" aria-label="Menu" id="menuToggle">☰</button></div></div>';
    document.body.insertBefore(head, document.body.firstChild);
    $("#menuToggle").addEventListener("click", function () { $("#navLinks").classList.toggle("open"); });

    var social = [["facebookUrl", "Facebook"], ["instagramUrl", "Instagram"], ["tiktokUrl", "TikTok"]]
      .filter(function (s) { return /^https:\/\//.test(C[s[0]] || ""); })
      .map(function (s) { return '<li><a href="' + esc(C[s[0]]) + '" target="_blank" rel="noopener">' + s[1] + "</a></li>"; }).join("");
    var foot = document.createElement("footer");
    foot.className = "site-footer";
    foot.innerHTML = '<div class="container"><div class="footer-grid">' +
      '<div><img class="footer-logo" src="assets/img/logo-dark.svg" alt="' + esc(C.shopName) + '" width="210" height="40"><p>' + esc(C.tagline) + ". Repairs for Android, iPhone and keypad phones, and accessories at fair prices.</p><p>📍 " + esc(C.address) + ", " + esc(C.city) + "</p></div>" +
      '<div><h4>Pages</h4><ul><li><a href="repairs.html">Book a repair</a></li><li><a href="shop.html">Shop accessories</a></li><li><a href="contact.html">Contact & hours</a></li></ul></div>' +
      "<div><h4>Contact</h4><ul><li>📞 " + esc(C.phoneDisplay) + '</li><li><a href="' + waLink("Assalam o Alaikum, I have a question.") + '" target="_blank" rel="noopener">💬 WhatsApp us</a></li>' + social + "</ul></div>" +
      '</div><div class="copy">© ' + new Date().getFullYear() + " " + esc(C.shopName) + ". All rights reserved.</div></div>";
    document.body.appendChild(foot);

    var wa = document.createElement("a");
    wa.className = "wa-float"; wa.target = "_blank"; wa.rel = "noopener"; wa.setAttribute("aria-label", "Chat on WhatsApp");
    wa.href = waLink("Assalam o Alaikum " + C.shopName + ", I have a question.");
    wa.innerHTML = I.wa;
    document.body.appendChild(wa);

    // cart drawer
    var bg = document.createElement("div"); bg.className = "drawer-bg"; bg.id = "drawerBg";
    var dr = document.createElement("aside"); dr.className = "drawer"; dr.id = "cartDrawer"; dr.setAttribute("aria-label", "Shopping cart");
    dr.innerHTML = '<div class="drawer-head"><h3>Your cart</h3><button class="x" type="button" data-close-cart aria-label="Close">×</button></div>' +
      '<div class="drawer-body" id="cartItems"></div>' +
      '<div class="drawer-foot"><div class="row"><span>Subtotal</span><b id="cartSubtotal">Rs 0</b></div><p class="hint">Delivery is added at checkout.</p>' +
      '<a class="btn btn-primary btn-block" href="checkout.html" id="checkoutBtn">Checkout</a></div>';
    document.body.appendChild(bg); document.body.appendChild(dr);
    document.addEventListener("click", function (e) {
      if (e.target.closest("[data-open-cart]")) openCart();
      if (e.target.closest("[data-close-cart]") || e.target === bg) closeCart();
    });

    // fill any element with data-cfg="key"
    $all("[data-cfg]").forEach(function (el) { el.textContent = C[el.getAttribute("data-cfg")] || ""; });
    $all("[data-wa]").forEach(function (el) { el.href = waLink(el.getAttribute("data-wa")); el.target = "_blank"; el.rel = "noopener"; });
  }
  function openCart() { renderCart(); $("#cartDrawer").classList.add("open"); $("#drawerBg").classList.add("open"); }
  function closeCart() { $("#cartDrawer").classList.remove("open"); $("#drawerBg").classList.remove("open"); }

  /* ---------- products ---------- */
  function normalise(list) {
    return (list || []).map(function (r) {
      return {
        id: String(r.id || "").trim(), name: String(r.name || "").trim(),
        category: String(r.category || "other").trim().toLowerCase().replace(/\s+/g, "-"),
        price: num(r.price), compare: num(r.compare_price), stock: Math.max(0, Math.floor(num(r.stock))),
        image: r.image || "", description: String(r.description || ""), active: yes(r.active),
        featured: String(r.featured || "").trim().toLowerCase() === "yes"
      };
    }).filter(function (p) { return p.id && p.name && p.active && p.price > 0; });
  }
  function loadProducts() {
    var url = LIVE ? C.appsScriptUrl + (C.appsScriptUrl.indexOf("?") < 0 ? "?" : "&") + "action=products&t=" + Date.now() : "data/products.json?t=" + Date.now();
    return fetch(url, { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (d) {
      if (d && d.ok === false) throw new Error(d.error || "Could not load products");
      products = normalise(d.products || d);
      return products;
    });
  }
  function byId(id) { for (var i = 0; i < products.length; i++) if (products[i].id === id) return products[i]; return null; }

  function productCard(p) {
    var out = p.stock <= 0, low = !out && p.stock <= 3;
    var sale = p.compare > p.price ? '<span class="tag">-' + Math.round((1 - p.price / p.compare) * 100) + "%</span>" : "";
    return '<article class="product">' +
      '<div class="p-img">' + imgHtml(p) + (out ? '<span class="tag out">Out of stock</span>' : sale) + "</div>" +
      '<div class="p-body"><div class="p-cat">' + esc(catLabel(p.category)) + '</div><h3 class="p-name">' + esc(p.name) + "</h3>" +
      '<p class="p-desc">' + esc(p.description) + "</p>" +
      '<div class="stock ' + (out ? "out" : low ? "low" : "in") + '">' + (out ? "Out of stock" : low ? "Only " + p.stock + " left" : "In stock") + "</div>" +
      '<div class="p-price"><b>' + money(p.price) + "</b>" + (p.compare > p.price ? "<s>" + money(p.compare) + "</s>" : "") + "</div>" +
      '<button class="btn btn-primary btn-sm btn-block" type="button" data-add="' + esc(p.id) + '"' + (out ? " disabled" : "") + ">" + (out ? "Out of stock" : "Add to cart") + "</button>" +
      "</div></article>";
  }

  /* ---------- cart ---------- */
  function getCart() { try { var c = JSON.parse(localStorage.getItem(CART_KEY) || "[]"); return Array.isArray(c) ? c : []; } catch (e) { return []; } }
  function setCart(c) { localStorage.setItem(CART_KEY, JSON.stringify(c)); updateCount(); }
  function updateCount() { var n = getCart().reduce(function (s, i) { return s + i.qty; }, 0); var el = $("#cartCount"); if (el) el.textContent = n; }
  // keep the cart honest against current stock and prices
  function syncCart() {
    if (!products.length) return { changed: false };
    var changed = false;
    var c = getCart().map(function (i) {
      var p = byId(i.id);
      if (!p || p.stock <= 0) { changed = true; return null; }
      if (i.qty > p.stock) { i.qty = p.stock; changed = true; }
      if (i.price !== p.price || i.name !== p.name) { i.price = p.price; i.name = p.name; changed = true; }
      i.category = p.category; i.image = p.image;
      return i;
    }).filter(Boolean);
    setCart(c);
    return { changed: changed };
  }
  function addToCart(id) {
    var p = byId(id); if (!p || p.stock <= 0) return;
    var c = getCart(), it = null;
    for (var i = 0; i < c.length; i++) if (c[i].id === id) it = c[i];
    if (it) {
      if (it.qty >= p.stock) { toast("Only " + p.stock + " in stock"); return; }
      it.qty++;
    } else c.push({ id: p.id, name: p.name, price: p.price, qty: 1, category: p.category, image: p.image });
    setCart(c); toast("Added to cart"); renderCart();
  }
  function changeQty(id, d) {
    var c = getCart(), p = byId(id);
    c.forEach(function (i) {
      if (i.id !== id) return;
      var max = p ? p.stock : i.qty, before = i.qty;
      i.qty = Math.min(max, i.qty + d);
      if (d > 0 && i.qty === before) toast("Only " + max + " in stock");
    });
    setCart(c.filter(function (i) { return i.qty > 0; })); renderCart(); if (page === "checkout") renderSummary();
  }
  function subtotal() { return getCart().reduce(function (s, i) { return s + i.price * i.qty; }, 0); }
  function deliveryFor(method, sub) {
    if (method !== "delivery") return 0;
    if (C.freeDeliveryOver && sub >= C.freeDeliveryOver) return 0;
    return Number(C.deliveryFee) || 0;
  }
  function renderCart() {
    var box = $("#cartItems"); if (!box) return;
    var c = getCart();
    if (!c.length) { box.innerHTML = '<p class="empty">Your cart is empty.<br><a href="shop.html">Browse accessories</a></p>'; $("#checkoutBtn").classList.add("hidden"); }
    else {
      $("#checkoutBtn").classList.remove("hidden");
      box.innerHTML = c.map(function (i) {
        return '<div class="ci"><div class="ci-img">' + imgHtml(i) + '</div><div><div class="ci-name">' + esc(i.name) + '</div><div class="ci-price">' + money(i.price) +
          '</div><button class="rm" type="button" data-rm="' + esc(i.id) + '">Remove</button></div>' +
          '<div class="qty"><button type="button" data-dec="' + esc(i.id) + '" aria-label="Less">−</button><span>' + i.qty + '</span><button type="button" data-inc="' + esc(i.id) + '" aria-label="More">+</button></div></div>';
      }).join("");
    }
    $("#cartSubtotal").textContent = money(subtotal());
  }
  document.addEventListener("click", function (e) {
    var t;
    if ((t = e.target.closest("[data-add]"))) addToCart(t.getAttribute("data-add"));
    if ((t = e.target.closest("[data-inc]"))) changeQty(t.getAttribute("data-inc"), 1);
    if ((t = e.target.closest("[data-dec]"))) changeQty(t.getAttribute("data-dec"), -1);
    if ((t = e.target.closest("[data-rm]"))) { var id = t.getAttribute("data-rm"); setCart(getCart().filter(function (i) { return i.id !== id; })); renderCart(); if (page === "checkout") renderSummary(); }
  });

  /* ---------- send to Google Sheet ---------- */
  function post(payload) {
    if (!LIVE) return Promise.resolve({ ok: true, preview: true, id: "PREVIEW-" + Date.now().toString().slice(-6) });
    // text/plain avoids a CORS pre-flight, which Apps Script can't answer
    return fetch(C.appsScriptUrl, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(payload) })
      .then(function (r) { return r.json(); });
  }

  /* ---------- pages ---------- */
  function initHome() {
    var why = $("#why");
    if (why) why.innerHTML = (C.whyChooseUs || []).map(function (w) {
      return '<div class="card"><div class="icon-badge">' + esc(w.icon) + "</div><h3>" + esc(w.title) + "</h3><p>" + esc(w.text) + "</p></div>";
    }).join("");
    var cats = $("#homeCats");
    if (cats) cats.innerHTML = CATS.slice(0, 8).map(function (c) {
      return '<a class="card type-card" style="text-decoration:none;color:inherit" href="shop.html#' + c[0] + '"><div class="icon-badge">' + I[c[0]] + "</div><h3>" + esc(c[1]) + "</h3></a>";
    }).join("");
    var feat = $("#featured");
    if (feat) loadProducts().then(function () {
      var f = products.filter(function (p) { return p.featured && p.stock > 0; }).slice(0, 8);
      if (!f.length) f = products.filter(function (p) { return p.stock > 0; }).slice(0, 8);
      feat.innerHTML = f.map(productCard).join("") || '<p class="empty">New stock coming soon.</p>';
      syncCart();
    }).catch(function () { feat.innerHTML = '<p class="empty">Could not load products right now.</p>'; });
  }

  function initShop() {
    var grid = $("#products"), chips = $("#chips"), search = $("#search");
    var current = (location.hash || "").slice(1) || "all";
    function draw() {
      var q = (search.value || "").trim().toLowerCase();
      var list = products.filter(function (p) {
        return (current === "all" || p.category === current) &&
          (!q || (p.name + " " + p.description + " " + catLabel(p.category)).toLowerCase().indexOf(q) >= 0);
      });
      // in-stock first
      list.sort(function (a, b) { return (b.stock > 0) - (a.stock > 0); });
      grid.innerHTML = list.length ? list.map(productCard).join("") : '<p class="empty">No products found. Ask us on WhatsApp, we may still have it.</p>';
    }
    function drawChips() {
      var present = {}; products.forEach(function (p) { present[p.category] = 1; });
      var list = [["all", "All"]].concat(CATS.filter(function (c) { return present[c[0]]; }));
      Object.keys(present).forEach(function (k) { if (!CATS.some(function (c) { return c[0] === k; })) list.push([k, catLabel(k)]); });
      if (!list.some(function (c) { return c[0] === current; })) current = "all";
      chips.innerHTML = list.map(function (c) { return '<button type="button" class="chip' + (c[0] === current ? " active" : "") + '" data-cat="' + esc(c[0]) + '">' + esc(c[1]) + "</button>"; }).join("");
    }
    chips.addEventListener("click", function (e) {
      var b = e.target.closest("[data-cat]"); if (!b) return;
      current = b.getAttribute("data-cat"); history.replaceState(null, "", current === "all" ? "shop.html" : "#" + current);
      drawChips(); draw();
    });
    search.addEventListener("input", draw);
    grid.innerHTML = '<p class="empty">Loading products…</p>';
    loadProducts().then(function () { syncCart(); drawChips(); draw(); })
      .catch(function () { grid.innerHTML = '<p class="empty">Could not load products right now. Please refresh, or message us on WhatsApp.</p>'; });
  }

  function renderSummary() {
    var box = $("#summary"); if (!box) return;
    var c = getCart(), method = ($("input[name=fulfilment]:checked") || {}).value || "delivery";
    var sub = subtotal(), del = deliveryFor(method, sub);
    if (!c.length) {
      box.innerHTML = '<p class="empty">Your cart is empty.<br><a href="shop.html">Go to the shop</a></p>';
      $("#placeOrder").disabled = true; return;
    }
    $("#placeOrder").disabled = false;
    box.innerHTML = c.map(function (i) {
      return '<div class="ci"><div class="ci-img">' + imgHtml(i) + '</div><div><div class="ci-name">' + esc(i.name) + '</div><div class="ci-price">' + money(i.price) + " × " + i.qty +
        '</div></div><div class="qty"><button type="button" data-dec="' + esc(i.id) + '">−</button><span>' + i.qty + '</span><button type="button" data-inc="' + esc(i.id) + '">+</button></div></div>';
    }).join("") +
      '<div class="row" style="margin-top:12px"><span>Subtotal</span><span>' + money(sub) + "</span></div>" +
      '<div class="row"><span>Delivery</span><span>' + (method === "delivery" ? (del ? money(del) : "Free") : "Pick up (free)") + "</span></div>" +
      '<div class="row total"><span>Total</span><span>' + money(sub + del) + "</span></div>" +
      (method === "delivery" && C.freeDeliveryOver && sub < C.freeDeliveryOver ? '<p class="hint">Free delivery on orders of ' + money(C.freeDeliveryOver) + " or more.</p>" : "");
  }

  function orderText(o) {
    var lines = ["*New order from " + C.shopName + " website*", "Order: " + o.id, "", "Name: " + o.name, "Phone: " + o.phone,
      o.fulfilment === "delivery" ? "Delivery to: " + o.address + ", " + o.city : "Pick up from shop", "Payment: Cash", ""];
    o.items.forEach(function (i) { lines.push("• " + i.name + " × " + i.qty + " = " + money(i.price * i.qty)); });
    lines.push("", "Subtotal: " + money(o.subtotal), "Delivery: " + money(o.delivery), "*Total: " + money(o.total) + "*");
    if (o.notes) lines.push("", "Note: " + o.notes);
    return lines.join("\n");
  }

  function initCheckout() {
    var form = $("#checkoutForm"), msg = $("#checkoutMsg"), addr = $("#addressFields");
    $("#deliveryNote").textContent = C.deliveryNote || "";
    function toggle() {
      var d = ($("input[name=fulfilment]:checked") || {}).value === "delivery";
      addr.classList.toggle("hidden", !d);
      $all("input,textarea", addr).forEach(function (el) { el.required = d && el.hasAttribute("data-req"); });
      renderSummary();
    }
    $all("input[name=fulfilment]").forEach(function (r) { r.addEventListener("change", toggle); });
    $("#summary").innerHTML = '<p class="empty">Checking stock…</p>';
    loadProducts().then(function () {
      var s = syncCart();
      if (s.changed) { msg.className = "alert alert-info"; msg.textContent = "We updated your cart to match the stock we have right now."; }
      toggle();
    }).catch(function () { toggle(); });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      msg.className = "hidden";
      var f = new FormData(form), c = getCart();
      if (!c.length) return;
      var method = f.get("fulfilment") || "delivery";
      if (!validPhone(f.get("phone"))) { msg.className = "alert alert-err"; msg.textContent = "Please enter a valid mobile number, for example 0300 1234567."; return; }
      var sub = subtotal(), del = deliveryFor(method, sub);
      var order = {
        action: "order", name: String(f.get("name") || "").trim(), phone: String(f.get("phone") || "").trim(),
        fulfilment: method, address: method === "delivery" ? String(f.get("address") || "").trim() : "",
        city: method === "delivery" ? String(f.get("city") || "").trim() : "", notes: String(f.get("notes") || "").trim(),
        payment: "Cash", items: c.map(function (i) { return { id: i.id, name: i.name, qty: i.qty, price: i.price }; }),
        subtotal: sub, delivery: del, total: sub + del, website: f.get("website") || ""
      };
      var btn = $("#placeOrder"); btn.disabled = true; btn.textContent = "Placing order…";
      post(order).then(function (res) {
        if (!res || !res.ok) {
          btn.disabled = false; btn.textContent = "Place order";
          msg.className = "alert alert-err";
          msg.textContent = (res && res.error) || "Sorry, the order could not be placed.";
          if (res && res.stockChanged) loadProducts().then(function () { syncCart(); renderSummary(); });
          return;
        }
        order.id = res.id;
        if (res.subtotal != null) { order.subtotal = res.subtotal; order.delivery = res.delivery; order.total = res.total; }
        if (res.items) order.items = res.items;
        setCart([]);
        form.classList.add("hidden");
        var done = $("#orderDone"); done.classList.remove("hidden");
        $("#orderId").textContent = order.id;
        $("#orderTotal").textContent = money(order.total);
        $("#orderPreviewNote").classList.toggle("hidden", !res.preview);
        $("#orderWa").href = waLink(orderText(order));
        renderSummary();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }).catch(function () {
        btn.disabled = false; btn.textContent = "Place order";
        msg.className = "alert alert-err";
        msg.innerHTML = 'We could not reach our order system. Please send your order on WhatsApp instead: <a href="' + waLink(orderText(Object.assign({ id: "(not saved)" }, order))) + '" target="_blank" rel="noopener">Send order on WhatsApp</a>';
      });
    });
  }

  function initRepairs() {
    var form = $("#repairForm"); if (!form) return;
    var msg = $("#repairMsg");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var f = new FormData(form);
      if (!validPhone(f.get("phone"))) { msg.className = "alert alert-err"; msg.textContent = "Please enter a valid mobile number, for example 0300 1234567."; return; }
      var r = {
        action: "repair", name: String(f.get("name") || "").trim(), phone: String(f.get("phone") || "").trim(),
        phoneType: f.get("phoneType"), model: String(f.get("model") || "").trim(), problem: f.get("problem"),
        visit: f.get("visit"), date: f.get("date") || "", details: String(f.get("details") || "").trim(), website: f.get("website") || ""
      };
      var btn = $("#repairBtn"); btn.disabled = true; btn.textContent = "Sending…";
      var text = ["*Repair request - " + C.shopName + "*", "Name: " + r.name, "Phone: " + r.phone, "Phone: " + r.phoneType + " - " + r.model,
        "Problem: " + r.problem, "Visit: " + r.visit + (r.date ? " on " + r.date : ""), r.details ? "Details: " + r.details : ""].filter(Boolean).join("\n");
      post(r).then(function (res) {
        btn.disabled = false; btn.textContent = "Send repair request";
        if (!res || !res.ok) { msg.className = "alert alert-err"; msg.textContent = (res && res.error) || "Sorry, something went wrong. Please WhatsApp us."; return; }
        form.reset();
        msg.className = "alert alert-ok";
        msg.innerHTML = "<b>Request received" + (res.preview ? " (preview, not saved)" : "") + ".</b> Your ticket number is <b>" + esc(res.id) + "</b>. We will call or WhatsApp you with a price before we start any work. " +
          '<br><a class="btn btn-wa btn-sm" style="margin-top:10px" target="_blank" rel="noopener" href="' + waLink(text + "\nTicket: " + res.id) + '">Also send on WhatsApp</a>';
      }).catch(function () {
        btn.disabled = false; btn.textContent = "Send repair request";
        msg.className = "alert alert-err";
        msg.innerHTML = 'We could not reach our booking system. Please send this on WhatsApp instead: <a target="_blank" rel="noopener" href="' + waLink(text) + '">Send on WhatsApp</a>';
      });
    });
  }

  function initContact() {
    var hours = $("#hours"); if (hours) hours.innerHTML = (C.hours || []).map(function (h) { return "<div>" + esc(h) + "</div>"; }).join("");
    var email = $("#emailRow"); if (email) { if (C.email) $("#emailVal").textContent = C.email; else email.classList.add("hidden"); }
    var map = $("#map");
    if (map) {
      if (/^https:\/\/www\.google\.com\/maps\/embed/.test(C.mapEmbedUrl || "")) map.innerHTML = '<iframe src="' + esc(C.mapEmbedUrl) + '" loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="Map"></iframe>';
      else map.innerHTML = '<div><p style="font-size:40px;margin:0">📍</p><p><b>' + esc(C.address) + "</b><br>" + esc(C.city) + '</p><a class="btn btn-primary btn-sm" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=' +
        encodeURIComponent(C.shopName + " " + C.address + " " + C.city) + '">Open in Google Maps</a></div>';
    }
  }

  /* ---------- start ---------- */
  layout();
  updateCount();
  if (page === "home") initHome();
  if (page === "shop") initShop();
  if (page === "checkout") initCheckout();
  if (page === "repairs") initRepairs();
  if (page === "contact") initContact();
  $all("[data-icon]").forEach(function (el) { el.innerHTML = I[el.getAttribute("data-icon")] || ""; });
})();
