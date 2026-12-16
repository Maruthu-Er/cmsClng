# Kloudspot Crowd Management System (CMS)

Real-time crowd analytics and visitor entry/exit monitoring dashboard built for multi-site operations.

## Tech Stack

- **Frontend:** React 18, Vite 6, React Router v6
- **Data Visualization & Icons:** Recharts, Lucide React
- **Real-Time Transport:** Socket.IO Client (`socket.io-client`)
- **Styling:** Custom CSS design tokens (`src/styles/tokens.css`, `src/styles/global.css`) with light/dark theme support and Bento-grid layout
- **Testing:** Vitest, React Testing Library, `@testing-library/jest-dom`, jsdom

## Architecture

```text
src/
├── api/            # HTTP client (Bearer JWT + 401 handler), auth, sites, analytics, Socket.IO factory
├── context/        # AuthContext, SiteContext, SocketContext, ThemeContext
├── hooks/          # Custom hooks (e.g., useCountUp)
├── components/     # AppShell, BentoCard, KpiCard, Charts, CapacityBar, AlertDrawer, Skeleton
├── pages/          # Route views (Overview, CrowdEntries, Login)
└── styles/         # Design tokens, animations, and global styles
```

- **API Layer (`src/api/client.js`):** Attaches the JWT stored in `sessionStorage` to every request and clears auth state automatically on `401 Unauthorized` responses.
- **Analytics (`src/api/analytics.js`):** Queries `/api/analytics/footfall`, `/api/analytics/dwell`, `/api/analytics/occupancy`, `/api/analytics/demographics`, and `/api/analytics/entry-exit`.
- **Crowd Entries (`src/pages/CrowdEntries.jsx`):** Server-side paginated visitor entry/exit table (`10`/`20`/`50` rows per page) with site indicator, search by visitor or zone, gender filter pills, `Today` / `Last 7 Days` range selector, pulsing `"Still Inside"` status pills, dwell formatting, skeleton loading, and responsive `< 768px` mobile cards.

## Socket.IO Real-Time Flow

1. When authenticated, `SocketContext` (`src/context/SocketContext.jsx`) initializes `createSocket(token)` from `src/api/socket.js` using WebSocket transport and JWT `auth: { token }`.
2. Incoming `live_occupancy` events update site-level occupancy, per-zone occupancy, and male/female counts keyed by `siteId`.
3. Incoming `alert` and `sim:event` events are deduplicated by `eventId`, capped at 50 recent alerts per site, and surfaced via `AlertDrawer` and `AlertToast` with unread badge tracking.

## Local Setup

```bash
npm install
npm run dev
```

Other available scripts:

```bash
npm run build     # Production build to dist/
npm run preview   # Preview production build locally
```

## Testing

Run the full Vitest suite:

```bash
npm test
```

Run tests in watch mode:

```bash
npm run test:watch
```

## Deployment (Vercel / Netlify)

This is a single-page application (SPA) built with Vite:

1. **Build command:** `npm run build`
2. **Output directory:** `dist`
3. **SPA Routing Fallback:** Configure rewrites so all routes fall back to `/index.html`:
   - **Vercel (`vercel.json`):** rewrite `/(.*)` to `/index.html`
   - **Netlify (`_redirects`):** `/* /index.html 200`
