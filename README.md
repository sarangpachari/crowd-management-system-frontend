# Kloudspot Crowd Management System

A responsive single-page dashboard for the Kloudspot Crowd Management System technical assessment, built with React, Vite, Recharts, and Socket.IO.

## Features

- **Authentication**: Dedicated login screen (`POST /api/auth/login`) with password visibility toggle, inline validation/error messages, and JWT session protection (`ProtectedRoute`).
- **Overview Dashboard**:
  - **Summary KPIs**: Live Occupancy (real-time via Socket.IO), Today's Footfall, and Average Dwell Time (`08min 30sec`) with day-over-day comparison indicators.
  - **Overall Occupancy**: Interactive time-series area chart with a live indicator marker (`POST /api/analytics/occupancy`).
  - **Demographics**: Total crowd gender breakdown donut chart and Male vs. Female hourly trend chart (`POST /api/analytics/demographics`).
- **Crowd Entries**: Server-paginated visitor entry/exit table (`POST /api/analytics/entry-exit`) displaying visitor name, sex, entry time, exit time, and dwell duration.
- **Real-Time Socket.IO & Alerts**: Subscribes to `live_occupancy` and `alert` events on `VITE_SOCKET_URL` with an interactive slide-over **Alerts** drawer and severity badges (`High`, `Medium`, `Low`).

## Run Locally

```bash
npm install
cp .env.example .env
npm run dev
```

Open the local URL printed by Vite and sign in with the staging credentials. Credentials and tokens are never stored in source control; the JWT is held only in `sessionStorage` for the active browser session.

## Available Scripts

```bash
npm run dev      # Start Vite development server
npm run build    # Create production build in dist/
npm run lint     # Run oxlint static checks
npm run preview  # Serve the production build locally
```

## Project Structure

```text
src/
  api/          HTTP client, endpoints, and error mapping
  auth/         JWT session provider and route guard
  components/   AppShell (sidebar, topbar, site picker, Alerts drawer) and UI states
  context/      WorkspaceContext (shared site selection & Socket.IO real-time stream)
  pages/        LoginPage, OverviewPage, EntriesPage
  utils/        Date range, dwell/time formatting, and chart data adapters
```

## Deployment

Includes `vercel.json` and `public/_redirects` for SPA routing. Build with `npm run build` and deploy `dist/` to Vercel, Netlify, Render, or any static host.
