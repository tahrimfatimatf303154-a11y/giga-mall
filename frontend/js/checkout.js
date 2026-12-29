const $ = id => document.getElementById(id);

if (!Auth.token()) {
  location.href = "/login.html?next=/checkout.html";
} else {
  (async () => {
    const cart = Cart.get();
    if (!cart.length) { location.href = "/cart.html"; return; }

    let subtotal = 0, discount = 0, couponCode = "";

    // Load products, user profile and settings together
    const [list, me] = await Promise.all([
      api("/products?ids=" + cart.map(i => i.id).join(",")),
      api("/auth/me"),
      settingsReady
    ]);

    const map = Object.fromEntries(list.map(p => [p._id, p]));
    const lines = cart.filter(i => map[i.id]);
    if (!lines.length) { location.href = "/cart.html"; return; }

    // Pre-fill the form from the user's profile
    $("cName").value = me.name || "";
    $("cPhone").value = me.phone || "";
    $("cCity").value = me.city || "";
    $("cAddress").value = me.address || "";
    $("payInfo").textContent = SETTINGS.paymentInfo || "Payment details will be shared with you shortly.";

    // Show the products in the summary
    $("lines").innerHTML = lines.map(i => {
      const p = map[i.id];
      subtotal += p.finalPrice * i.qty;
      return `<div class="sumrow"><span>${esc(p.name)} × ${i.qty}</span><span>${money(p.finalPrice * i.qty)}</span></div>`;
    }).join("");

    // Totals (subtotal, discount, delivery, total)
    function summary() {
      const after = subtotal - discount;
      const delivery = SETTINGS.freeDeliveryAbove > 0 && after >= SETTINGS.freeDeliveryAbove ? 0 : SETTINGS.deliveryCharge;
      $("sumBox").innerHTML = `
        <div class="sumrow"><span>Subtotal</span><span>${money(subtotal)}</span></div>
        ${discount ? `<div class="sumrow"><span>Discount (${esc(couponCode)})</span><span>- ${money(discount)}</span></div>` : ""}
        <div class="sumrow"><span>Delivery</span><span>${delivery ? money(delivery) : "Free"}</span></div>
        <div class="sumrow big"><span>Total</span><span>${money(after + delivery)}</span></div>`;
    }
    summary();

    // Show the transaction box only for bank / wallet transfer
    document.querySelectorAll('input[name="pay"]').forEach(r =>
      r.addEventListener("change", () => {
        $("transferBox").hidden = r.value !== "Transfer" || !r.checked;
      })
    );

    // Apply a coupon
    $("applyBtn").onclick = async () => {
      try {
        const r = await api("/coupons/validate", {
          method: "POST",
          body: { code: $("coupon").value, subtotal }
        });
        discount = r.discount;
        couponCode = r.code;
        toast("Coupon applied ✅");
      } catch (e) {
        discount = 0;
        couponCode = "";
        toast(e.message, "err");
      }
      summary();
    };

    // Place the order
    $("form").onsubmit = async e => {
      e.preventDefault();
      const method = document.querySelector('input[name="pay"]:checked').value;
      $("placeBtn").disabled = true;
      try {
        const order = await api("/orders", {
          method: "POST",
          body: {
            items: lines.map(i => ({ id: i.id, qty: i.qty })),
            couponCode,
            paymentMethod: method,
            transactionId: $("cTxn").value,
            shipping: {
              name: $("cName").value,
              phone: $("cPhone").value,
              city: $("cCity").value,
              address: $("cAddress").value
            }
          }
        });
        Cart.clear();
        $("page").innerHTML = `
          <div class="panel" style="text-align:center">
            <div class="emoji">🎉</div>
            <h2>Thank you! Your order is placed</h2>
            <p class="muted">Order number: <strong>${esc(order.orderNumber)}</strong> | Total: ${money(order.total)}</p>
            <p>Keep your order number and phone number to track your order.</p>
            <p style="margin-top:14px">
              <a href="/dashboard.html" class="btn">Go to Dashboard</a>
              <a href="/orders.html" class="btn light">My Orders</a>
              <a href="/shop.html" class="btn light">Continue Shopping</a>
            </p>
          </div>`;
      } catch (err) {
        toast(err.message, "err");
        $("placeBtn").disabled = false;
      }
    };
  })().catch(e => toast(e.message, "err"));
}