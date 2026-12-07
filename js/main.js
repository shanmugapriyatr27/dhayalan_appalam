/**
 * Shared UI interactions across all pages:
 * - Navbar scroll state & responsive close
 * - Slide-over Shopping Cart Drawer
 * - Newsletter / Offer email collection forms
 * - Toast notifications & image fallbacks
 */
(function (global) {
  "use strict";

  const S = global.DhayalanStorage;

  function showToast(message, type = "info") {
    let container = document.getElementById("toast-container");
    if (!container) {
      container = document.createElement("div");
      container.id = "toast-container";
      container.className = "toast-container-custom";
      document.body.appendChild(container);
    }

    const iconMap = {
      success: "bi-check-circle-fill text-success",
      error: "bi-exclamation-triangle-fill text-danger",
      info: "bi-bag-check-fill text-warning"
    };

    const toast = document.createElement("div");
    toast.className = `toast-item ${type}`;
    toast.innerHTML = `
      <i class="bi ${iconMap[type] || iconMap.info} fs-5"></i>
      <div class="flex-grow-1 small fw-semibold">${S.escapeHtml(message)}</div>
    `;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(10px)";
      toast.style.transition = "all 0.25s ease";
      setTimeout(() => toast.remove(), 260);
    }, 3200);
  }

  function initNavbar() {
    const navbar = document.querySelector(".site-navbar");
    if (!navbar) return;

    const onScroll = () => {
      if (window.scrollY > 24) {
        navbar.classList.add("scrolled");
      } else {
        navbar.classList.remove("scrolled");
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  function ensureCartDrawerDOM() {
    if (document.getElementById("cart-drawer")) return;

    const wrapper = document.createElement("div");
    wrapper.innerHTML = `
      <div id="cart-drawer-backdrop" class="cart-drawer-backdrop" aria-hidden="true"></div>
      <aside id="cart-drawer" class="cart-drawer" aria-label="Shopping Cart" aria-hidden="true">
        <div class="cart-drawer-header">
          <div class="d-flex align-items-center gap-2">
            <i class="bi bi-basket2-fill fs-5 text-warning"></i>
            <h3>Your Appalam Basket</h3>
          </div>
          <button type="button" class="btn-close btn-close-white" id="close-cart-btn" aria-label="Close basket"></button>
        </div>
        <div class="cart-drawer-body" id="cart-drawer-items"></div>
        <div class="cart-drawer-footer" id="cart-drawer-footer"></div>
      </aside>
    `;
    document.body.appendChild(wrapper);

    document.getElementById("close-cart-btn").addEventListener("click", closeCartDrawer);
    document.getElementById("cart-drawer-backdrop").addEventListener("click", closeCartDrawer);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeCartDrawer();
    });
  }

  function openCartDrawer() {
    ensureCartDrawerDOM();
    renderCartDrawer();
    document.getElementById("cart-drawer").classList.add("open");
    document.getElementById("cart-drawer-backdrop").classList.add("open");
    document.getElementById("cart-drawer").setAttribute("aria-hidden", "false");
  }

  function closeCartDrawer() {
    const drawer = document.getElementById("cart-drawer");
    const backdrop = document.getElementById("cart-drawer-backdrop");
    if (!drawer || !backdrop) return;
    drawer.classList.remove("open");
    backdrop.classList.remove("open");
    drawer.setAttribute("aria-hidden", "true");
  }

  function renderCartBadge() {
    const summary = S.getCartSummary();
    document.querySelectorAll("[data-cart-count]").forEach((badge) => {
      badge.textContent = summary.totalPackets;
    });
  }

  function renderCartDrawer() {
    const body = document.getElementById("cart-drawer-items");
    const footer = document.getElementById("cart-drawer-footer");
    if (!body || !footer) return;

    const { items, totalPackets, totalAmount } = S.getCartSummary();

    if (items.length === 0) {
      body.innerHTML = `
        <div class="text-center py-5">
          <i class="bi bi-basket text-muted" style="font-size: 3rem;"></i>
          <h5 class="mt-3 fw-bold">Your basket is empty</h5>
          <p class="text-muted small mb-4">Add traditional handmade appalams from our product catalog.</p>
          <a href="products.html" class="btn-brand btn-sm">Browse Varieties</a>
        </div>
      `;
      footer.innerHTML = "";
      return;
    }

    body.innerHTML = items
      .map(
        (item) => `
      <div class="cart-item-row">
        <img
          src="${S.escapeHtml(item.image)}"
          alt="${S.escapeHtml(item.productName)}"
          class="cart-item-thumb"
          onerror="this.onerror=null;this.src='${S.escapeHtml(item.fallbackImage || "images/roll.jpeg")}';"
        >
        <div class="flex-grow-1 min-width-0">
          <div class="fw-bold text-truncate">${S.escapeHtml(item.productName)}</div>
          <div class="small text-muted">${S.escapeHtml(item.weight)} • ${S.formatCurrency(item.unitPrice)} / pkt</div>
          <div class="d-flex align-items-center justify-content-between mt-2">
            <div class="qty-stepper">
              <button type="button" data-cart-dec="${S.escapeHtml(item.id)}" aria-label="Decrease quantity">-</button>
              <span>${item.packets} pkt</span>
              <button type="button" data-cart-inc="${S.escapeHtml(item.id)}" aria-label="Increase quantity">+</button>
            </div>
            <strong class="text-danger">${S.formatCurrency(item.lineTotal)}</strong>
          </div>
        </div>
        <button type="button" class="btn btn-sm btn-link text-danger p-1" data-cart-remove="${S.escapeHtml(item.id)}" title="Remove item" aria-label="Remove item">
          <i class="bi bi-trash3"></i>
        </button>
      </div>
    `
      )
      .join("");

    footer.innerHTML = `
      <div class="d-flex justify-content-between align-items-center mb-2">
        <span class="text-muted small">Total Packets</span>
        <strong>${totalPackets} Packet${totalPackets > 1 ? "s" : ""}</strong>
      </div>
      <div class="d-flex justify-content-between align-items-center mb-3">
        <span class="fw-bold">Estimated Subtotal</span>
        <span class="fs-5 fw-bold text-danger">${S.formatCurrency(totalAmount)}</span>
      </div>
      <div class="d-grid gap-2">
        <a href="order.html?mode=cart" class="btn-brand text-center">
          <i class="bi bi-bag-check"></i> Proceed to Order
        </a>
        <button type="button" id="clear-cart-drawer-btn" class="btn btn-outline-secondary btn-sm rounded-pill">
          Clear Basket
        </button>
      </div>
    `;

    body.querySelectorAll("[data-cart-inc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-cart-inc");
        const found = S.getCart().find((i) => i.id === id);
        if (found) S.updateCartItemPackets(id, found.packets + 1);
      });
    });

    body.querySelectorAll("[data-cart-dec]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-cart-dec");
        const found = S.getCart().find((i) => i.id === id);
        if (found) S.updateCartItemPackets(id, found.packets - 1);
      });
    });

    body.querySelectorAll("[data-cart-remove]").forEach((btn) => {
      btn.addEventListener("click", () => {
        S.removeFromCart(btn.getAttribute("data-cart-remove"));
      });
    });

    const clearBtn = document.getElementById("clear-cart-drawer-btn");
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        S.clearCart();
        showToast("Basket cleared", "info");
      });
    }
  }

  function initCartControls() {
    renderCartBadge();
    document.querySelectorAll("[data-open-cart]").forEach((btn) => {
      btn.addEventListener("click", openCartDrawer);
    });
    global.addEventListener("dhayalan:cart-updated", () => {
      renderCartBadge();
      if (document.getElementById("cart-drawer")?.classList.contains("open")) {
        renderCartDrawer();
      }
    });
  }

  function initNewsletterForms() {
    document.querySelectorAll("[data-newsletter-form]").forEach((form) => {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const input = form.querySelector("input[type='email']");
        const feedback = form.querySelector("[data-newsletter-feedback]");
        const emailVal = input ? input.value.trim() : "";

        if (!S.isValidEmail(emailVal)) {
          if (input) input.classList.add("is-invalid");
          if (feedback) {
            feedback.className = "small mt-2 text-danger fw-semibold";
            feedback.textContent = "Please enter a valid email address (e.g., name@example.com).";
          }
          return;
        }

        if (input) input.classList.remove("is-invalid");
        const res = S.addEmail(emailVal, "Offer Signup");
        if (res.ok) {
          if (feedback) {
            feedback.className = "small mt-2 text-success fw-semibold";
            feedback.textContent = "Subscribed! Saved locally in this browser for Dhayalan Appalam offer updates.";
          }
          showToast("Email added to offer list!", "success");
          form.reset();
        } else if (res.reason === "duplicate") {
          if (feedback) {
            feedback.className = "small mt-2 text-warning-emphasis fw-semibold";
            feedback.textContent = "This email is already saved in your browser's offer list.";
          }
        }
      });
    });
  }

  function initImageFallbacks() {
    document.querySelectorAll("img[data-fallback]").forEach((img) => {
      img.addEventListener("error", function handleErr() {
        img.removeEventListener("error", handleErr);
        img.src = img.getAttribute("data-fallback");
      });
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initNavbar();
    initCartControls();
    initNewsletterForms();
    initImageFallbacks();
  });

  global.DhayalanUI = {
    showToast,
    openCartDrawer,
    closeCartDrawer
  };
})(window);
