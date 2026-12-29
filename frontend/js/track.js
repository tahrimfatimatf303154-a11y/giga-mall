document.getElementById("form").addEventListener("submit", async e => {
  e.preventDefault();
  const out = document.getElementById("result");
  try {
    const o = await api("/orders/track", {
      method: "POST",
      body: { orderNumber: document.getElementById("num").value, phone: document.getElementById("phone").value }
    });
    const flow = ["Pending", "Confirmed", "Shipped", "Delivered"];
    const idx = flow.indexOf(o.status);
    out.innerHTML = o.status === "Cancelled"
      ? `<p style="margin-top:16px"><span class="status Cancelled">This order has been cancelled</span></p>`
      : `<div class="steps">${flow.map((s, i) => `<div class="step ${i <= idx ? "done" : ""}"><i>${i <= idx ? "✓" : i + 1}</i>${s}</div>`).join("")}</div>
         <p><b>Order #${esc(o.orderNumber)}</b> — ${money(o.total)} — Payment: ${esc(o.paymentStatus)}</p>
         <p class="muted" style="padding:6px 0">${o.items.map(i => esc(i.name) + " × " + i.qty).join(", ")}</p>`;
  } catch (err) {
    out.innerHTML = `<p style="color:#d63031;margin-top:14px">${esc(err.message)}</p>`;
  }
});