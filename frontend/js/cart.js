const itemsEl = document.getElementById("items");
let products = {};

async function render() {
  const cart = Cart.get();
  if (!cart.length) {
    itemsEl.innerHTML = '<p class="muted">Your cart is empty. <a href="/shop.html"><u>Start shopping</u></a></p>';
    document.getElementById("sumPanel").hidden = true;
    return;
  }
  document.getElementById("sumPanel").hidden = false;

  const list = await api("/products?ids=" + cart.map(i => i.id).join(","));
  products = Object.fromEntries(list.map(p => [p._id, p]));

  const valid = cart.filter(i => products[i.id] && products[i.id].stock > 0);
  if (valid.length !== cart.length) {
    Cart.set(valid);
    toast("Some products are no longer available and were removed", "err");
  }
  if (!valid.length) return render();

  let subtotal = 0;
  itemsEl.innerHTML = valid.map(i => {
    const p = products[i.id];
    if (i.qty > p.stock) i.qty = p.stock;
    subtotal += p.finalPrice * i.qty;
    return `
      <div class="line">
        <a href="/product.html?id=${p._id}" class="thumb">${visual(p)}</a>
        <div class="info"><strong>${esc(p.name)}</strong><div class="muted" style="padding:0">${money(p.finalPrice)}</div></div>
        <div class="qty">
          <button data-act="dec" data-id="${p._id}">-</button><b>${i.qty}</b><button data-act="inc" data-id="${p._id}">+</button>
        </div>
        <strong>${money(p.finalPrice * i.qty)}</strong>
        <button class="btn danger" data-act="del" data-id="${p._id}">✕</button>
      </div>`;
  }).join("");

  const delivery = SETTINGS.freeDeliveryAbove > 0 && subtotal >= SETTINGS.freeDeliveryAbove ? 0 : SETTINGS.deliveryCharge;
  const left = SETTINGS.freeDeliveryAbove - subtotal;
  document.getElementById("sumBox").innerHTML = `
    <div class="sumrow"><span>Subtotal</span><span>${money(subtotal)}</span></div>
    <div class="sumrow"><span>Delivery</span><span>${delivery ? money(delivery) : "Free"}</span></div>
    <div class="sumrow big"><span>Total</span><span>${money(subtotal + delivery)}</span></div>
    ${SETTINGS.freeDeliveryAbove > 0 && left > 0 ? `<p class="muted" style="padding:8px 0">Add ${money(left)} more to get free delivery!</p>` : ""}`;
}

itemsEl.addEventListener("click", e => {
  const b = e.target.closest("[data-act]");
  if (!b) return;
  const cart = Cart.get();
  const it = cart.find(x => x.id === b.dataset.id);
  const p = products[b.dataset.id];
  if (!it) return;
  if (b.dataset.act === "inc") { if (it.qty < p.stock) it.qty++; else toast("No more stock available", "err"); }
  if (b.dataset.act === "dec") it.qty--;
  Cart.set(b.dataset.act === "del" || it.qty <= 0 ? cart.filter(x => x !== it) : cart);
  render();
});

document.getElementById("goCheckout").addEventListener("click", e => {
  if (!Auth.token()) { e.preventDefault(); location.href = "/login.html?next=/checkout.html"; }
});

settingsReady.then(render);