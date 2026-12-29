const me = Auth.user();

if (!Auth.token() || !me) {
  location.href = "/login.html?next=/dashboard.html";
} else if (me.role === "admin") {
  location.href = "/admin.html";
} else {
  (async () => {
    await settingsReady;
    document.getElementById("hello").textContent = "Welcome back, " + me.name + "!";
    document.getElementById("cartCount").textContent = Cart.count();

    try {
      const orders = await api("/orders/my");
      const active = orders.filter(o => o.status !== "Cancelled");
      const inProgress = orders.filter(o => ["Pending", "Confirmed", "Shipped"].includes(o.status)).length;
      const delivered = orders.filter(o => o.status === "Delivered").length;
      const spent = active.reduce((s, o) => s + o.total, 0);

      document.getElementById("stats").innerHTML = [
        ["Total Orders", orders.length],
        ["In Progress", inProgress],
        ["Delivered", delivered],
        ["Total Spent", money(spent)]
      ].map(([k, v]) => `<div class="stat"><span>${k}</span><b>${v}</b></div>`).join("");

      document.getElementById("recent").innerHTML = orders.slice(0, 5).map(o => `
        <tr>
          <td><b>#${esc(o.orderNumber)}</b></td>
          <td>${new Date(o.createdAt).toLocaleDateString()}</td>
          <td>${o.items.map(i => esc(i.name) + " × " + i.qty).join("<br>")}</td>
          <td>${money(o.total)}</td>
          <td><span class="status ${esc(o.status)}">${esc(o.status)}</span></td>
        </tr>`).join("") || '<tr><td colspan="5">You have no orders yet. <a href="/shop.html"><u>Start shopping</u></a></td></tr>';
    } catch (e) {
      toast(e.message, "err");
    }
  })();
}