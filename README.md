# AssetIQ — Enterprise IT Asset & Inventory Management

A modern, premium, **dependency-free** web application for managing IT assets, inventory, device issuance, maintenance, repairs, spare parts, and CCTV — with dashboards, analytics, reports, RBAC, and full audit trails.

Built with **vanilla JavaScript (ES modules), hand-crafted CSS, and SVG charts** — no build step, no `npm install`, no external runtime dependencies. Data is seeded and persisted in the browser via `localStorage`, simulating a REST/database backend.

## Highlights

- **Premium UI/UX** — glassmorphism, gradients, light/dark themes, smooth page transitions and micro-animations, skeleton loaders, animated counters, and interactive hover states.
- **Responsive** — works across desktop, tablet, and mobile with a collapsible sidebar.
- **Animated charts** — area/line, bar, donut, gauge, and sparklines rendered as pure SVG.
- **Global command search** (`/` shortcut), advanced filters, sorting, and pagination throughout.

## Modules

| Area | Features |
|------|----------|
| **Dashboard** | KPIs, acquisition trend, status/category breakdown, activity feed, warranty/low-stock/maintenance alerts |
| **IT Assets** | Register/track assets, categories, serials, warranty, depreciation, QR + barcode labels, asset detail with service history |
| **Inventory** | Stock items, stock in/out transactions, valuation, low-stock alerts, analytics |
| **Suppliers** | Vendor management, ratings, spend, orders |
| **Device Issues** | Issue/return workflow, digital acknowledgement, overdue tracking, current assignments |
| **Maintenance** | Preventive/corrective scheduling, calendar view, technician assignment, costs |
| **Repairs** | Ticket workflow (table + Kanban board), priorities, internal/vendor, parts usage with stock deduction |
| **Parts** | Spare parts inventory, restocking, usage tracking |
| **CCTV** | Camera registry, NVR management, health monitoring, live-feed mockups, maintenance logging |
| **Reports** | 10 report types with **PDF (print)** and **Excel (.xls)** export |
| **History & Audit** | Activity timeline + full audit log |
| **Users & Roles** | Role-based access control (Admin, IT Manager, Technician, Inventory Officer, Department User, Viewer) with permission matrix |
| **Notifications** | Centralized alerts (warranty, low stock, overdue, maintenance) |
| **Settings** | Profile, theme, preferences, reset/clear demo data |

## Running it

This is a static site using ES modules, so it must be served over HTTP (not opened directly from the file system).

```bash
# From the project root:
python3 -m http.server 8080
# then open http://localhost:8080
```

Any static file server works (e.g. `npx serve`, nginx, etc.).

### Sign in

Demo authentication — **any email/password works**. Pick a role on the login screen to explore. Data is stored locally in your browser; use **Settings → Reset Data** to restore the sample dataset.

## Project structure

```
index.html
assets/
  css/styles.css        Design system (theme tokens, components, animations)
  js/
    app.js              Bootstrap + route registration
    router.js           Hash router
    store.js            Data store, persistence, analytics
    seed.js             Rich seeded sample dataset
    layout.js           Sidebar, topbar, search, notifications
    login.js            Auth screen
    icons.js            SVG icon set
    ui.js               DOM helpers, formatters, modals, toasts, QR/barcode
    charts.js           SVG chart renderers
    pages/              One module per page (+ _shared.js CRUD/table helpers)
```
