const $ = id => document.getElementById(id);
const me = Auth.user();
const STATUSES = ["Pending", "Confirmed", "Shipped", "Delivered", "Cancelled"];
let products = [];

const loaders = {
  dashboard: loadDashboard, products: loadProducts, orders: loadOrders,
  coupons: loadCoupons, messages: loadMessages, users: loadUsers, settings: loadSettings
};

function show(t) {
  document.querySelectorAll(".tab").forEach(x => (x.hidden = x.id !== "tab-" + t));
  document.querySelectorAll("[data-tab]").forEach(b => b.classList.toggle("on", b.dataset.tab === t));
  loaders[t]().catch(e => toast(e.message, "err"));
}

/* ---------- Dashboard ---------- */
async function loadDashboard() {
  const d = await api("/admin/stats");
  $("stats").innerHTML = [
    ["Total Orders", d.orders], ["Pending Orders", d.pending], ["Total Revenue", money(d.revenue)],
    ["Products", d.products], ["Customers", d.users], ["New Messages", d.unread]
  ].map(([k, v]) => `<div class="stat"><span>${k}</span><b>${v}</b></div>`).join("");

  // Last 7 days sales chart
  const byDay = Object.fromEntries(d.daily.map(x => [x._id, x]));
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const dt = new Date();
    dt.setUTCDate(dt.getUTCDate() - i);
    const key = dt.toISOString().slice(0, 10);
    days.push({ label: dt.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" }), total: byDay[key] ? byDay[key].total : 0 });
  }
  const max = Math.max(...days.map(x => x.total), 1);
  $("bars").innerHTML = days.map(x => `
    <div class="bar">
      <b>${x.total ? Math.round(x.total / 1000) + "k" : ""}</b>
      <div style="height:${Math.max((x.total / max) * 100, 1)}%" title="${money(x.total)}"></div>
      <small>${x.label}</small>
    </div>`).join("");

  $("lowStock").innerHTML = d.lowStock.length
    ? d.lowStock.map(p => `<li>${esc(p.name)} — <b>${p.stock}</b> left</li>`).join("")
    : "<li>All stock levels are fine ✅</li>";
  $("recent").innerHTML = d.recent.map(o =>
    `<tr><td>${esc(o.orderNumber)}</td><td>${esc(o.shipping.name)}</td><td>${money(o.total)}</td><td><span class="status ${esc(o.status)}">${esc(o.status)}</span></td></tr>`
  ).join("") || '<tr><td colspan="4">No orders yet</td></tr>';
}

/* ---------- Products ---------- */
async function loadProducts() {
  const [s, list] = await Promise.all([api("/settings"), api("/products/admin/all")]);
  products = list;
  const opts = s.categories.map(c => `<option value="${esc(c)}">${esc(cap(c))}</option>`).join("");
  const keep = $("pCategory").value;
  $("pCategory").innerHTML = opts;
  if (keep) $("pCategory").value = keep;
  $("bulkCat").innerHTML = '<option value="all">All Categories</option>' + opts;

  $("prodTable").innerHTML = list.map(p => `
    <tr>
      <td>${p.image ? `<img src="${esc(p.image)}">` : esc(p.emoji || "")}</td>
      <td>${esc(p.name)}${p.featured ? " ⭐" : ""}</td>
      <td>${esc(p.category)}</td>
      <td>${p.finalPrice < p.price ? `<del>${money(p.price)}</del><br><b>${money(p.finalPrice)}</b>` : money(p.price)}</td>
      <td>${p.stock}</td>
      <td>${p.active ? "Active" : "Hidden"}</td>
      <td>
        <button class="btn light" data-edit="${p._id}">Edit</button>
        <button class="btn danger" data-del="${p._id}">Delete</button>
      </td>
    </tr>`).join("");
}

function resetForm() {
  $("pForm").reset();
  $("pId").value = "";
  $("pImage").value = "";
  $("pPreview").hidden = true;
  $("pActive").checked = true;
  $("formTitle").textContent = "Add New Product";
}

$("pFile").onchange = async e => {
  const f = e.target.files[0];
  if (!f) return;
  const fd = new FormData();
  fd.append("image", f);
  try {
    const r = await fetch("/api/upload", { method: "POST", headers: { Authorization: "Bearer " + Auth.token() }, body: fd });
    const d = await r.json();
    if (!r.ok) throw new Error(d.message || "Upload failed");
    $("pImage").value = d.url;
    $("pPreview").src = d.url;
    $("pPreview").hidden = false;
    toast("Photo uploaded ✅");
  } catch (err) {
    toast(err.message, "err");
  }
};

$("pForm").onsubmit = async e => {
  e.preventDefault();
  const id = $("pId").value;
  const body = {
    name: $("pName").value, category: $("pCategory").value, price: $("pPrice").value,
    salePrice: $("pSale").value || 0, stock: $("pStock").value, emoji: $("pEmoji").value,
    image: $("pImage").value, description: $("pDesc").value,
    featured: $("pFeatured").checked, active: $("pActive").checked
  };
  try {
    await api(id ? "/products/" + id : "/products", { method: id ? "PUT" : "POST", body });
    toast("Product saved ✅");
    resetForm();
    loadProducts();
  } catch (err) {
    toast(err.message, "err");
  }
};
$("cancelEdit").onclick = resetForm;

$("bulkForm").onsubmit = async e => {
  e.preventDefault();
  try {
    const r = await api("/products/bulk-sale", { method: "POST", body: { category: $("bulkCat").value, percent: $("bulkPct").value } });
    toast(r.message);
    loadProducts();
  } catch (err) {
    toast(err.message, "err");
  }
};

$("prodTable").onclick = async e => {
  const edit = e.target.closest("[data-edit]");
  const del = e.target.closest("[data-del]");
  if (edit) {
    const p = products.find(x => x._id === edit.dataset.edit);
    $("pId").value = p._id;
    $("pName").value = p.name;
    $("pCategory").value = p.category;
    $("pPrice").value = p.price;
    $("pSale").value = p.salePrice || 0;
    $("pStock").value = p.stock;
    $("pEmoji").value = p.emoji || "";
    $("pImage").value = p.image || "";
    $("pDesc").value = p.description || "";
    $("pFeatured").checked = p.featured;
    $("pActive").checked = p.active;
    $("pPreview").hidden = !p.image;
    if (p.image) $("pPreview").src = p.image;
    $("formTitle").textContent = "Edit Product";
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  if (del && confirm("Are you sure you want to delete this product?")) {
    try {
      await api("/products/" + del.dataset.del, { method: "DELETE" });
      toast("Deleted");
      loadProducts();
    } catch (err) {
      toast(err.message, "err");
    }
  }
};

/* ---------- Orders ---------- */
async function loadOrders() {
  const f = $("oFilter").value;
  let list = await api("/orders");
  if (f) list = list.filter(o => o.status === f);
  $("orderTable").innerHTML = list.map(o => `
    <tr>
      <td><b>${esc(o.orderNumber)}</b><br><small>${new Date(o.createdAt).toLocaleString()}</small></td>
      <td>${esc(o.shipping.name)}<br><small>${esc(o.shipping.phone)}</small><br><small>${esc(o.shipping.address)}, ${esc(o.shipping.city)}</small></td>
      <td>${o.items.map(i => `${esc(i.name)} × ${i.qty}`).join("<br>")}</td>
      <td>${money(o.total)}<br><small>${o.paymentMethod === "COD" ? "COD" : "Transfer: " + esc(o.transactionId)}</small>${o.couponCode ? `<br><small>Coupon: ${esc(o.couponCode)}</small>` : ""}</td>
      <td><select data-ostatus="${o._id}">${STATUSES.map(s => `<option ${s === o.status ? "selected" : ""}>${s}</option>`).join("")}</select></td>
      <td><select data-opay="${o._id}">${["Unpaid", "Paid"].map(s => `<option ${s === o.paymentStatus ? "selected" : ""}>${s}</option>`).join("")}</select></td>
    </tr>`).join("") || '<tr><td colspan="6">No orders found</td></tr>';
}
$("oFilter").onchange = () => loadOrders().catch(e => toast(e.message, "err"));
$("orderTable").onchange = async e => {
  const st = e.target.closest("[data-ostatus]");
  const pay = e.target.closest("[data-opay]");
  if (!st && !pay) return;
  try {
    await api("/orders/" + (st ? st.dataset.ostatus : pay.dataset.opay), {
      method: "PUT",
      body: st ? { status: st.value } : { paymentStatus: pay.value }
    });
    toast("Updated ✅");
    loadOrders();
  } catch (err) {
    toast(err.message, "err");
    loadOrders();
  }
};

/* ---------- Coupons ---------- */
async function loadCoupons() {
  const list = await api("/coupons");
  $("couponTable").innerHTML = list.map(c => `
    <tr>
      <td><b>${esc(c.code)}</b></td>
      <td>${c.type === "percent" ? c.value + "%" : money(c.value)}</td>
      <td>${money(c.minOrder)}</td>
      <td>${c.expiresAt ? new Date(c.expiresAt).toLocaleDateString() : "—"}</td>
      <td><input type="checkbox" style="width:auto" data-ctoggle="${c._id}" ${c.active ? "checked" : ""}></td>
      <td><button class="btn danger" data-cdel="${c._id}">Delete</button></td>
    </tr>`).join("") || '<tr><td colspan="6">No coupons yet</td></tr>';
}
$("cForm").onsubmit = async e => {
  e.preventDefault();
  try {
    await api("/coupons", {
      method: "POST",
      body: { code: $("cCode").value, type: $("cType").value, value: $("cValue").value, minOrder: $("cMin").value, expiresAt: $("cExp").value }
    });
    toast("Coupon created ✅");
    e.target.reset();
    loadCoupons();
  } catch (err) {
    toast(err.message, "err");
  }
};
$("couponTable").onclick = async e => {
  const d = e.target.closest("[data-cdel]");
  if (d && confirm("Delete this coupon?")) { await api("/coupons/" + d.dataset.cdel, { method: "DELETE" }); loadCoupons(); }
};
$("couponTable").onchange = async e => {
  const t = e.target.closest("[data-ctoggle]");
  if (t) { await api("/coupons/" + t.dataset.ctoggle, { method: "PUT", body: { active: t.checked } }); toast("Updated"); }
};

/* ---------- Messages ---------- */
async function loadMessages() {
  const list = await api("/messages");
  $("msgList").innerHTML = list.map(m => `
    <div class="msg ${m.read ? "" : "unread"}">
      <b>${esc(m.name)}</b> ${m.subject ? "— " + esc(m.subject) : ""}
      <small style="float:right">${new Date(m.createdAt).toLocaleString()}</small>
      <p style="margin:6px 0">${esc(m.text)}</p>
      <small>${esc(m.email)} ${esc(m.phone)}</small><br>
      ${m.read ? "" : `<button class="btn light" data-mread="${m._id}">Mark as read</button>`}
      <button class="btn danger" data-mdel="${m._id}">Delete</button>
    </div>`).join("") || '<p class="muted">No messages yet</p>';
}
$("msgList").onclick = async e => {
  const r = e.target.closest("[data-mread]");
  const d = e.target.closest("[data-mdel]");
  if (r) { await api(`/messages/${r.dataset.mread}/read`, { method: "PUT" }); loadMessages(); }
  if (d && confirm("Delete this message?")) { await api("/messages/" + d.dataset.mdel, { method: "DELETE" }); loadMessages(); }
};

/* ---------- Users ---------- */
async function loadUsers() {
  const list = await api("/admin/users");
  $("userTable").innerHTML = list.map(u => `
    <tr>
      <td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${esc(u.phone || "-")}</td><td>${esc(u.role)}</td>
      <td>${u._id === me._id ? "" : `<button class="btn light" data-role="${u._id}" data-to="${u.role === "admin" ? "user" : "admin"}">${u.role === "admin" ? "Remove admin" : "Make admin"}</button>`}</td>
    </tr>`).join("");
}
$("userTable").onclick = async e => {
  const b = e.target.closest("[data-role]");
  if (!b || !confirm("Change this user's role?")) return;
  try {
    await api(`/admin/users/${b.dataset.role}/role`, { method: "PUT", body: { role: b.dataset.to } });
    loadUsers();
  } catch (err) {
    toast(err.message, "err");
  }
};

/* ---------- Settings ---------- */
async function loadSettings() {
  const s = await api("/settings");
  $("sShop").value = s.shopName; $("sAnn").value = s.announcement;
  $("sHeroT").value = s.heroTitle; $("sHeroS").value = s.heroSubtitle;
  $("sPhone").value = s.phone; $("sEmail").value = s.email; $("sAddr").value = s.address; $("sWa").value = s.whatsapp;
  $("sDel").value = s.deliveryCharge; $("sFree").value = s.freeDeliveryAbove;
  $("sCats").value = s.categories.join(", "); $("sPay").value = s.paymentInfo;
}
$("sForm").onsubmit = async e => {
  e.preventDefault();
  try {
    await api("/settings", {
      method: "PUT",
      body: {
        shopName: $("sShop").value, announcement: $("sAnn").value, heroTitle: $("sHeroT").value, heroSubtitle: $("sHeroS").value,
        phone: $("sPhone").value, email: $("sEmail").value, address: $("sAddr").value, whatsapp: $("sWa").value,
        deliveryCharge: $("sDel").value, freeDeliveryAbove: $("sFree").value, categories: $("sCats").value, paymentInfo: $("sPay").value
      }
    });
    toast("Settings saved ✅ (refresh the website to see changes)");
  } catch (err) {
    toast(err.message, "err");
  }
};

/* ---------- Start ---------- */
if (!me) location.href = "/login.html?next=/admin.html";
else if (me.role !== "admin") location.href = "/dashboard.html";
else {
  document.querySelectorAll("[data-tab]").forEach(b => (b.onclick = () => show(b.dataset.tab)));
  show("dashboard");
}