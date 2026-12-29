const API = "/api";
const DEFAULTS = {
  shopName: "Giga Shopping Mall", announcement: "", heroTitle: "Giga Shopping Mall", heroSubtitle: "",
  phone: "", email: "", address: "", whatsapp: "", deliveryCharge: 250, freeDeliveryAbove: 5000,
  categories: ["clothes", "cosmetics", "shoes", "bags"], paymentInfo: ""
};
let SETTINGS = DEFAULTS;

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const money = n => "Rs " + Number(n || 0).toLocaleString("en-PK");
const CAT_ICON = { clothes: "👗", cosmetics: "💄", shoes: "👟", bags: "👜" };
const catIcon = c => CAT_ICON[c] || "🛍️";
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const visual = p => p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}">` : `<span class="emoji">${esc(p.emoji || "🛍️")}</span>`;

const Auth = {
  token: () => localStorage.getItem("token"),
  user() { try { return JSON.parse(localStorage.getItem("user")); } catch { return null; } },
  save(token, user) { localStorage.setItem("token", token); localStorage.setItem("user", JSON.stringify(user)); },
  clear() { localStorage.removeItem("token"); localStorage.removeItem("user"); },
  logout() { this.clear(); location.href = "/index.html"; }
};

async function api(path, { method = "GET", body } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (Auth.token()) headers.Authorization = "Bearer " + Auth.token();
  const res = await fetch(API + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && Auth.token()) Auth.clear();
    throw new Error(data.message || "Something went wrong");
  }
  return data;
}

// The cart only stores id and qty. Prices always come from the server.
const Cart = {
  get() { try { return JSON.parse(localStorage.getItem("cart")) || []; } catch { return []; } },
  set(c) { localStorage.setItem("cart", JSON.stringify(c)); renderNavbar(); },
  add(id, qty = 1) {
    const c = this.get();
    const i = c.find(x => x.id === id);
    i ? (i.qty += qty) : c.push({ id, qty });
    this.set(c);
  },
  count() { return this.get().reduce((s, i) => s + i.qty, 0); },
  clear() { this.set([]); }
};

function productCard(p) {
  const sale = p.finalPrice < p.price;
  const pct = sale ? Math.round((1 - p.finalPrice / p.price) * 100) : 0;
  return `
    <div class="card">
      <a href="/product.html?id=${p._id}" class="thumb">${sale ? `<span class="sale-tag">-${pct}%</span>` : ""}${visual(p)}</a>
      <span class="tag">${esc(p.category)}</span>
      <a href="/product.html?id=${p._id}"><h4>${esc(p.name)}</h4></a>
      <div class="row">
        <div class="price">${money(p.finalPrice)} ${sale ? `<del>${money(p.price)}</del>` : ""}</div>
        ${p.stock > 0 ? `<button class="btn" data-add="${p._id}">Add</button>` : `<button class="btn" disabled>Sold out</button>`}
      </div>
    </div>`;
}

function toast(msg, type = "ok") {
  let t = document.getElementById("toast");
  if (!t) { t = document.createElement("div"); t.id = "toast"; document.body.appendChild(t); }
  t.textContent = msg;
  t.className = "show " + type;
  clearTimeout(t._t);
  t._t = setTimeout(() => (t.className = ""), 2600);
}

function renderNavbar() {
  const el = document.getElementById("navbar");
  if (!el) return;
  const u = Auth.user(), s = SETTINGS;
  const home = u ? (u.role === "admin" ? "/admin.html" : "/dashboard.html") : "";
  el.innerHTML = `
    ${s.announcement ? `<div class="announce">${esc(s.announcement)}</div>` : ""}
    <div class="nav"><div class="container nav-inner">
      <a href="/index.html" class="logo">🛍️ ${esc(s.shopName)}</a>
      <button id="menuBtn" class="menu-btn" aria-label="Menu">☰</button>
      <nav class="links" id="links">
        <a href="/index.html">Home</a>
        <a href="/shop.html">Shop</a>
        <a href="/shop.html?sale=1">Sale 🔥</a>
        <a href="/contact.html">Contact</a>
        <a href="/track.html">Track Order</a>
        <a href="/cart.html">Cart <span class="badge">${Cart.count()}</span></a>
        ${u ? `<a href="${home}">Dashboard</a>` : ""}
        ${u && u.role !== "admin" ? `<a href="/orders.html">My Orders</a>` : ""}
        ${u ? `<a href="#" id="logoutBtn">Logout</a>` : `<a href="/login.html" class="btn-sm">Login</a>`}
      </nav>
    </div></div>`;
  document.getElementById("menuBtn").onclick = () => document.getElementById("links").classList.toggle("open");
  const lb = document.getElementById("logoutBtn");
  if (lb) lb.onclick = e => { e.preventDefault(); Auth.logout(); };
}

function renderFooter() {
  const el = document.getElementById("footer");
  if (!el) return;
  const s = SETTINGS;
  el.innerHTML = `
    <div class="container foot">
      <div><h4>${esc(s.shopName)}</h4><p>Clothes, cosmetics, shoes and bags - your own shopping mall.</p></div>
      <div><h4>Links</h4>
        <a href="/shop.html">Shop</a><a href="/about.html">About Us</a><a href="/faq.html">FAQ</a>
        <a href="/policy.html">Delivery &amp; Returns</a><a href="/track.html">Track Order</a>
      </div>
      <div><h4>Contact</h4>
        ${s.phone ? `<p>📞 ${esc(s.phone)}</p>` : ""}${s.email ? `<p>✉️ ${esc(s.email)}</p>` : ""}${s.address ? `<p>📍 ${esc(s.address)}</p>` : ""}
        ${s.whatsapp ? `<a href="https://wa.me/${esc(String(s.whatsapp).replace(/\D/g, ""))}" target="_blank" rel="noopener">💬 WhatsApp</a>` : ""}
      </div>
    </div>
    <div class="copy">© ${new Date().getFullYear()} ${esc(s.shopName)}. All rights reserved.</div>`;
}

const settingsReady = fetch(API + "/settings")
  .then(r => r.json())
  .then(s => {
    SETTINGS = { ...DEFAULTS, ...s };
    renderNavbar();
    renderFooter();
    document.title = document.title.replace("Giga Mall", SETTINGS.shopName);
    return SETTINGS;
  })
  .catch(() => SETTINGS);

document.addEventListener("DOMContentLoaded", () => { renderNavbar(); renderFooter(); });

// Handles every "Add" button on every page
document.addEventListener("click", e => {
  const b = e.target.closest("[data-add]");
  if (!b) return;
  Cart.add(b.dataset.add);
  toast("Added to cart ✅");
});