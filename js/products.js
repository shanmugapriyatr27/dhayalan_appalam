/**
 * Interactive Product Catalog:
 * - Category filtering, search, and price sorting
 * - Pack weight selection (Half KG / 1 KG)
 * - Packet quantity selection (1 to 4+ Packets)
 * - Add to Cart (localStorage) & Buy Now (pre-filled order page)
 */
(function (global) {
  "use strict";

  const DATA = global.DHAYALAN_DATA;
  const S = global.DhayalanStorage;
  const UI = global.DhayalanUI;

  const state = {
    category: "all",
    search: "",
    sort: "default",
    selections: {} // productId -> { weight: "Half KG", packets: 1 }
  };

  function getSelection(productId) {
    if (!state.selections[productId]) {
      state.selections[productId] = { weight: "Half KG", packets: 1 };
    }
    return state.selections[productId];
  }

  function getFilteredProducts() {
    let list = S.getProducts().slice();

    if (state.category !== "all") {
      list = list.filter((p) => p.category === state.category);
    }

    if (state.search.trim()) {
      const q = state.search.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.categoryLabel.toLowerCase().includes(q)
      );
    }

    if (state.sort === "price-asc") {
      list.sort((a, b) => a.prices["Half KG"] - b.prices["Half KG"]);
    } else if (state.sort === "price-desc") {
      list.sort((a, b) => b.prices["Half KG"] - a.prices["Half KG"]);
    }

    return list;
  }

  function renderProducts() {
    const grid = document.getElementById("products-grid");
    const countLabel = document.getElementById("products-count-label");
    if (!grid) return;

    const allProducts = S.getProducts();
    const products = getFilteredProducts();
    if (countLabel) {
      countLabel.textContent = `Showing ${products.length} of ${allProducts.length} varieties`;
    }

    if (products.length === 0) {
      grid.innerHTML = `
        <div class="col-12">
          <div class="surface-card text-center py-5">
            <i class="bi bi-search text-muted fs-1"></i>
            <h4 class="mt-3 fw-bold">No matching appalam varieties found</h4>
            <p class="text-muted mb-3">Try clearing your search or selecting "All Varieties".</p>
            <button type="button" class="btn-outline-brand" id="reset-filters-btn">Show All Varieties</button>
          </div>
        </div>
      `;
      const resetBtn = document.getElementById("reset-filters-btn");
      if (resetBtn) {
        resetBtn.addEventListener("click", () => {
          state.category = "all";
          state.search = "";
          state.sort = "default";
          const searchInput = document.getElementById("product-search");
          const sortSelect = document.getElementById("product-sort");
          if (searchInput) searchInput.value = "";
          if (sortSelect) sortSelect.value = "default";
          updateCategoryButtons();
          renderProducts();
        });
      }
      return;
    }

    grid.innerHTML = products
      .map((product) => {
        const sel = getSelection(product.id);
        const unitPrice = product.prices[sel.weight];
        const lineTotal = unitPrice * sel.packets;
        const buyUrl = `order.html?product=${encodeURIComponent(product.name)}&weight=${encodeURIComponent(
          sel.weight
        )}&packets=${sel.packets}`;

        return `
        <div class="col-md-6 col-lg-4">
          <article class="product-card" data-product-id="${S.escapeHtml(product.id)}">
            <div class="product-img-wrap">
              <img
                src="${S.escapeHtml(product.image)}"
                alt="${S.escapeHtml(product.name)}"
                loading="lazy"
                onerror="this.onerror=null;this.src='${S.escapeHtml(product.fallbackImage)}';"
              >
              <span class="product-category-badge">${S.escapeHtml(product.categoryLabel)}</span>
            </div>
            <div class="product-body">
              <h2 class="product-title">${S.escapeHtml(product.name)}</h2>
              <p class="product-desc">${S.escapeHtml(product.description)}</p>

              <div class="weight-selector" role="group" aria-label="Select pack weight for ${S.escapeHtml(product.name)}">
                ${["Half KG", "1 KG"]
                  .map(
                    (w) => `
                  <button
                    type="button"
                    class="weight-option-btn ${sel.weight === w ? "active" : ""}"
                    data-select-weight="${w}"
                    data-pid="${S.escapeHtml(product.id)}"
                  >
                    <span class="w-label">${w}</span>
                    <span class="w-price">${S.formatCurrency(product.prices[w])}</span>
                  </button>
                `
                  )
                  .join("")}
              </div>

              <div class="packet-selector-label">Select Packets</div>
              <div class="packet-pills" role="group" aria-label="Select packet count for ${S.escapeHtml(product.name)}">
                ${product.packetOptions
                  .map(
                    (pkt) => `
                  <button
                    type="button"
                    class="packet-pill-btn ${sel.packets === pkt ? "active" : ""}"
                    data-select-packet="${pkt}"
                    data-pid="${S.escapeHtml(product.id)}"
                  >
                    ${pkt} Packet
                  </button>
                `
                  )
                  .join("")}
              </div>

              <div class="product-price-bar">
                <div>
                  <div class="small text-muted">${S.escapeHtml(sel.weight)} × ${sel.packets} Packet${
          sel.packets > 1 ? "s" : ""
        }</div>
                </div>
                <div class="line-total">${S.formatCurrency(lineTotal)}</div>
              </div>

              <div class="product-actions">
                <button
                  type="button"
                  class="btn-outline-brand btn-sm-brand"
                  data-add-cart="${S.escapeHtml(product.id)}"
                >
                  <i class="bi bi-basket2"></i> Add to Cart
                </button>
                <a
                  href="${buyUrl}"
                  class="btn-brand btn-sm-brand"
                  data-buy-now="${S.escapeHtml(product.id)}"
                >
                  Buy Now <i class="bi bi-arrow-right"></i>
                </a>
              </div>
            </div>
          </article>
        </div>
      `;
      })
      .join("");

    attachCardListeners();
  }

  function attachCardListeners() {
    document.querySelectorAll("[data-select-weight]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pid = btn.getAttribute("data-pid");
        const weight = btn.getAttribute("data-select-weight");
        getSelection(pid).weight = weight;
        renderProducts();
      });
    });

    document.querySelectorAll("[data-select-packet]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pid = btn.getAttribute("data-pid");
        const packets = parseInt(btn.getAttribute("data-select-packet"), 10) || 1;
        getSelection(pid).packets = packets;
        renderProducts();
      });
    });

    document.querySelectorAll("[data-add-cart]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pid = btn.getAttribute("data-add-cart");
        const product = S.getProducts().find((p) => p.id === pid);
        if (!product) return;
        const sel = getSelection(pid);
        S.addToCart(product, sel.weight, sel.packets);
        UI.showToast(
          `Added ${sel.packets} × ${product.name} (${sel.weight}) to basket!`,
          "success"
        );
      });
    });
  }

  function updateCategoryButtons() {
    document.querySelectorAll("[data-filter-category]").forEach((btn) => {
      const cat = btn.getAttribute("data-filter-category");
      btn.classList.toggle("active", cat === state.category);
    });
  }

  function initToolbar() {
    document.querySelectorAll("[data-filter-category]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.category = btn.getAttribute("data-filter-category");
        updateCategoryButtons();
        renderProducts();
      });
    });

    const searchInput = document.getElementById("product-search");
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        state.search = e.target.value;
        renderProducts();
      });
    }

    const sortSelect = document.getElementById("product-sort");
    if (sortSelect) {
      sortSelect.addEventListener("change", (e) => {
        state.sort = e.target.value;
        renderProducts();
      });
    }
  }

  function renderFeaturedHome() {
    const grid = document.getElementById("featured-products-grid");
    if (!grid) return;

    const featured = S.getProducts().filter((p) => p.featured).slice(0, 4);
    grid.innerHTML = featured
      .map((product) => {
        const buyUrl = `order.html?product=${encodeURIComponent(
          product.name
        )}&weight=Half%20KG&packets=1`;
        return `
        <div class="col-sm-6 col-lg-3">
          <article class="product-card">
            <div class="product-img-wrap" style="height:200px;">
              <img
                src="${S.escapeHtml(product.image)}"
                alt="${S.escapeHtml(product.name)}"
                loading="lazy"
                onerror="this.onerror=null;this.src='${S.escapeHtml(product.fallbackImage)}';"
              >
              <span class="product-category-badge">${S.escapeHtml(product.categoryLabel)}</span>
            </div>
            <div class="product-body">
              <h3 class="product-title fs-5">${S.escapeHtml(product.name)}</h3>
              <p class="product-desc small">${S.escapeHtml(product.description)}</p>
              <div class="d-flex justify-content-between align-items-center small py-2 px-2 rounded-3 mb-3 mt-auto" style="background:var(--bg-warm);">
                <span>Half KG: <strong class="text-danger">${S.formatCurrency(product.prices["Half KG"])}</strong></span>
                <span>1 KG: <strong class="text-danger">${S.formatCurrency(product.prices["1 KG"])}</strong></span>
              </div>
              <div class="product-actions">
                <button
                  type="button"
                  class="btn-outline-brand btn-sm-brand"
                  data-quick-add="${S.escapeHtml(product.id)}"
                >
                  <i class="bi bi-basket2"></i> Add
                </button>
                <a href="${buyUrl}" class="btn-brand btn-sm-brand">
                  Order <i class="bi bi-arrow-right"></i>
                </a>
              </div>
            </div>
          </article>
        </div>
      `;
      })
      .join("");

    grid.querySelectorAll("[data-quick-add]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pid = btn.getAttribute("data-quick-add");
        const product = S.getProducts().find((p) => p.id === pid);
        if (!product) return;
        S.addToCart(product, "Half KG", 1);
        UI.showToast(`Added ${product.name} (Half KG) to basket!`, "success");
      });
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    renderFeaturedHome();
    if (!document.getElementById("products-grid")) return;
    initToolbar();
    renderProducts();
  });
})(window);
