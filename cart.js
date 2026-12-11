// Adam Mohamed
// Same key the Wishlist page uses, so "Move to Cart" lands here.
const CART_KEY = "ica_cart_items_v1";
const MAX_QTY = 10;
const SHIPPING_COST = 0;               // "Free" shipping, as in the Figma design

// Sample items from the Figma design. Put your photos in an "images" folder
// with these names (or change the file names here).
const DEFAULT_CART = [
  { id: "p-airpods", title: "Airpods Pro",      price: 249.99, qty: 1, image: "images/117121-airpods-free-hd-image.png" },
  { id: "p-jordans", title: "Nike Air Jordans", price: 149.99, qty: 1, image: "images/images.jpg" },
  { id: "p-tv",      title: "65 Inch Smart TV", price: 349.99, qty: 1, image: "images/images (1).jpg" }
];

// Grey placeholder shown if an image file is missing
const PLACEHOLDER_IMG =
  "data:image/svg+xml;utf8," + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80">' +
    '<rect width="80" height="80" fill="#E5E7EB"/>' +
    '<text x="40" y="48" font-size="28" text-anchor="middle" fill="#9CA3AF">🛍</text></svg>');

let toastTimeout = null;

/* ---------- Helpers ---------- */
function money(n) { return "$" + Number(n).toFixed(2); }

function showToast(message) {
  const banner = document.getElementById("toastBanner");
  banner.textContent = message;
  banner.hidden = false;
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => { banner.hidden = true; }, 2600);
}

/* ---------- Storage ---------- */
function saveCart(items) {
  try { localStorage.setItem(CART_KEY, JSON.stringify(items)); } catch (e) { /* ignore */ }
}

function loadCart() {
  let items;
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (raw === null) { saveCart(DEFAULT_CART); return DEFAULT_CART.map(i => ({ ...i })); }
    items = JSON.parse(raw);
  } catch (e) {
    return DEFAULT_CART.map(i => ({ ...i }));
  }
  if (!Array.isArray(items)) return [];

  // The wishlist page seeds a placeholder "Starter Cart Item" if the cart is empty.
  // Replace that placeholder with the real sample items.
  if (items.length === 1 && items[0].id === "c-init") {
    saveCart(DEFAULT_CART);
    return DEFAULT_CART.map(i => ({ ...i }));
  }

  // Clean up each item, because other pages may save slightly different data
  return items.map(i => ({
    id: String(i.id),
    title: String(i.title || "Unnamed item"),
    price: Number(i.price) || 0,
    qty: Math.min(MAX_QTY, Math.max(1, parseInt(i.qty, 10) || 1)),
    image: i.image || ""
  }));
}

/* ---------- Rendering ---------- */
function buildRow(item) {
  const card = document.createElement("article");
  card.className = "cart-card";
  card.dataset.id = item.id;

  const img = document.createElement("img");
  img.className = "item-img";
  img.alt = item.title;
  img.src = item.image || PLACEHOLDER_IMG;
  img.onerror = function () { this.onerror = null; this.src = PLACEHOLDER_IMG; };

  const info = document.createElement("div");
  info.className = "item-info";

  const title = document.createElement("h2");
  title.className = "item-title";
  title.textContent = item.title;

  const price = document.createElement("p");
  price.className = "item-price";
  price.textContent = money(item.price);

  const stepper = document.createElement("div");
  stepper.className = "qty-stepper";

  const minus = document.createElement("button");
  minus.type = "button";
  minus.className = "qty-btn";
  minus.dataset.action = "dec";
  minus.dataset.id = item.id;
  minus.textContent = "−";
  minus.setAttribute("aria-label", "Decrease quantity of " + item.title);
  minus.disabled = item.qty <= 1;

  const qty = document.createElement("span");
  qty.className = "qty-value";
  qty.textContent = item.qty;

  const plus = document.createElement("button");
  plus.type = "button";
  plus.className = "qty-btn";
  plus.dataset.action = "inc";
  plus.dataset.id = item.id;
  plus.textContent = "+";
  plus.setAttribute("aria-label", "Increase quantity of " + item.title);
  plus.disabled = item.qty >= MAX_QTY;

  stepper.append(minus, qty, plus);
  info.append(title, price, stepper);

  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "remove-btn";
  remove.dataset.action = "remove";
  remove.dataset.id = item.id;
  remove.textContent = "✕";
  remove.setAttribute("aria-label", "Remove " + item.title);

  card.append(img, info, remove);
  return card;
}

function render() {
  const items = loadCart();
  const totalQty = items.reduce((sum, i) => sum + i.qty, 0);
  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const total = subtotal + SHIPPING_COST;

  document.getElementById("itemCount").textContent =
    "(" + totalQty + (totalQty === 1 ? " item)" : " items)");
  const badge = document.getElementById("cartBadge");
  badge.textContent = totalQty;
  badge.hidden = totalQty === 0;

  const content = document.getElementById("cartContent");
  const empty = document.getElementById("emptyState");

  if (items.length === 0) {
    content.hidden = true;
    empty.hidden = false;
    return;
  }
  empty.hidden = true;
  content.hidden = false;

  const list = document.getElementById("cartList");
  list.replaceChildren(...items.map(buildRow));

  document.getElementById("subtotal").textContent = money(subtotal);
  document.getElementById("shipping").textContent = SHIPPING_COST === 0 ? "Free" : money(SHIPPING_COST);
  document.getElementById("total").textContent = money(total);
}

/* ---------- Actions ---------- */
function changeQty(id, delta) {
  const items = loadCart();
  const item = items.find(i => i.id === id);
  if (!item) return;
  item.qty = Math.min(MAX_QTY, Math.max(1, item.qty + delta));
  saveCart(items);
  render();
}

function removeItem(id) {
  const items = loadCart();
  const target = items.find(i => i.id === id);
  saveCart(items.filter(i => i.id !== id));
  render();
  if (target) showToast('Removed "' + target.title + '"');
}

/* ---------- Events ---------- */
document.addEventListener("DOMContentLoaded", () => {
  render();

  document.getElementById("cartList").addEventListener("click", (event) => {
    const btn = event.target.closest("button[data-action]");
    if (!btn) return;
    const id = btn.dataset.id;
    if (btn.dataset.action === "inc") changeQty(id, +1);
    else if (btn.dataset.action === "dec") changeQty(id, -1);
    else if (btn.dataset.action === "remove") removeItem(id);
  });

  document.getElementById("restoreBtn").addEventListener("click", () => {
    saveCart(DEFAULT_CART);
    render();
    showToast("Sample items restored");
  });

  document.getElementById("backBtn").addEventListener("click", () => {
    if (window.history.length > 1) window.history.back();
    else window.location.href = "index.html";
  });
});
