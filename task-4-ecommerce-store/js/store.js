/**
 * NovaMart — E-Commerce Product Catalog & Interactive Cart Controller (Task 4)
 * Features:
 *  - Asynchronous catalog fetch from FakeStoreAPI (https://fakestoreapi.com/products)
 *  - Skeleton loading UI & offline resilient fallback catalog
 *  - Category filter pills, real-time search, and price/rating sorting
 *  - Persistent slide-out cart drawer: addToCart(), removeFromCart(), updateQuantity(), calculateTotal()
 *  - Simulated checkout modal with generated Order Reference confirmation
 */

const API_URL = "https://fakestoreapi.com/products";
const CART_STORAGE_KEY = "datheon_novamart_cart_v1";
const THEME_STORAGE_KEY = "datheon_novamart_theme";
const TAX_RATE = 0.085;
const FREE_SHIPPING_THRESHOLD = 100;
const FLAT_SHIPPING_FEE = 9.99;

let products = [];
let cart = [];

const catalogFilters = {
  category: "all",
  search: "",
  sort: "featured"
};

let toastTimer = null;

document.addEventListener("DOMContentLoaded", () => {
  initStoreTheme();
  loadCartFromStorage();
  bindStoreEvents();
  renderCartUI();
  fetchCatalog();
});

/* --------------------------------------------------------------------------
   1. Asynchronous Product Catalog Fetch (FakeStoreAPI)
   -------------------------------------------------------------------------- */
async function fetchCatalog() {
  const grid = document.getElementById("products-grid");
  const statusPill = document.getElementById("api-status-pill");

  if (grid) {
    grid.innerHTML = Array.from({ length: 8 })
      .map(() => `<div class="skeleton-card" aria-hidden="true"></div>`)
      .join("");
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    const response = await fetch(API_URL, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error("Empty catalog payload");
    }

    products = data;
    if (statusPill) statusPill.textContent = "⚡ Live FakeStoreAPI Feed Connected";
  } catch (error) {
    console.warn("FakeStoreAPI unreachable, activating built-in backup catalog:", error);
    products = getFallbackCatalog();
    if (statusPill) statusPill.textContent = "🛡️ Offline Backup Catalog Active";
  }

  const countEl = document.getElementById("catalog-count");
  if (countEl) countEl.textContent = String(products.length);

  renderProductsGrid();
}

/* --------------------------------------------------------------------------
   2. Catalog Filtering, Sorting & Rendering
   -------------------------------------------------------------------------- */
function getVisibleProducts() {
  const q = catalogFilters.search.toLowerCase().trim();

  const filtered = products.filter((item) => {
    if (catalogFilters.category !== "all" && item.category.toLowerCase() !== catalogFilters.category) {
      return false;
    }
    if (q) {
      const hay = `${item.title} ${item.description} ${item.category}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    if (catalogFilters.sort === "price-asc") return a.price - b.price;
    if (catalogFilters.sort === "price-desc") return b.price - a.price;
    if (catalogFilters.sort === "rating-desc") {
      return (b.rating?.rate || 0) - (a.rating?.rate || 0);
    }
    return a.id - b.id;
  });
}

function renderProductsGrid() {
  const grid = document.getElementById("products-grid");
  const emptyState = document.getElementById("empty-catalog");
  if (!grid || !emptyState) return;

  const list = getVisibleProducts();
  if (list.length === 0) {
    grid.innerHTML = "";
    emptyState.hidden = false;
    return;
  }

  emptyState.hidden = true;
  grid.innerHTML = list
    .map((product) => {
      const rate = product.rating?.rate ?? 4.5;
      const count = product.rating?.count ?? 80;

      return `
      <article class="product-card" data-product-id="${product.id}">
        <div class="product-img-wrap">
          <span class="product-cat-badge">${escapeHtml(product.category)}</span>
          <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.title)}" loading="lazy" />
          <button type="button" class="quickview-btn" data-qv-id="${product.id}">Quick View</button>
        </div>

        <div class="product-info">
          <div>
            <h3 class="product-title" title="${escapeHtml(product.title)}">${escapeHtml(product.title)}</h3>
            <p class="product-rating">★ ${rate.toFixed(1)} <span>(${count} reviews)</span></p>
          </div>

          <div class="product-bottom">
            <span class="product-price">${formatCurrency(product.price)}</span>
            <button type="button" class="btn-primary add-cart-btn" data-add-id="${product.id}">
              + Add to Cart
            </button>
          </div>
        </div>
      </article>
    `;
    })
    .join("");

  grid.querySelectorAll(".add-cart-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = Number(btn.dataset.addId);
      addToCart(id);
    });
  });

  grid.querySelectorAll(".quickview-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = Number(btn.dataset.qvId);
      openQuickView(id);
    });
  });
}

/* --------------------------------------------------------------------------
   3. Core Shopping Cart State Functions
      addToCart(), removeFromCart(), updateQuantity(), calculateTotal()
   -------------------------------------------------------------------------- */
function addToCart(productId, qtyToAdd = 1) {
  const product = products.find((p) => p.id === productId);
  if (!product) return;

  const existing = cart.find((item) => item.id === productId);
  if (existing) {
    existing.quantity += qtyToAdd;
  } else {
    cart.push({
      id: product.id,
      title: product.title,
      price: product.price,
      image: product.image,
      category: product.category,
      quantity: qtyToAdd
    });
  }

  saveCartToStorage();
  renderCartUI();
  showToast(`Added "${truncate(product.title, 28)}" to cart`);
}

function removeFromCart(productId) {
  cart = cart.filter((item) => item.id !== productId);
  saveCartToStorage();
  renderCartUI();
}

function updateQuantity(productId, delta) {
  const item = cart.find((entry) => entry.id === productId);
  if (!item) return;

  const nextQty = item.quantity + delta;
  if (nextQty <= 0) {
    removeFromCart(productId);
    return;
  }

  item.quantity = nextQty;
  saveCartToStorage();
  renderCartUI();
}

function calculateTotal() {
  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const tax = subtotal * TAX_RATE;
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : FLAT_SHIPPING_FEE;
  const total = subtotal + tax + shipping;

  return { itemCount, subtotal, tax, shipping, total };
}

function saveCartToStorage() {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  } catch (err) {
    console.error("Failed to persist cart:", err);
  }
}

function loadCartFromStorage() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        cart = parsed;
      }
    }
  } catch (err) {
    cart = [];
  }
}

/* --------------------------------------------------------------------------
   4. Cart Drawer Rendering & Controls
   -------------------------------------------------------------------------- */
function renderCartUI() {
  const { itemCount, subtotal, tax, shipping, total } = calculateTotal();

  const badge = document.getElementById("cart-count-badge");
  const summaryText = document.getElementById("drawer-item-summary");
  const container = document.getElementById("cart-items-container");
  const checkoutBtn = document.getElementById("proceed-checkout-btn");
  const clearBtn = document.getElementById("clear-cart-btn");

  if (badge) badge.textContent = String(itemCount);
  if (summaryText) summaryText.textContent = `${itemCount} ${itemCount === 1 ? "item" : "items"} selected`;

  // Free shipping progress meter
  const meterText = document.getElementById("shipping-meter-text");
  const meterFill = document.getElementById("shipping-meter-fill");
  const progressPct = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);
  if (meterFill) meterFill.style.width = `${progressPct}%`;
  if (meterText) {
    if (subtotal === 0) {
      meterText.innerHTML = `Spend <strong>${formatCurrency(FREE_SHIPPING_THRESHOLD)}</strong> to unlock <strong>FREE express shipping</strong>.`;
    } else if (subtotal < FREE_SHIPPING_THRESHOLD) {
      const diff = FREE_SHIPPING_THRESHOLD - subtotal;
      meterText.innerHTML = `Add <strong>${formatCurrency(diff)}</strong> more for <strong>FREE shipping</strong>!`;
    } else {
      meterText.innerHTML = `🎉 You unlocked <strong>FREE Express Shipping</strong>!`;
    }
  }

  // Totals breakdown
  document.getElementById("summary-subtotal").textContent = formatCurrency(subtotal);
  document.getElementById("summary-tax").textContent = formatCurrency(tax);
  document.getElementById("summary-shipping").textContent =
    subtotal === 0 ? "$0.00" : shipping === 0 ? "FREE" : formatCurrency(shipping);
  document.getElementById("summary-total").textContent = formatCurrency(total);

  if (checkoutBtn) checkoutBtn.disabled = cart.length === 0;
  if (clearBtn) clearBtn.hidden = cart.length === 0;

  if (!container) return;

  if (cart.length === 0) {
    container.innerHTML = `
      <div class="cart-empty-msg">
        <p style="font-size: 2rem; margin-bottom: 0.4rem;">🛍️</p>
        <strong>Your cart is currently empty</strong>
        <p style="font-size: 0.84rem; margin-top: 0.3rem;">Browse products and click "+ Add to Cart" to begin.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = cart
    .map(
      (item) => `
      <div class="cart-item" data-cart-id="${item.id}">
        <div class="cart-item-thumb">
          <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" />
        </div>
        <div class="cart-item-details">
          <div class="cart-item-title" title="${escapeHtml(item.title)}">${escapeHtml(item.title)}</div>
          <div class="cart-item-price">${formatCurrency(item.price)} × ${item.quantity} = ${formatCurrency(
        item.price * item.quantity
      )}</div>
          <div class="qty-controls">
            <div class="qty-stepper">
              <button type="button" class="qty-btn" data-qty-dec="${item.id}" aria-label="Decrease quantity">−</button>
              <span class="qty-value">${item.quantity}</span>
              <button type="button" class="qty-btn" data-qty-inc="${item.id}" aria-label="Increase quantity">+</button>
            </div>
            <button type="button" class="remove-item-btn" data-remove="${item.id}">Remove</button>
          </div>
        </div>
      </div>
    `
    )
    .join("");

  container.querySelectorAll("[data-qty-dec]").forEach((btn) => {
    btn.addEventListener("click", () => updateQuantity(Number(btn.dataset.qtyDec), -1));
  });
  container.querySelectorAll("[data-qty-inc]").forEach((btn) => {
    btn.addEventListener("click", () => updateQuantity(Number(btn.dataset.qtyInc), 1));
  });
  container.querySelectorAll("[data-remove]").forEach((btn) => {
    btn.addEventListener("click", () => removeFromCart(Number(btn.dataset.remove)));
  });
}

/* --------------------------------------------------------------------------
   5. Quick-View Modal & Simulated Checkout Modal
   -------------------------------------------------------------------------- */
function openQuickView(productId) {
  const product = products.find((p) => p.id === productId);
  const modal = document.getElementById("quickview-modal");
  const content = document.getElementById("quickview-content");
  if (!product || !modal || !content) return;

  content.innerHTML = `
    <div class="qv-layout">
      <div class="qv-img-box">
        <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.title)}" />
      </div>
      <div>
        <span class="task-tag" style="text-transform:capitalize;">${escapeHtml(product.category)}</span>
        <h2 id="qv-title" style="font-size:1.2rem; margin:0.55rem 0;">${escapeHtml(product.title)}</h2>
        <p class="product-rating" style="margin-bottom:0.75rem;">
          ★ ${(product.rating?.rate ?? 4.5).toFixed(1)} <span>(${product.rating?.count ?? 80} verified ratings)</span>
        </p>
        <p style="font-size:0.88rem; color:var(--text-sub); margin-bottom:1.1rem;">
          ${escapeHtml(product.description)}
        </p>
        <div style="display:flex; align-items:center; justify-content:space-between; gap:1rem;">
          <strong style="font-size:1.4rem; font-family:'JetBrains Mono', monospace;">${formatCurrency(
            product.price
          )}</strong>
          <button type="button" class="btn-primary" id="qv-add-btn">+ Add to Cart</button>
        </div>
      </div>
    </div>
  `;

  document.getElementById("qv-add-btn")?.addEventListener("click", () => {
    addToCart(product.id);
    modal.hidden = true;
  });

  modal.hidden = false;
}

function bindStoreEvents() {
  // Category filter buttons
  document.querySelectorAll(".cat-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      document.querySelectorAll(".cat-pill").forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      catalogFilters.category = pill.dataset.category;
      renderProductsGrid();
    });
  });

  // Search & Sort
  document.getElementById("product-search")?.addEventListener("input", (event) => {
    catalogFilters.search = event.target.value;
    renderProductsGrid();
  });

  document.getElementById("sort-select")?.addEventListener("change", (event) => {
    catalogFilters.sort = event.target.value;
    renderProductsGrid();
  });

  document.getElementById("reset-filters-btn")?.addEventListener("click", () => {
    catalogFilters.category = "all";
    catalogFilters.search = "";
    catalogFilters.sort = "featured";
    document.getElementById("product-search").value = "";
    document.getElementById("sort-select").value = "featured";
    document.querySelectorAll(".cat-pill").forEach((p) => {
      p.classList.toggle("active", p.dataset.category === "all");
    });
    renderProductsGrid();
  });

  // Slide-out drawer open/close
  const drawer = document.getElementById("cart-drawer");
  const backdrop = document.getElementById("drawer-backdrop");
  const openBtn = document.getElementById("open-cart-btn");

  const setDrawerOpen = (open) => {
    if (!drawer || !backdrop) return;
    drawer.classList.toggle("is-open", open);
    drawer.setAttribute("aria-hidden", String(!open));
    openBtn?.setAttribute("aria-expanded", String(open));
    backdrop.hidden = !open;
    document.body.style.overflow = open ? "hidden" : "";
  };

  openBtn?.addEventListener("click", () => setDrawerOpen(true));
  document.getElementById("close-cart-btn")?.addEventListener("click", () => setDrawerOpen(false));
  backdrop?.addEventListener("click", () => setDrawerOpen(false));

  document.getElementById("clear-cart-btn")?.addEventListener("click", () => {
    cart = [];
    saveCartToStorage();
    renderCartUI();
  });

  // Quick-view modal close
  const qvModal = document.getElementById("quickview-modal");
  document.getElementById("close-qv-btn")?.addEventListener("click", () => {
    if (qvModal) qvModal.hidden = true;
  });
  qvModal?.addEventListener("click", (event) => {
    if (event.target === qvModal) qvModal.hidden = true;
  });

  // Checkout workflow
  const checkoutModal = document.getElementById("checkout-modal");
  const formView = document.getElementById("checkout-form-view");
  const confirmView = document.getElementById("order-confirmation-view");

  document.getElementById("proceed-checkout-btn")?.addEventListener("click", () => {
    if (cart.length === 0) return;
    setDrawerOpen(false);
    const { total } = calculateTotal();
    document.getElementById("checkout-payable-amount").textContent = formatCurrency(total);
    formView.hidden = false;
    confirmView.hidden = true;
    checkoutModal.hidden = false;
  });

  const closeCheckout = () => {
    if (checkoutModal) checkoutModal.hidden = true;
  };

  document.getElementById("close-checkout-btn")?.addEventListener("click", closeCheckout);
  checkoutModal?.addEventListener("click", (event) => {
    if (event.target === checkoutModal) closeCheckout();
  });

  document.getElementById("checkout-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const customerName = document.getElementById("cust-name").value.trim();
    const customerEmail = document.getElementById("cust-email").value.trim();
    const customerAddress = document.getElementById("cust-address").value.trim();
    const paymentMethod = document.getElementById("cust-payment").value;

    if (!customerName || !customerEmail || !customerAddress) return;

    const { itemCount, total } = calculateTotal();
    const orderRef = `ORD-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    formView.hidden = true;
    confirmView.hidden = false;
    confirmView.innerHTML = `
      <div style="text-align:center; padding: 0.75rem 0;">
        <div style="font-size:2.6rem; margin-bottom:0.5rem;">✅</div>
        <span class="task-tag">${orderRef}</span>
        <h2 style="font-size:1.4rem; margin:0.6rem 0 0.35rem;">Order Confirmed!</h2>
        <p style="font-size:0.9rem; color:var(--text-sub); margin-bottom:1.2rem;">
          Thank you, <strong>${escapeHtml(customerName)}</strong>. A confirmation receipt for
          <strong>${itemCount} ${itemCount === 1 ? "item" : "items"} (${formatCurrency(total)})</strong>
          has been logged for <strong>${escapeHtml(customerEmail)}</strong>.
        </p>
        <div style="background:var(--bg-elevated); border:1px solid var(--border); border-radius:0.75rem; padding:0.95rem; text-align:left; font-size:0.84rem; margin-bottom:1.25rem;">
          <div><strong>Shipping To:</strong> ${escapeHtml(customerAddress)}</div>
          <div style="margin-top:0.3rem;"><strong>Payment:</strong> ${escapeHtml(paymentMethod)}</div>
        </div>
        <button type="button" class="btn-primary btn-block" id="finish-order-btn">Continue Shopping</button>
      </div>
    `;

    cart = [];
    saveCartToStorage();
    renderCartUI();
    event.target.reset();

    document.getElementById("finish-order-btn")?.addEventListener("click", closeCheckout);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      setDrawerOpen(false);
      if (qvModal) qvModal.hidden = true;
      closeCheckout();
    }
  });
}

/* --------------------------------------------------------------------------
   6. Utilities, Theme & Resilient Fallback Catalog
   -------------------------------------------------------------------------- */
function initStoreTheme() {
  const root = document.documentElement;
  const saved = localStorage.getItem(THEME_STORAGE_KEY);
  if (saved === "light" || saved === "dark") {
    root.setAttribute("data-theme", saved);
  }
  document.getElementById("theme-toggle")?.addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
    root.setAttribute("data-theme", next);
    localStorage.setItem(THEME_STORAGE_KEY, next);
  });
}

function showToast(message) {
  const toast = document.getElementById("store-toast");
  if (!toast) return;
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.hidden = true;
  }, 2200);
}

function formatCurrency(value) {
  return `$${Number(value).toFixed(2)}`;
}

function truncate(str, max) {
  return str.length > max ? `${str.slice(0, max)}…` : str;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function makeSvgPlaceholder(label, colorHex) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="260" viewBox="0 0 260 260">
    <rect width="260" height="260" rx="24" fill="${colorHex}" opacity="0.12"/>
    <text x="50%" y="52%" dominant-baseline="middle" text-anchor="middle" font-family="Inter, sans-serif" font-size="20" font-weight="700" fill="${colorHex}">${label}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function getFallbackCatalog() {
  return [
    {
      id: 1,
      title: "Pro Ultrawide 34-Inch Curved Developer Monitor",
      price: 349.99,
      description: "WQHD IPS panel with USB-C 90W power delivery and ergonomic stand.",
      category: "electronics",
      image: makeSvgPlaceholder("34\" Monitor", "#2563eb"),
      rating: { rate: 4.8, count: 214 }
    },
    {
      id: 2,
      title: "Portable NVMe 2TB Solid State Drive USB 3.2",
      price: 129.5,
      description: "Compact shock-resistant aluminum enclosure with 1050MB/s read speeds.",
      category: "electronics",
      image: makeSvgPlaceholder("2TB NVMe SSD", "#0891b2"),
      rating: { rate: 4.7, count: 319 }
    },
    {
      id: 3,
      title: "Minimalist Sterling Silver Geometric Pendant",
      price: 68.0,
      description: "Hand-polished 925 sterling silver chain designed for everyday wear.",
      category: "jewelery",
      image: makeSvgPlaceholder("Silver Pendant", "#d97706"),
      rating: { rate: 4.6, count: 95 }
    },
    {
      id: 4,
      title: "Classic Rose Gold Pavé Bracelet",
      price: 145.0,
      description: "Precision-set stones with secure box clasp in 18k rose gold plating.",
      category: "jewelery",
      image: makeSvgPlaceholder("Gold Bracelet", "#b45309"),
      rating: { rate: 4.9, count: 142 }
    },
    {
      id: 5,
      title: "Structured Cotton Twill Overshirt Jacket",
      price: 59.99,
      description: "Breathable heavyweight organic cotton twill tailored for layering.",
      category: "men's clothing",
      image: makeSvgPlaceholder("Twill Jacket", "#059669"),
      rating: { rate: 4.5, count: 180 }
    },
    {
      id: 6,
      title: "Lightweight Merino Everyday Crewneck",
      price: 44.0,
      description: "Temperature-regulating fine merino knit with reinforced cuffs.",
      category: "men's clothing",
      image: makeSvgPlaceholder("Merino Crew", "#4f46e5"),
      rating: { rate: 4.4, count: 112 }
    },
    {
      id: 7,
      title: "Water-Repellent Commuter Trench Coat",
      price: 89.95,
      description: "Windproof breathable shell with interior laptop pocket and storm flap.",
      category: "women's clothing",
      image: makeSvgPlaceholder("Trench Coat", "#7c3aed"),
      rating: { rate: 4.7, count: 204 }
    },
    {
      id: 8,
      title: "Soft Ribbed Knit Lounge Cardigan",
      price: 48.5,
      description: "Relaxed silhouette knit from recycled cotton blend yarns.",
      category: "women's clothing",
      image: makeSvgPlaceholder("Knit Cardigan", "#db2777"),
      rating: { rate: 4.6, count: 163 }
    }
  ];
}
