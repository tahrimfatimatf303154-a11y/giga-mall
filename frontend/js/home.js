(async () => {
  const s = await settingsReady;
  document.getElementById("heroTitle").textContent = s.heroTitle;
  document.getElementById("heroSub").textContent = s.heroSubtitle;
  document.getElementById("cats").innerHTML = s.categories
    .map(c => `<a class="cat" href="/shop.html?category=${encodeURIComponent(c)}"><span>${catIcon(c)}</span>${esc(cap(c))}</a>`)
    .join("");

  const blocks = [
    ["sale", "/products?sale=1&limit=8"],
    ["feat", "/products?featured=1&limit=8"],
    ["new", "/products?sort=newest&limit=8"]
  ];
  for (const [id, url] of blocks) {
    try {
      const list = await api(url);
      if (list.length) {
        document.getElementById(id + "Sec").hidden = false;
        document.getElementById(id + "List").innerHTML = list.map(productCard).join("");
      }
    } catch {}
  }
})();