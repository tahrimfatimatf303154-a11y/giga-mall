if (!Auth.token()) location.href = "/login.html?next=/orders.html";

const listEl = document.getElementById("list");

async function load() {
  try {
    const orders = await api("/orders/my");
    listEl.innerHTML = orders.length
      ? orders.map(o => `
          <div class="order">
            <div class="order-head">
              <strong>#${esc(o.orderNumber)}</strong>
              <span>${new Date(o.createdAt).toLocaleString()}</span>
              <span><span class="status ${esc(o.status)}">${esc(o.status)}</span> <span class="status ${esc(o.paymentStatus)}">${esc(o.paymentStatus)}</span></span>
            </div>
            ${o.items.map(i => `<div>${esc(i.name)} × ${i.qty} — ${money(i.price * i.qty)}</div>`).join("")}
            <p style="margin-top:8px">
              ${o.discount ? `Discount: -${money(o.discount)} | ` : ""}Delivery: ${o.deliveryCharge ? money(o.deliveryCharge) : "Free"} |
              <strong>Total: ${money(o.total)}</strong> | ${o.paymentMethod === "COD" ? "Cash on Delivery" : "Transfer"}
            </p>
            <p class="muted" style="padding:4px 0">${esc(o.shipping.address)}, ${esc(o.shipping.city)}</p>
            ${o.status === "Pending" ? `<button class="btn danger" data-cancel="${o._id}">Cancel Order</button>` : ""}
          </div>`).join("")
      : '<p class="muted">You have no orders yet. <a href="/shop.html"><u>Start shopping</u></a></p>';
  } catch (e) {
    listEl.innerHTML = `<p class="muted">${esc(e.message)}</p>`;
  }
}

listEl.addEventListener("click", async e => {
  const b = e.target.closest("[data-cancel]");
  if (!b || !confirm("Are you sure you want to cancel this order?")) return;
  try {
    await api(`/orders/${b.dataset.cancel}/cancel`, { method: "PUT" });
    toast("Order cancelled");
    load();
  } catch (err) {
    toast(err.message, "err");
  }
});

if (Auth.token()) load();