# Dhayalan Appalam Website

A modern, responsive static website for **Dhayalan Appalam Company** (Madurai, Tamil Nadu — since 2015), built using **HTML5, CSS3, Vanilla JavaScript**, and **Bootstrap 5** for direct deployment on **Netlify** without PHP or MySQL.

---

## 1. Folder Structure

```text
Dhayalan-appalam/
├── index.html          # Main landing page (Home)
├── about.html          # About Us & packaging showcase
├── products.html       # Product catalog with filters, search, pack/packet selection & cart
├── order.html          # Checkout form, order summary, printable receipt & order history
├── contact.html        # Contact details, Netlify-ready contact form & offer email signup
├── admin.html          # Separate Admin Panel (Product CRUD, Orders, Emails, Inquiries, CSV export)
├── admin/
│   └── index.html      # Redirects /admin/ to ../admin.html for local static servers
├── netlify.toml        # Netlify publish config and /admin redirects
├── README.md           # Documentation & run guide
├── css/
│   └── style.css       # Custom theme, responsive styles & print styles
├── images/
│   ├── front.jpeg      # Dhayalan Appalam brand crest
│   ├── full.jpeg       # Packaging & variety overview
│   └── roll.jpeg       # Stacked handmade appalam rolls
└── js/
    ├── data.js         # Authentic product catalog & business details
    ├── storage.js      # Browser localStorage helpers & form validation utilities
    ├── main.js         # Navbar scroll state, shopping basket drawer, newsletter & toasts
    ├── products.js     # Catalog filtering, search, sorting, pack selection & Add to Cart
    ├── order.js        # Checkout validation, order summary, receipt & local order history
    ├── contact.js      # Contact form validation, local inquiry log & Netlify Forms submit
    └── admin.js        # Admin CRUD for products, orders, emails, inquiries & CSV export
```

---

## 2. How to Run Locally

Because this project uses pure static files, you do **not** need XAMPP, WAMP, PHP, or MySQL.

### Option A: Python Local Server (Recommended)

1. Open **VS Code Terminal** or **PowerShell**.
2. Navigate to the project folder and start the server:
   ```powershell
   cd d:\Appalam_site\Dhayalan-appalam

   python -m http.server 8000
   
   ```
3. Open your browser and visit:
   - **Storefront Home:** `http://localhost:8000`
   - **Products Page:** `http://localhost:8000/products.html`
   - **Order Page:** `http://localhost:8000/order.html`
   - **Contact Page:** `http://localhost:8000/contact.html`
   - **Separate Admin Panel:** `http://localhost:8000/admin` (or `http://localhost:8000/admin.html`)
4. To stop the server, press `Ctrl + C` in the terminal.

### Option B: VS Code Live Server Extension

1. Install the **Live Server** extension in VS Code (`Ctrl + Shift + X`).
2. Right-click `index.html` and select **Open with Live Server**.
3. Use `/admin.html` or `/admin` in the browser address bar to open the admin panel.

### Option C: Open Directly in Browser

Double-click `index.html` in File Explorer to preview pages via `file:///...`.  
*(Note: Option A or Option B over `http://localhost` is recommended so `localStorage` data is shared consistently across all pages.)*

---

## 3. Pages & Features

### Public Storefront Pages
- **Home (`index.html`)**: Hero showcase, quality highlights, featured varieties with Quick Add / Order buttons, brand story, and offer email signup.
- **About (`about.html`)**: Company heritage since 2015 in Madurai and authentic packaging gallery.
- **Products (`products.html`)**:
  - Category filters (`All`, `Classic`, `Spiced`), search bar, and price sorting.
  - Weight selector (`Half KG` / `1 KG`) and packet selector (`1`–`4 Packet`) with live price calculation.
  - **Add to Cart** (updates the slide-over basket drawer) and **Buy Now** (pre-fills `order.html`).
- **Order (`order.html`)**:
  - Supports both **From Basket** (multi-item) and **Quick Select** (single-item) orders.
  - Validates customer name, 10–13 digit phone number, email address, and delivery location.
  - Displays a confirmation receipt with Print and Copy Summary buttons, plus recent orders saved in the current browser.
- **Contact (`contact.html`)**: Business contact details (`+91 9876543210`, `dhayalanappalam@gmail.com`, Instagram) and validated contact form.

### Separate Admin Panel (`/admin` or `admin.html`)
*(Not linked in the public customer navbar or footer.)*
- **Products CRUD**: Add new products, edit existing products/prices/descriptions/images, delete products, filter/search, export CSV, or reset to the default 5 varieties.
- **Orders**: Search/filter orders, edit customer details or order status (`Pending`, `Confirmed`, `Delivered`, `Cancelled`), delete orders, load a demo order, and export CSV.
- **Customer Emails**: Add, edit, delete, and export collected email addresses as CSV.
- **Inquiries**: Review contact messages saved in the browser and mark them as `Reviewed` or delete them.
- **Offer Composer**: Draft an offer message and open a BCC email draft in your local mail app (or copy the email list).

---

## 4. Important Static Hosting Notes

- **Browser `localStorage`:** Cart items, placed orders, custom product edits, collected emails, and inquiries are saved **only in the current user's browser `localStorage`**. They are not shared across different devices or visitors.
- **Features requiring a backend or third-party service:**
  - Shared multi-device database and authenticated admin login (e.g., Supabase, Firebase, or Netlify Functions + database).
  - Automated customer confirmation emails and bulk promotional email sending (e.g., Resend, Brevo, or Mailchimp).
- **Netlify Forms:** `order.html` and `contact.html` include `data-netlify="true"`, which automatically collects submissions in your Netlify dashboard once deployed over HTTPS.

---

## 5. How to Deploy Live on Netlify

### Method 1: Drag & Drop (Fastest)
1. Sign in at `https://app.netlify.com/`.
2. Click **Add new site** → **Deploy manually**.
3. Drag and drop the `Dhayalan-appalam` folder (`d:\Appalam_site\Dhayalan-appalam`) into the upload box.
4. Once live, open **Site configuration → Site details → Change site name** if you want a custom `*.netlify.app` subdomain.

### Method 2: GitHub Deployment (Auto-updates on push)
1. Push this project folder to a GitHub repository.
2. In Netlify, click **Add new site** → **Import an existing project** → choose **GitHub**.
3. Leave **Build command** blank and set **Publish directory** to `.` (configured in `netlify.toml`).
4. Click **Deploy site**.

### Enable Email Alerts for Orders & Contact Forms
1. After deploying, submit one test order on `/order.html` and one test message on `/contact.html`.
2. In your Netlify dashboard, open **Site configuration → Notifications → Form submission notifications**.
3. Add an **Email notification** for the `order` and `contact` forms pointing to `dhayalanappalam@gmail.com`.
