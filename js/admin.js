/**
 * Separate Admin Panel (/admin / admin.html)
 * Full CRUD on Products + Orders, Customer Emails, Inquiries, and Offer Composer
 * backed by browser localStorage.
 */
(function (global) {
  "use strict";

  const S = global.DhayalanStorage;
  const UI = global.DhayalanUI;

  let productFormModal = null;
  let editOrderModal = null;
  let editEmailModal = null;

  function renderStats() {
    const products = S.getProducts();
    const orders = S.getOrders();
    const emails = S.getEmails();
    const inquiries = S.getInquiries();

    const pending = orders.filter((o) => o.status === "Pending").length;
    const revenue = orders
      .filter((o) => o.status !== "Cancelled")
      .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

    const set = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };

    set("stat-total-products", products.length);
    set("stat-total-orders", orders.length);
    set("stat-pending-orders", pending);
    set("stat-total-revenue", S.formatCurrency(revenue));
    set("stat-total-emails", emails.length);
    set("stat-total-inquiries", inquiries.length);
  }

  // ==========================================================
  // PRODUCTS CRUD
  // ==========================================================
  function renderProductsTable() {
    const tbody = document.getElementById("admin-products-tbody");
    if (!tbody) return;

    const search = (document.getElementById("admin-product-search")?.value || "").trim().toLowerCase();
    const categoryFilter = document.getElementById("admin-product-category-filter")?.value || "all";

    let products = S.getProducts();

    if (categoryFilter !== "all") {
      products = products.filter((p) => p.category === categoryFilter);
    }

    if (search) {
      products = products.filter(
        (p) =>
          p.name.toLowerCase().includes(search) ||
          p.description.toLowerCase().includes(search) ||
          p.categoryLabel.toLowerCase().includes(search)
      );
    }

    if (products.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" class="text-center text-muted py-4">
            No products found. Click <strong>+ Add Product</strong> or <strong>Reset Defaults</strong>.
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = products
      .map(
        (p) => `
      <tr>
        <td>
          <div class="d-flex align-items-center gap-2">
            <img
              src="${S.escapeHtml(p.image)}"
              alt="${S.escapeHtml(p.name)}"
              style="width:48px;height:48px;object-fit:cover;border-radius:10px;"
              onerror="this.onerror=null;this.src='${S.escapeHtml(p.fallbackImage || "images/roll.jpeg")}';"
            >
            <div>
              <div class="fw-bold">${S.escapeHtml(p.name)}</div>
              <code class="text-muted" style="font-size:0.72rem;">${S.escapeHtml(p.id)}</code>
            </div>
          </div>
        </td>
        <td>
          <span class="badge ${p.category === "classic" ? "text-bg-warning" : "text-bg-danger"}">
            ${S.escapeHtml(p.categoryLabel)}
          </span>
        </td>
        <td class="small text-muted" style="max-width:260px;">${S.escapeHtml(p.description)}</td>
        <td class="fw-bold">${S.formatCurrency(p.prices["Half KG"])}</td>
        <td class="fw-bold text-danger">${S.formatCurrency(p.prices["1 KG"])}</td>
        <td>
          <span class="badge ${p.featured ? "text-bg-success" : "text-bg-secondary"}">
            ${p.featured ? "Featured" : "Standard"}
          </span>
        </td>
        <td>
          <div class="d-flex gap-1">
            <button type="button" class="btn btn-sm btn-outline-primary" data-edit-product="${S.escapeHtml(p.id)}" title="Edit product">
              <i class="bi bi-pencil-square"></i>
            </button>
            <button type="button" class="btn btn-sm btn-outline-danger" data-delete-product="${S.escapeHtml(p.id)}" title="Delete product">
              <i class="bi bi-trash3"></i>
            </button>
          </div>
        </td>
      </tr>
    `
      )
      .join("");

    tbody.querySelectorAll("[data-edit-product]").forEach((btn) => {
      btn.addEventListener("click", () => openProductModal(btn.getAttribute("data-edit-product")));
    });

    tbody.querySelectorAll("[data-delete-product]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pid = btn.getAttribute("data-delete-product");
        const prod = S.getProducts().find((p) => p.id === pid);
        const label = prod ? prod.name : pid;
        if (global.confirm(`Delete "${label}" from the product catalog?`)) {
          S.deleteProduct(pid);
          refreshAll();
          UI.showToast(`Deleted "${label}".`, "info");
        }
      });
    });
  }

  function openProductModal(productId) {
    const titleEl = document.getElementById("productFormModalLabel");
    const submitBtn = document.getElementById("prod-form-submit-btn");

    if (productId) {
      const p = S.getProducts().find((item) => item.id === productId);
      if (!p) return;
      titleEl.textContent = `Edit Product: ${p.name}`;
      submitBtn.textContent = "Update Product";
      document.getElementById("prod-form-id").value = p.id;
      document.getElementById("prod-form-name").value = p.name;
      document.getElementById("prod-form-category").value = p.category;
      document.getElementById("prod-form-halfkg").value = p.prices["Half KG"];
      document.getElementById("prod-form-onekg").value = p.prices["1 KG"];
      document.getElementById("prod-form-description").value = p.description;
      document.getElementById("prod-form-image").value = p.image;
      document.getElementById("prod-form-featured").checked = Boolean(p.featured);
    } else {
      titleEl.textContent = "Add New Product";
      submitBtn.textContent = "Create Product";
      document.getElementById("admin-product-form").reset();
      document.getElementById("prod-form-id").value = "";
      document.getElementById("prod-form-image").value = "images/roll.jpeg";
      document.getElementById("prod-form-featured").checked = true;
    }

    if (!productFormModal && global.bootstrap) {
      productFormModal = new global.bootstrap.Modal(document.getElementById("productFormModal"));
    }
    if (productFormModal) productFormModal.show();
  }

  // ==========================================================
  // ORDERS CRUD
  // ==========================================================
  function renderOrdersTable() {
    const tbody = document.getElementById("admin-orders-tbody");
    if (!tbody) return;

    const search = (document.getElementById("admin-order-search")?.value || "").trim().toLowerCase();
    const statusFilter = document.getElementById("admin-order-status-filter")?.value || "all";

    let orders = S.getOrders();

    if (statusFilter !== "all") {
      orders = orders.filter((o) => o.status === statusFilter);
    }

    if (search) {
      orders = orders.filter(
        (o) =>
          o.id.toLowerCase().includes(search) ||
          o.name.toLowerCase().includes(search) ||
          o.phone.toLowerCase().includes(search) ||
          o.location.toLowerCase().includes(search) ||
          o.items.some((i) => i.productName.toLowerCase().includes(search))
      );
    }

    if (orders.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="8" class="text-center text-muted py-4">
            No matching orders stored in this browser. Place an order or click "Load Demo Order" above.
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = orders
      .map(
        (order) => `
      <tr>
        <td>
          <code class="small fw-bold">${S.escapeHtml(order.id)}</code>
          <div class="text-muted" style="font-size:0.75rem;">${S.escapeHtml(S.formatDate(order.createdAt))}</div>
        </td>
        <td>
          <div class="fw-bold">${S.escapeHtml(order.name)}</div>
          <div class="small text-muted">${S.escapeHtml(order.email)}</div>
        </td>
        <td class="small">${S.escapeHtml(order.phone)}</td>
        <td class="small">${S.escapeHtml(order.location)}</td>
        <td class="small">
          ${order.items
            .map(
              (i) =>
                `<div><strong>${S.escapeHtml(i.productName)}</strong> (${S.escapeHtml(i.weight)} × ${i.packets})</div>`
            )
            .join("")}
        </td>
        <td class="fw-bold text-danger">${S.formatCurrency(order.totalAmount)}</td>
        <td><span class="status-badge status-${S.escapeHtml(order.status)}">${S.escapeHtml(order.status)}</span></td>
        <td>
          <div class="d-flex gap-1">
            <button type="button" class="btn btn-sm btn-outline-primary" data-edit-order="${S.escapeHtml(order.id)}" title="Edit order">
              <i class="bi bi-pencil-square"></i>
            </button>
            <button type="button" class="btn btn-sm btn-outline-danger" data-delete-order="${S.escapeHtml(order.id)}" title="Delete order">
              <i class="bi bi-trash3"></i>
            </button>
          </div>
        </td>
      </tr>
    `
      )
      .join("");

    tbody.querySelectorAll("[data-edit-order]").forEach((btn) => {
      btn.addEventListener("click", () => openEditOrderModal(btn.getAttribute("data-edit-order")));
    });

    tbody.querySelectorAll("[data-delete-order]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-delete-order");
        if (global.confirm(`Delete order ${id} from local browser storage?`)) {
          S.deleteOrder(id);
          refreshAll();
          UI.showToast("Order deleted.", "info");
        }
      });
    });
  }

  function openEditOrderModal(orderId) {
    const order = S.getOrders().find((o) => o.id === orderId);
    if (!order) return;

    const products = S.getProducts();
    const firstItem = order.items[0] || {
      productName: products[0]?.name || "Urad Appalam",
      weight: "Half KG",
      packets: 1
    };

    document.getElementById("edit-order-id").value = order.id;
    document.getElementById("edit-order-name").value = order.name;
    document.getElementById("edit-order-email").value = order.email;
    document.getElementById("edit-order-phone").value = order.phone;
    document.getElementById("edit-order-location").value = order.location;
    document.getElementById("edit-order-status").value = order.status;

    const prodSel = document.getElementById("edit-order-product");
    prodSel.innerHTML = products
      .map((p) => `<option value="${S.escapeHtml(p.name)}">${S.escapeHtml(p.name)}</option>`)
      .join("");
    if (!products.some((p) => p.name === firstItem.productName)) {
      const opt = document.createElement("option");
      opt.value = firstItem.productName;
      opt.textContent = firstItem.productName;
      prodSel.appendChild(opt);
    }
    prodSel.value = firstItem.productName;
    document.getElementById("edit-order-weight").value = firstItem.weight;
    document.getElementById("edit-order-packets").value = firstItem.packets;

    if (!editOrderModal && global.bootstrap) {
      editOrderModal = new global.bootstrap.Modal(document.getElementById("editOrderModal"));
    }
    if (editOrderModal) editOrderModal.show();
  }

  // ==========================================================
  // EMAILS & INQUIRIES
  // ==========================================================
  function renderEmailsTable() {
    const tbody = document.getElementById("admin-emails-tbody");
    if (!tbody) return;
    const emails = S.getEmails();

    if (emails.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="4" class="text-center text-muted py-4">
            No customer emails collected in this browser yet.
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = emails
      .map(
        (entry) => `
      <tr>
        <td class="fw-semibold">${S.escapeHtml(entry.email)}</td>
        <td><span class="badge text-bg-light border">${S.escapeHtml(entry.source)}</span></td>
        <td class="small text-muted">${S.escapeHtml(S.formatDate(entry.createdAt))}</td>
        <td>
          <div class="d-flex gap-1">
            <button type="button" class="btn btn-sm btn-outline-primary" data-edit-email="${S.escapeHtml(entry.id)}" title="Edit email">
              <i class="bi bi-pencil-square"></i>
            </button>
            <button type="button" class="btn btn-sm btn-outline-danger" data-delete-email="${S.escapeHtml(entry.id)}" title="Delete email">
              <i class="bi bi-trash3"></i>
            </button>
          </div>
        </td>
      </tr>
    `
      )
      .join("");

    tbody.querySelectorAll("[data-edit-email]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-edit-email");
        const entry = S.getEmails().find((e) => e.id === id);
        if (!entry) return;
        document.getElementById("edit-email-id").value = entry.id;
        document.getElementById("edit-email-value").value = entry.email;
        if (!editEmailModal && global.bootstrap) {
          editEmailModal = new global.bootstrap.Modal(document.getElementById("editEmailModal"));
        }
        if (editEmailModal) editEmailModal.show();
      });
    });

    tbody.querySelectorAll("[data-delete-email]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-delete-email");
        if (global.confirm("Remove this email address from local storage?")) {
          S.deleteEmail(id);
          refreshAll();
          UI.showToast("Email removed.", "info");
        }
      });
    });
  }

  function renderInquiriesTable() {
    const tbody = document.getElementById("admin-inquiries-tbody");
    if (!tbody) return;
    const list = S.getInquiries();

    if (list.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="5" class="text-center text-muted py-4">
            No contact inquiries stored in this browser yet.
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = list
      .map(
        (inq) => `
      <tr>
        <td>
          <div class="fw-bold">${S.escapeHtml(inq.name)}</div>
          <div class="small text-muted">${S.escapeHtml(inq.email)}</div>
        </td>
        <td class="small">${S.escapeHtml(inq.message)}</td>
        <td class="small text-muted">${S.escapeHtml(S.formatDate(inq.createdAt))}</td>
        <td>
          <span class="badge ${inq.status === "Reviewed" ? "text-bg-success" : "text-bg-warning"}">
            ${S.escapeHtml(inq.status)}
          </span>
        </td>
        <td>
          <div class="d-flex gap-1">
            <button type="button" class="btn btn-sm btn-outline-success" data-toggle-inquiry="${S.escapeHtml(inq.id)}" title="Mark Reviewed">
              <i class="bi bi-check2"></i>
            </button>
            <button type="button" class="btn btn-sm btn-outline-danger" data-delete-inquiry="${S.escapeHtml(inq.id)}" title="Delete">
              <i class="bi bi-trash3"></i>
            </button>
          </div>
        </td>
      </tr>
    `
      )
      .join("");

    tbody.querySelectorAll("[data-toggle-inquiry]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-toggle-inquiry");
        const found = S.getInquiries().find((i) => i.id === id);
        if (found) {
          S.updateInquiry(id, { status: found.status === "Reviewed" ? "New" : "Reviewed" });
          refreshAll();
        }
      });
    });

    tbody.querySelectorAll("[data-delete-inquiry]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-delete-inquiry");
        if (global.confirm("Delete this inquiry from local storage?")) {
          S.deleteInquiry(id);
          refreshAll();
          UI.showToast("Inquiry deleted.", "info");
        }
      });
    });
  }

  function downloadCSV(filename, rows) {
    const csv = rows
      .map((row) =>
        row
          .map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function loadDemoRecords() {
    const products = S.getProducts();
    const sampleProd = products[0] || {
      id: "urad-appalam",
      name: "Urad Appalam",
      prices: { "Half KG": 180, "1 KG": 350 }
    };
    const unitPrice = sampleProd.prices["1 KG"] || 350;

    S.saveOrder({
      name: "Sample Customer (Demo)",
      email: "customer.demo@example.com",
      phone: "9876543210",
      location: "Madurai, Tamil Nadu",
      notes: "Demo sample record for preview",
      items: [
        {
          productId: sampleProd.id,
          productName: sampleProd.name,
          weight: "1 KG",
          packets: 2,
          unitPrice,
          lineTotal: unitPrice * 2
        }
      ],
      totalPackets: 2,
      totalAmount: unitPrice * 2,
      status: "Confirmed"
    });
    S.addEmail("customer.demo@example.com", "Demo Preview");
    refreshAll();
    UI.showToast("Demo order added in browser storage!", "success");
  }

  function refreshAll() {
    renderStats();
    renderProductsTable();
    renderOrdersTable();
    renderEmailsTable();
    renderInquiriesTable();
    const offerCountEl = document.getElementById("offer-recipient-count");
    if (offerCountEl) {
      offerCountEl.textContent = S.getEmails().length;
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    if (!document.getElementById("admin-products-tbody")) return;

    refreshAll();

    // Product CRUD events
    document.getElementById("admin-product-search")?.addEventListener("input", renderProductsTable);
    document.getElementById("admin-product-category-filter")?.addEventListener("change", renderProductsTable);
    document.getElementById("open-add-product-btn")?.addEventListener("click", () => openProductModal(null));

    document.querySelectorAll("[data-img-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const input = document.getElementById("prod-form-image");
        if (input) input.value = btn.getAttribute("data-img-preset");
      });
    });

    document.getElementById("admin-product-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const id = document.getElementById("prod-form-id").value.trim();
      const name = document.getElementById("prod-form-name").value.trim();
      const category = document.getElementById("prod-form-category").value;
      const halfKgPrice = parseFloat(document.getElementById("prod-form-halfkg").value);
      const oneKgPrice = parseFloat(document.getElementById("prod-form-onekg").value);
      const description = document.getElementById("prod-form-description").value.trim();
      const image = document.getElementById("prod-form-image").value.trim();
      const featured = document.getElementById("prod-form-featured").checked;

      if (name.length < 2 || description.length < 5 || isNaN(halfKgPrice) || halfKgPrice <= 0 || isNaN(oneKgPrice) || oneKgPrice <= 0) {
        UI.showToast("Please enter a valid name, description, and positive prices.", "error");
        return;
      }

      const payload = {
        name,
        category,
        halfKgPrice,
        oneKgPrice,
        description,
        image,
        featured
      };

      if (id) {
        S.updateProduct(id, payload);
        UI.showToast(`Updated "${name}"!`, "success");
      } else {
        S.addProduct(payload);
        UI.showToast(`Created "${name}"!`, "success");
      }

      if (productFormModal) productFormModal.hide();
      refreshAll();
    });

    document.getElementById("reset-products-btn")?.addEventListener("click", () => {
      if (global.confirm("Restore the default 5 Dhayalan Appalam products? Any custom product edits will be replaced.")) {
        S.resetProducts();
        refreshAll();
        UI.showToast("Default products restored.", "info");
      }
    });

    document.getElementById("export-products-csv-btn")?.addEventListener("click", () => {
      const products = S.getProducts();
      if (products.length === 0) {
        UI.showToast("No products to export.", "error");
        return;
      }
      const rows = [["ID", "Name", "Category", "Half KG (INR)", "1 KG (INR)", "Featured", "Description"]];
      products.forEach((p) => {
        rows.push([
          p.id,
          p.name,
          p.categoryLabel,
          p.prices["Half KG"],
          p.prices["1 KG"],
          p.featured ? "Yes" : "No",
          p.description
        ]);
      });
      downloadCSV("dhayalan-appalam-products.csv", rows);
    });

    // Order CRUD events
    document.getElementById("admin-order-search")?.addEventListener("input", renderOrdersTable);
    document.getElementById("admin-order-status-filter")?.addEventListener("change", renderOrdersTable);
    document.getElementById("load-demo-btn")?.addEventListener("click", loadDemoRecords);

    document.getElementById("export-orders-csv-btn")?.addEventListener("click", () => {
      const orders = S.getOrders();
      if (orders.length === 0) {
        UI.showToast("No orders to export.", "error");
        return;
      }
      const rows = [
        ["Order ID", "Date", "Name", "Email", "Phone", "Location", "Items", "Total INR", "Status"]
      ];
      orders.forEach((o) => {
        rows.push([
          o.id,
          S.formatDate(o.createdAt),
          o.name,
          o.email,
          o.phone,
          o.location,
          o.items.map((i) => `${i.productName} (${i.weight} x ${i.packets})`).join(" | "),
          o.totalAmount,
          o.status
        ]);
      });
      downloadCSV("dhayalan-appalam-orders.csv", rows);
    });

    document.getElementById("export-emails-csv-btn")?.addEventListener("click", () => {
      const emails = S.getEmails();
      if (emails.length === 0) {
        UI.showToast("No emails to export.", "error");
        return;
      }
      const rows = [["Email", "Source", "Collected At"]];
      emails.forEach((e) => rows.push([e.email, e.source, S.formatDate(e.createdAt)]));
      downloadCSV("dhayalan-appalam-emails.csv", rows);
    });

    document.getElementById("edit-order-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const id = document.getElementById("edit-order-id").value;
      const name = document.getElementById("edit-order-name").value.trim();
      const email = document.getElementById("edit-order-email").value.trim();
      const phone = document.getElementById("edit-order-phone").value.trim();
      const location = document.getElementById("edit-order-location").value.trim();
      const status = document.getElementById("edit-order-status").value;
      const productName = document.getElementById("edit-order-product").value;
      const weight = document.getElementById("edit-order-weight").value;
      const packets = Math.max(1, parseInt(document.getElementById("edit-order-packets").value, 10) || 1);

      if (name.length < 2 || !S.isValidEmail(email) || !S.isValidPhone(phone) || location.length < 3) {
        UI.showToast("Please enter valid customer details.", "error");
        return;
      }

      const products = S.getProducts();
      const prod = products.find((p) => p.name === productName) || products[0] || {
        id: "custom",
        name: productName,
        prices: { "Half KG": 180, "1 KG": 350 }
      };
      const unitPrice = prod.prices[weight] || prod.prices["Half KG"] || 180;
      const existing = S.getOrders().find((o) => o.id === id);
      const updatedItems = existing ? existing.items.slice() : [];
      updatedItems[0] = {
        productId: prod.id,
        productName: prod.name,
        weight,
        packets,
        unitPrice,
        lineTotal: unitPrice * packets
      };
      const totalPackets = updatedItems.reduce((s, i) => s + i.packets, 0);
      const totalAmount = updatedItems.reduce((s, i) => s + i.lineTotal, 0);

      S.updateOrder(id, {
        name,
        email,
        phone,
        location,
        status,
        items: updatedItems,
        totalPackets,
        totalAmount
      });

      if (editOrderModal) editOrderModal.hide();
      refreshAll();
      UI.showToast("Order updated successfully!", "success");
    });

    document.getElementById("admin-add-email-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const input = document.getElementById("admin-new-email");
      const res = S.addEmail(input.value, "Admin Added");
      if (res.ok) {
        input.value = "";
        refreshAll();
        UI.showToast("Email added successfully!", "success");
      } else if (res.reason === "duplicate") {
        UI.showToast("That email is already in the list.", "error");
      } else {
        UI.showToast("Please enter a valid email address.", "error");
      }
    });

    document.getElementById("edit-email-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const id = document.getElementById("edit-email-id").value;
      const newVal = document.getElementById("edit-email-value").value;
      const res = S.updateEmail(id, newVal);
      if (res.ok) {
        if (editEmailModal) editEmailModal.hide();
        refreshAll();
        UI.showToast("Email updated!", "success");
      } else {
        UI.showToast(
          res.reason === "duplicate" ? "Email already exists." : "Invalid email address.",
          "error"
        );
      }
    });

    document.getElementById("offer-composer-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const subject = document.getElementById("offer-subject").value.trim();
      const message = document.getElementById("offer-message").value.trim();
      const emails = S.getEmails().map((x) => x.email);

      if (!subject || !message) {
        UI.showToast("Please enter both a subject and an offer message.", "error");
        return;
      }

      if (emails.length === 0) {
        UI.showToast("No subscriber emails collected in this browser yet.", "error");
        return;
      }

      const businessEmail = (global.DHAYALAN_DATA && global.DHAYALAN_DATA.business.email) || "dhayalanappalam@gmail.com";
      const mailtoUrl = `mailto:${encodeURIComponent(businessEmail)}?bcc=${encodeURIComponent(
        emails.join(",")
      )}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
      global.location.href = mailtoUrl;
    });

    document.getElementById("copy-emails-btn")?.addEventListener("click", () => {
      const emails = S.getEmails().map((x) => x.email);
      if (emails.length === 0) {
        UI.showToast("No emails to copy.", "error");
        return;
      }
      if (navigator.clipboard) {
        navigator.clipboard.writeText(emails.join(", ")).then(() => {
          UI.showToast(`Copied ${emails.length} email(s) to clipboard!`, "success");
        });
      }
    });
  });
})(window);
