const params = new URLSearchParams(location.search);
const state = {
  category: (params.get("category") || "all").toLowerCase(),
  search: params.get("search") || "",
  sort: "newest",
  sale: params.get("sale") === "1" ? "1" : ""
};
const LIMIT = 12;
let skip = 0;
const grid = document.getElementById("grid");
const chips = document.getElementById("chips");
const moreBtn = document.getElementById("moreBtn");
document.getElementById("search").value = state.search;

function drawChips(cats) {
  const chip = (label, attrs, on) => `<button class="chip ${on ? "active" : ""}" ${attrs}>${label}</button>`;
  chips.innerHTML =
    chip("All", 'data-cat="all"', !state.sale && state.category === "all") +
    cats.map(c => chip(esc(cap(c)), `data-cat="${esc(c)}"`, !state.sale && state.category === c)).join("") +
    chip("Sale 🔥", 'data-sale="1"', !!state.sale);
}

async function load(reset = true) {
  if (reset) { skip = 0; grid.innerHTML = '<p class="muted">Loading...</p>'; }
  try {
    const q = new URLSearchParams({ category: state.category, search: state.search, sort: state.sort, limit: LIMIT, skip });
    if (state.sale) q.set("sale", "1");
    const list = await api("/products?" + q.toString());
    const html = list.map(productCard).join("");
    if (reset) grid.innerHTML = html || '<p class="muted">No products found</p>';
    else grid.insertAdjacentHTML("beforeend", html);
    skip += list.length;
    moreBtn.hidden = list.length < LIMIT;
  } catch (e) {
    grid.innerHTML = `<p class="muted">${esc(e.message)}</p>`;
  }
}

chips.addEventListener("click", e => {
  const b = e.target.closest(".chip");
  if (!b) return;
  if (b.dataset.sale) { state.sale = "1"; state.category = "all"; }
  else { state.sale = ""; state.category = b.dataset.cat; }
  drawChips(SETTINGS.categories);
  load();
});

let timer;
document.getElementById("search").addEventListener("input", e => {
  clearTimeout(timer);
  timer = setTimeout(() => { state.search = e.target.value.trim(); load(); }, 300);
});
document.getElementById("sort").addEventListener("change", e => { state.sort = e.target.value; load(); });
moreBtn.addEventListener("click", () => load(false));

drawChips(SETTINGS.categories);
settingsReady.then(s => drawChips(s.categories));
load();