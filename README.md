# AssetIQ — Enterprise IT Asset & Inventory Management

A modern, premium web application for managing IT assets, inventory, device issuance, maintenance, repairs, spare parts, and CCTV — with dashboards, analytics, reports, RBAC, and full audit trails.

Built with a **modern React stack**: Vite + React 18 + TypeScript + Tailwind CSS, with Zustand, React Router, Recharts, Framer Motion, and lucide-react.

## Tech stack

| Concern | Choice |
|---|---|
| Build tool | **Vite 5** |
| UI | **React 18 + TypeScript** |
| Styling | **Tailwind CSS 3** (CSS-variable theme tokens, light/dark) |
| State | **Zustand** (with `localStorage` persistence) |
| Routing | **React Router 6** |
| Charts | **Recharts** |
| Animation | **Framer Motion** |
| Icons | **lucide-react** |

Data is seeded and persisted in the browser (`localStorage`), simulating a REST/database backend.

## Getting started

```bash
npm install
npm run dev      # start dev server → http://localhost:5173
```

Other scripts:

```bash
npm run build    # type-check (tsc --noEmit) + production build to dist/
npm run preview  # preview the production build
npm run lint     # type-check only
```

> Sign in with **any email/password** and pick a role. Use **Settings → Reset Data** to restore the sample dataset.

## Features

**Dashboard** — animated KPIs, acquisition trend, status/category charts, activity feed, and warranty / low-stock / maintenance alerts.

**Modules** — IT Assets (list + detail with QR/barcode label, depreciation, service history), Inventory (stock in/out, valuation, analytics), Suppliers, Device Issues (issue/return + acknowledgement + overdue), Maintenance (+ calendar), Repairs (table + Kanban board, parts-usage stock deduction), Parts, CCTV (NVR management, health gauges, maintenance logging).

**Insights & admin** — 10 report types with PDF + Excel export, activity/audit log, role-based access control (6 roles), notification center, and settings (theme, preferences, data reset).

**UX** — light/dark themes, glassmorphism, responsive collapsible sidebar, page transitions, skeleton loaders, animated counters, global command search, advanced filters, sorting, and pagination.

## Project structure

```
src/
  main.tsx                 App entry
  App.tsx                  Router + auth gate
  index.css                Tailwind + theme tokens (light/dark)
  types.ts                 Shared TypeScript types
  lib/
    seed.ts                Rich seeded sample dataset
    store.ts               Zustand store (persistence, CRUD, activity/audit)
    analytics.ts           Derived stats & distributions
    format.ts              Formatters (money, dates, relative time)
    export.ts              CSV / Excel / PDF export helpers
    nav.ts                 Sidebar navigation config
    utils.ts               cn(), avatars, QR/barcode matrices
  hooks/                   useCountUp, useMediaQuery, useClickOutside
  components/
    ui/                    Button, Card, Badge, Modal, FormModal, Field,
                           DataTable, StatCard, Avatar, Skeleton, Codes,
                           PageHeader, toast, confirm
    charts/Charts.tsx      Recharts wrappers (Area, Bar, Donut, Gauge)
    layout/                Sidebar, Topbar, AppLayout
  pages/                   One file per module (Dashboard, Assets, …)
```

## Notes / limitations

- Authentication is a **client-side demo**; persistence is `localStorage` (no real backend/server).
- Designed for the latest evergreen browsers.
