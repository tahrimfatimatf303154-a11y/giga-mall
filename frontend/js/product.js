(async () => {
  const id = new URLSearchParams(location.search).get("id");
  const box = document.getElementById("box");
  try {
    const p = await api("/products/" + id);
    document.title = p.name + " - Giga Mall";
    const sale = p.finalPrice < p.price;
    const stockText =
      p.stock <= 0 ? "❌ Out of stock"
      : p.stock <= 5 ? `<b style="color:#d63031">Only ${p.stock} left!</b>`
      : "✅ In stock";

    box.innerHTML = `
      <div class="pd">
        <div class="pd-img">${visual(p)}</div>
        <div class="pd-info">
          <span class="tag">${esc(p.category)}</span>
          <h1>${esc(p.name)}</h1>
          <div class="pd-price">${money(p.finalPrice)}
            ${sale ? `<del>${money(p.price)}</del> <span class="sale-pill">-${Math.round((1 - p.finalPrice / p.price) * 100)}%</span>` : ""}
          </div>
          <p style="line-height:1.6">${esc(p.description || "")}</p>
          <p>${stockText}</p>
          ${p.stock > 0 ? `
            <div class="qty"><button id="minus">-</button><b id="q">1</b><button id="plus">+</button></div>
            <div class="actions">
              <button class="btn" id="addBtn">🛒 Add to Cart</button>
              <button class="btn light" id="buyBtn">Buy Now</button>
            </div>` : ""}
        </div>
      </div>`;

    if (p.stock > 0) {
      let qty = 1;
      const q = document.getElementById("q");
      document.getElementById("minus").onclick = () => { if (qty > 1) q.textContent = --qty; };
      document.getElementById("plus").onclick = () => { if (qty < p.stock) q.textContent = ++qty; };
      document.getElementById("addBtn").onclick = () => { Cart.add(p._id, qty); toast("Added to cart ✅"); };
      document.getElementById("buyBtn").onclick = () => { Cart.add(p._id, qty); location.href = "/cart.html"; };
    }

    const rel = (await api("/products?category=" + encodeURIComponent(p.category) + "&limit=5")).filter(x => x._id !== p._id).slice(0, 4);
    if (rel.length) {
      document.getElementById("relSec").hidden = false;
      document.getElementById("related").innerHTML = rel.map(productCard).join("");
    }
  } catch (e) {
    box.innerHTML = `<p class="muted">${esc(e.message)} <a href="/shop.html"><u>Back to shop</u></a></p>`;
  }
})();