/**
 * Order Checkout & Local Order History
 * Replaces order.php & save_order.php for static Netlify hosting.
 */
(function (global) {
  "use strict";

  const DATA = global.DHAYALAN_DATA;
  const S = global.DhayalanStorage;
  const UI = global.DhayalanUI;

  let orderMode = "single"; // "cart" or "single"

  function getQueryParams() {
    const params = new URLSearchParams(global.location.search);
    return {
      mode: params.get("mode"),
      product: params.get("product"),
      weight: params.get("weight"),
      packets: params.get("packets")
    };
  }

  function findProductByNameOrId(val) {
    const products = S.getProducts();
    if (!products.length) return null;
    if (!val) return products[0];
    const q = val.trim().toLowerCase();
    return (
      products.find(
        (p) => p.name.toLowerCase() === q || p.id.toLowerCase() === q
      ) || products[0]
    );
  }

  function populateSingleSelectors(initial) {
    const productSelect = document.getElementById("order-product");
    const weightSelect = document.getElementById("order-weight");
    const packetsSelect = document.getElementById("order-packets");
    if (!productSelect || !weightSelect || !packetsSelect) return;

    const products = S.getProducts();
    productSelect.innerHTML = products
      .map(
        (p) =>
          `<option value="${S.escapeHtml(p.name)}">${S.escapeHtml(p.name)} (Half KG ₹${
            p.prices["Half KG"]
          } / 1 KG ₹${p.prices["1 KG"]})</option>`
      )
      .join("");

    const matched = findProductByNameOrId(initial.product);
    if (matched) {
      productSelect.value = matched.name;
    }

    if (initial.weight && (initial.weight === "Half KG" || initial.weight === "1 KG")) {
      weightSelect.value = initial.weight;
    }

    if (initial.packets && parseInt(initial.packets, 10) >= 1) {
      const pVal = Math.min(10, Math.max(1, parseInt(initial.packets, 10)));
      if (![...packetsSelect.options].some((o) => o.value === String(pVal))) {
        const opt = document.createElement("option");
        opt.value = String(pVal);
        opt.textContent = `${pVal} Packets`;
        packetsSelect.appendChild(opt);
      }
      packetsSelect.value = String(pVal);
    }
  }

  function getActiveOrderItems() {
    if (orderMode === "cart") {
      return S.getCart();
    }
    const products = S.getProducts();
    if (!products.length) return [];
    const productName = document.getElementById("order-product")?.value || products[0].name;
    const weight = document.getElementById("order-weight")?.value || "Half KG";
    const packets = parseInt(document.getElementById("order-packets")?.value, 10) || 1;
    const product = findProductByNameOrId(productName);
    if (!product) return [];
    const unitPrice = product.prices[weight] || product.prices["Half KG"];
    return [
      {
        productId: product.id,
        productName: product.name,
        weight,
        packets,
        unitPrice,
        lineTotal: unitPrice * packets,
        image: product.image,
        fallbackImage: product.fallbackImage
      }
    ];
  }

  function renderOrderSummary() {
    const summaryContainer = document.getElementById("order-summary-items");
    const totalEl = document.getElementById("order-summary-total");
    const packetCountEl = document.getElementById("order-summary-packets");
    const hiddenItemsField = document.getElementById("netlify-order-items");
    const hiddenTotalField = document.getElementById("netlify-order-total");
    const singleFieldsWrap = document.getElementById("single-product-fields");

    if (!summaryContainer) return;

    if (singleFieldsWrap) {
      singleFieldsWrap.classList.toggle("d-none", orderMode === "cart");
    }

    const items = getActiveOrderItems();
    const totalPackets = items.reduce((sum, i) => sum + i.packets, 0);
    const totalAmount = items.reduce((sum, i) => sum + i.lineTotal, 0);

    if (items.length === 0) {
      summaryContainer.innerHTML = `
        <div class="text-center py-4">
          <p class="text-muted mb-2">Your basket is currently empty.</p>
          <button type="button" class="btn btn-sm btn-outline-danger rounded-pill" id="switch-to-single-btn">
            Select a Product Manually
          </button>
        </div>
      `;
      const swBtn = document.getElementById("switch-to-single-btn");
      if (swBtn) {
        swBtn.addEventListener("click", () => {
          setOrderMode("single");
        });
      }
    } else {
      summaryContainer.innerHTML = items
        .map(
          (item) => `
        <div class="d-flex align-items-center justify-content-between py-2 border-bottom">
          <div class="d-flex align-items-center gap-2">
            <img
              src="${S.escapeHtml(item.image)}"
              alt="${S.escapeHtml(item.productName)}"
              style="width:44px;height:44px;object-fit:cover;border-radius:8px;"
              onerror="this.onerror=null;this.src='${S.escapeHtml(item.fallbackImage || "images/roll.jpeg")}';"
            >
            <div>
              <div class="fw-bold small">${S.escapeHtml(item.productName)}</div>
              <div class="text-muted" style="font-size:0.78rem;">
                ${S.escapeHtml(item.weight)} × ${item.packets} Packet${item.packets > 1 ? "s" : ""} (${S.formatCurrency(item.unitPrice)} each)
              </div>
            </div>
          </div>
          <div class="fw-bold text-danger">${S.formatCurrency(item.lineTotal)}</div>
        </div>
      `
        )
        .join("");
    }

    if (totalEl) totalEl.textContent = S.formatCurrency(totalAmount);
    if (packetCountEl) packetCountEl.textContent = `${totalPackets} Packet${totalPackets !== 1 ? "s" : ""}`;
    if (hiddenItemsField) {
      hiddenItemsField.value = items
        .map((i) => `${i.productName} (${i.weight} x ${i.packets} = ₹${i.lineTotal})`)
        .join("; ");
    }
    if (hiddenTotalField) {
      hiddenTotalField.value = `₹${totalAmount}`;
    }
  }

  function setOrderMode(mode) {
    orderMode = mode;
    const cartBtn = document.getElementById("mode-cart-btn");
    const singleBtn = document.getElementById("mode-single-btn");
    if (cartBtn && singleBtn) {
      cartBtn.classList.toggle("active", mode === "cart");
      singleBtn.classList.toggle("active", mode === "single");
    }
    renderOrderSummary();
  }

  function validateOrderForm() {
    let valid = true;

    const checks = [
      {
        id: "cust-name",
        test: (v) => v.trim().length >= 2,
        msg: "Please enter your full name (at least 2 characters)."
      },
      {
        id: "cust-email",
        test: (v) => S.isValidEmail(v),
        msg: "Please enter a valid email address."
      },
      {
        id: "cust-phone",
        test: (v) => S.isValidPhone(v),
        msg: "Please enter a valid 10-digit phone number."
      },
      {
        id: "cust-location",
        test: (v) => v.trim().length >= 4,
        msg: "Please enter your delivery location / full address."
      }
    ];

    checks.forEach(({ id, test, msg }) => {
      const input = document.getElementById(id);
      const errEl = document.getElementById(`${id}-error`);
      if (!input) return;
      const ok = test(input.value);
      input.classList.toggle("is-invalid", !ok);
      if (errEl) {
        errEl.textContent = msg;
        errEl.classList.toggle("show", !ok);
      }
      if (!ok) valid = false;
    });

    const items = getActiveOrderItems();
    if (items.length === 0) {
      UI.showToast("Please add at least one product to place an order.", "error");
      valid = false;
    }

    return valid;
  }

  function showOrderReceipt(order) {
    const formCard = document.getElementById("order-form-section");
    const receiptCard = document.getElementById("order-receipt-section");
    const receiptBody = document.getElementById("order-receipt-details");
    if (!formCard || !receiptCard || !receiptBody) return;

    formCard.classList.add("d-none");
    receiptCard.classList.remove("d-none");

    const itemsHtml = order.items
      .map(
        (i) => `
      <li class="list-group-item d-flex justify-content-between align-items-center px-0">
        <span><strong>${S.escapeHtml(i.productName)}</strong> — ${S.escapeHtml(i.weight)} × ${i.packets} Packet${
          i.packets > 1 ? "s" : ""
        }</span>
        <span class="fw-bold">${S.formatCurrency(i.lineTotal)}</span>
      </li>
    `
      )
      .join("");

    receiptBody.innerHTML = `
      <div class="alert alert-success d-flex align-items-center gap-2 rounded-3">
        <i class="bi bi-check-circle-fill fs-4"></i>
        <div>
          <strong>Order Recorded in Browser!</strong> Order ID: <code>${S.escapeHtml(order.id)}</code>
        </div>
      </div>
      <div class="row g-3 mb-3 small">
        <div class="col-sm-6">
          <div class="text-muted">Customer</div>
          <div class="fw-bold">${S.escapeHtml(order.name)}</div>
        </div>
        <div class="col-sm-6">
          <div class="text-muted">Phone</div>
          <div class="fw-bold">${S.escapeHtml(order.phone)}</div>
        </div>
        <div class="col-sm-6">
          <div class="text-muted">Email</div>
          <div class="fw-bold">${S.escapeHtml(order.email)}</div>
        </div>
        <div class="col-sm-6">
          <div class="text-muted">Delivery Location</div>
          <div class="fw-bold">${S.escapeHtml(order.location)}</div>
        </div>
      </div>
      <h6 class="fw-bold mt-3">Ordered Items</h6>
      <ul class="list-group list-group-flush mb-3">${itemsHtml}</ul>
      <div class="d-flex justify-content-between align-items-center p-3 rounded-3" style="background: var(--bg-warm);">
        <span class="fw-bold">Total Amount (${order.totalPackets} Packets)</span>
        <span class="fs-4 fw-bold text-danger">${S.formatCurrency(order.totalAmount)}</span>
      </div>
    `;

    const copyBtn = document.getElementById("copy-order-summary-btn");
    if (copyBtn) {
      copyBtn.onclick = () => {
        const lines = [
          `Dhayalan Appalam Order (${order.id})`,
          `Name: ${order.name}`,
          `Phone: ${order.phone}`,
          `Email: ${order.email}`,
          `Location: ${order.location}`,
          `Items: ${order.items
            .map((i) => `${i.productName} (${i.weight} x ${i.packets}) - ₹${i.lineTotal}`)
            .join(", ")}`,
          `Total: ₹${order.totalAmount}`
        ].join("\n");
        if (navigator.clipboard) {
          navigator.clipboard.writeText(lines).then(() => {
            UI.showToast("Order summary copied to clipboard!", "success");
          });
        }
      };
    }

    receiptCard.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function renderLocalOrderHistory() {
    const tbody = document.getElementById("local-order-history-body");
    if (!tbody) return;
    const orders = S.getOrders();

    if (orders.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" class="text-center text-muted py-4">
            No orders placed in this browser yet. Place an order above to see it here!
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = orders
      .slice(0, 10)
      .map(
        (order) => `
      <tr>
        <td><code class="small">${S.escapeHtml(order.id)}</code></td>
        <td class="small">${S.escapeHtml(S.formatDate(order.createdAt))}</td>
        <td>
          <div class="fw-semibold">${S.escapeHtml(order.name)}</div>
          <div class="small text-muted">${S.escapeHtml(order.location)}</div>
        </td>
        <td class="small">
          ${order.items
            .map((i) => `${S.escapeHtml(i.productName)} (${S.escapeHtml(i.weight)} × ${i.packets})`)
            .join("<br>")}
        </td>
        <td class="fw-bold text-danger">${S.formatCurrency(order.totalAmount)}</td>
        <td><span class="status-badge status-${S.escapeHtml(order.status)}">${S.escapeHtml(order.status)}</span></td>
      </tr>
    `
      )
      .join("");
  }

  function submitToNetlifyIfHosted(form) {
    if (global.location.protocol !== "http:" && global.location.protocol !== "https:") {
      return Promise.resolve();
    }
    const formData = new FormData(form);
    return fetch("/", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(formData).toString()
    }).catch(() => {});
  }

  document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("order-checkout-form");
    if (!form) return;

    const query = getQueryParams();
    populateSingleSelectors(query);

    const cartHasItems = S.getCart().length > 0;
    if (query.mode === "cart" || (!query.product && cartHasItems)) {
      setOrderMode("cart");
    } else {
      setOrderMode("single");
    }

    const modeCartBtn = document.getElementById("mode-cart-btn");
    const modeSingleBtn = document.getElementById("mode-single-btn");
    if (modeCartBtn) modeCartBtn.addEventListener("click", () => setOrderMode("cart"));
    if (modeSingleBtn) modeSingleBtn.addEventListener("click", () => setOrderMode("single"));

    ["order-product", "order-weight", "order-packets"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("change", renderOrderSummary);
    });

    global.addEventListener("dhayalan:cart-updated", () => {
      if (orderMode === "cart") renderOrderSummary();
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!validateOrderForm()) return;

      const items = getActiveOrderItems();
      const totalPackets = items.reduce((sum, i) => sum + i.packets, 0);
      const totalAmount = items.reduce((sum, i) => sum + i.lineTotal, 0);

      const orderPayload = {
        name: document.getElementById("cust-name").value.trim(),
        email: document.getElementById("cust-email").value.trim(),
        phone: document.getElementById("cust-phone").value.trim(),
        location: document.getElementById("cust-location").value.trim(),
        notes: document.getElementById("cust-notes")?.value.trim() || "",
        items,
        totalPackets,
        totalAmount
      };

      const saved = S.saveOrder(orderPayload);
      S.addEmail(orderPayload.email, "Order Checkout");

      // Submit to Netlify Forms in background when hosted on Netlify
      submitToNetlifyIfHosted(form);

      if (orderMode === "cart") {
        S.clearCart();
      }

      UI.showToast("Order placed and saved to your browser history!", "success");
      showOrderReceipt(saved);
      renderLocalOrderHistory();
      form.reset();
    });

    const newOrderBtn = document.getElementById("place-another-order-btn");
    if (newOrderBtn) {
      newOrderBtn.addEventListener("click", () => {
        document.getElementById("order-receipt-section").classList.add("d-none");
        document.getElementById("order-form-section").classList.remove("d-none");
        setOrderMode("single");
      });
    }

    renderLocalOrderHistory();
  });
})(window);
