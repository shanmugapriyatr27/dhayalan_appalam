/**
 * Client-side persistence (localStorage) and validation utilities.
 * Note: localStorage persists data only in the current user's browser and
 * does not act as a shared multi-device database.
 */
(function (global) {
  "use strict";

  const KEYS = {
    CART: "dhayalan_cart_v1",
    ORDERS: "dhayalan_orders_v1",
    EMAILS: "dhayalan_emails_v1",
    INQUIRIES: "dhayalan_inquiries_v1",
    PRODUCTS: "dhayalan_products_v1"
  };

  const memoryFallback = {};

  function readJSON(key, defaultValue) {
    try {
      const raw = global.localStorage.getItem(key);
      if (!raw) return defaultValue;
      const parsed = JSON.parse(raw);
      return Array.isArray(defaultValue) && !Array.isArray(parsed) ? defaultValue : parsed;
    } catch (err) {
      return key in memoryFallback ? memoryFallback[key] : defaultValue;
    }
  }

  function writeJSON(key, value) {
    memoryFallback[key] = value;
    try {
      global.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      return false;
    }
  }

  function generateId(prefix) {
    const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `${prefix}-${Date.now().toString().slice(-6)}-${rand}`;
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || "").trim());
  }

  function isValidPhone(phone) {
    const digits = String(phone || "").replace(/\D/g, "");
    return digits.length >= 10 && digits.length <= 13;
  }

  function formatCurrency(amount) {
    return "₹" + Number(amount || 0).toLocaleString("en-IN");
  }

  function formatDate(isoStr) {
    if (!isoStr) return "—";
    try {
      const d = new Date(isoStr);
      return d.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch {
      return isoStr;
    }
  }

  // ---- Cart Operations ----
  function getCart() {
    return readJSON(KEYS.CART, []);
  }

  function saveCart(cart) {
    writeJSON(KEYS.CART, cart);
    global.dispatchEvent(new CustomEvent("dhayalan:cart-updated", { detail: { cart } }));
  }

  function addToCart(product, weight, packets) {
    const qty = Math.max(1, parseInt(packets, 10) || 1);
    const unitPrice = product.prices[weight] || product.prices["Half KG"];
    const cart = getCart();
    const existing = cart.find(
      (item) => item.productId === product.id && item.weight === weight
    );
    if (existing) {
      existing.packets += qty;
      existing.lineTotal = existing.packets * existing.unitPrice;
    } else {
      cart.push({
        id: generateId("CART"),
        productId: product.id,
        productName: product.name,
        weight,
        packets: qty,
        unitPrice,
        lineTotal: qty * unitPrice,
        image: product.image,
        fallbackImage: product.fallbackImage
      });
    }
    saveCart(cart);
    return cart;
  }

  function updateCartItemPackets(itemId, newPackets) {
    let cart = getCart();
    const qty = parseInt(newPackets, 10);
    if (isNaN(qty) || qty <= 0) {
      cart = cart.filter((item) => item.id !== itemId);
    } else {
      cart = cart.map((item) =>
        item.id === itemId
          ? { ...item, packets: qty, lineTotal: qty * item.unitPrice }
          : item
      );
    }
    saveCart(cart);
    return cart;
  }

  function removeFromCart(itemId) {
    const cart = getCart().filter((item) => item.id !== itemId);
    saveCart(cart);
    return cart;
  }

  function clearCart() {
    saveCart([]);
  }

  function getCartSummary() {
    const cart = getCart();
    return {
      items: cart,
      totalPackets: cart.reduce((sum, item) => sum + item.packets, 0),
      totalAmount: cart.reduce((sum, item) => sum + item.lineTotal, 0)
    };
  }

  // ---- Orders Operations ----
  function getOrders() {
    return readJSON(KEYS.ORDERS, []);
  }

  function saveOrder(orderPayload) {
    const orders = getOrders();
    const record = {
      id: generateId("DA"),
      createdAt: new Date().toISOString(),
      status: "Pending",
      ...orderPayload
    };
    orders.unshift(record);
    writeJSON(KEYS.ORDERS, orders);
    return record;
  }

  function updateOrder(orderId, updates) {
    const orders = getOrders().map((o) =>
      o.id === orderId ? { ...o, ...updates, updatedAt: new Date().toISOString() } : o
    );
    writeJSON(KEYS.ORDERS, orders);
    return orders;
  }

  function deleteOrder(orderId) {
    const orders = getOrders().filter((o) => o.id !== orderId);
    writeJSON(KEYS.ORDERS, orders);
    return orders;
  }

  // ---- Customer Email Collection ----
  function getEmails() {
    return readJSON(KEYS.EMAILS, []);
  }

  function addEmail(email, source) {
    const normalized = String(email || "").trim().toLowerCase();
    if (!isValidEmail(normalized)) {
      return { ok: false, reason: "invalid" };
    }
    const list = getEmails();
    if (list.some((entry) => entry.email.toLowerCase() === normalized)) {
      return { ok: false, reason: "duplicate" };
    }
    const record = {
      id: generateId("EM"),
      email: normalized,
      source: source || "Website",
      createdAt: new Date().toISOString()
    };
    list.unshift(record);
    writeJSON(KEYS.EMAILS, list);
    return { ok: true, record };
  }

  function updateEmail(id, newEmail) {
    const normalized = String(newEmail || "").trim().toLowerCase();
    if (!isValidEmail(normalized)) return { ok: false, reason: "invalid" };
    const list = getEmails();
    if (list.some((e) => e.id !== id && e.email.toLowerCase() === normalized)) {
      return { ok: false, reason: "duplicate" };
    }
    const updated = list.map((e) => (e.id === id ? { ...e, email: normalized } : e));
    writeJSON(KEYS.EMAILS, updated);
    return { ok: true };
  }

  function deleteEmail(id) {
    const list = getEmails().filter((e) => e.id !== id);
    writeJSON(KEYS.EMAILS, list);
    return list;
  }

  // ---- Inquiries Operations ----
  function getInquiries() {
    return readJSON(KEYS.INQUIRIES, []);
  }

  function addInquiry(payload) {
    const list = getInquiries();
    const record = {
      id: generateId("INQ"),
      createdAt: new Date().toISOString(),
      status: "New",
      ...payload
    };
    list.unshift(record);
    writeJSON(KEYS.INQUIRIES, list);
    return record;
  }

  function updateInquiry(id, updates) {
    const list = getInquiries().map((item) =>
      item.id === id ? { ...item, ...updates } : item
    );
    writeJSON(KEYS.INQUIRIES, list);
    return list;
  }

  function deleteInquiry(id) {
    const list = getInquiries().filter((item) => item.id !== id);
    writeJSON(KEYS.INQUIRIES, list);
    return list;
  }

  // ---- Products CRUD Operations ----
  function cloneDefaultProducts() {
    const defaults = (global.DHAYALAN_DATA && global.DHAYALAN_DATA.products) || [];
    return defaults.map((p) => ({
      ...p,
      prices: { ...p.prices },
      packetOptions: Array.isArray(p.packetOptions) ? p.packetOptions.slice() : [1, 2, 3, 4]
    }));
  }

  function getProducts() {
    try {
      const raw = global.localStorage.getItem(KEYS.PRODUCTS);
      if (raw === null) {
        const seeded = cloneDefaultProducts();
        writeJSON(KEYS.PRODUCTS, seeded);
        return seeded;
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : cloneDefaultProducts();
    } catch (err) {
      return KEYS.PRODUCTS in memoryFallback ? memoryFallback[KEYS.PRODUCTS] : cloneDefaultProducts();
    }
  }

  function slugify(name) {
    return String(name || "product")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "product";
  }

  function addProduct(payload) {
    const list = getProducts();
    const baseSlug = slugify(payload.name);
    const id = list.some((p) => p.id === baseSlug)
      ? `${baseSlug}-${Date.now().toString().slice(-4)}`
      : baseSlug;
    const category = payload.category === "classic" ? "classic" : "spiced";
    const record = {
      id,
      name: String(payload.name || "").trim(),
      category,
      categoryLabel: category === "classic" ? "Classic" : "Spiced",
      description: String(payload.description || "").trim(),
      image: String(payload.image || "").trim() || "images/roll.jpeg",
      fallbackImage: "images/roll.jpeg",
      prices: {
        "Half KG": Math.max(1, Number(payload.halfKgPrice) || 0),
        "1 KG": Math.max(1, Number(payload.oneKgPrice) || 0)
      },
      packetOptions: [1, 2, 3, 4],
      featured: Boolean(payload.featured)
    };
    list.push(record);
    writeJSON(KEYS.PRODUCTS, list);
    return record;
  }

  function updateProduct(productId, payload) {
    const category = payload.category === "classic" ? "classic" : "spiced";
    const list = getProducts().map((p) => {
      if (p.id !== productId) return p;
      return {
        ...p,
        name: String(payload.name || p.name).trim(),
        category,
        categoryLabel: category === "classic" ? "Classic" : "Spiced",
        description: String(payload.description || p.description).trim(),
        image: String(payload.image || "").trim() || p.fallbackImage || "images/roll.jpeg",
        prices: {
          "Half KG": Math.max(1, Number(payload.halfKgPrice) || p.prices["Half KG"]),
          "1 KG": Math.max(1, Number(payload.oneKgPrice) || p.prices["1 KG"])
        },
        featured: Boolean(payload.featured)
      };
    });
    writeJSON(KEYS.PRODUCTS, list);
    return list;
  }

  function deleteProduct(productId) {
    const list = getProducts().filter((p) => p.id !== productId);
    writeJSON(KEYS.PRODUCTS, list);
    return list;
  }

  function resetProducts() {
    const seeded = cloneDefaultProducts();
    writeJSON(KEYS.PRODUCTS, seeded);
    return seeded;
  }

  global.DhayalanStorage = {
    escapeHtml,
    isValidEmail,
    isValidPhone,
    formatCurrency,
    formatDate,
    getCart,
    addToCart,
    updateCartItemPackets,
    removeFromCart,
    clearCart,
    getCartSummary,
    getOrders,
    saveOrder,
    updateOrder,
    deleteOrder,
    getEmails,
    addEmail,
    updateEmail,
    deleteEmail,
    getInquiries,
    addInquiry,
    updateInquiry,
    deleteInquiry,
    getProducts,
    addProduct,
    updateProduct,
    deleteProduct,
    resetProducts
  };
})(window);
