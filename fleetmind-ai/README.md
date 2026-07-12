# FleetMind AI — Fleet Manager Dashboard

A premium, dark-glassmorphism enterprise dashboard for EV fleet managers, built as a
full‑stack reference app: a **React (Vite) frontend** and a **Node/Express backend**
serving realistic mock fleet, battery, charging and AI-copilot data.

Covers all 8 required screens: Dashboard, Fleet, Batteries, Charging, AI Copilot,
Operational Decision Simulator, Reports (real downloadable PDFs), and Settings.

## Project structure

```
fleetmind-ai/
├── backend/          Express API (port 4000)
│   ├── data/mockData.js   Realistic in-memory fleet dataset
│   └── server.js          REST endpoints + PDF report generation
└── frontend/         React + Vite SPA (port 5173)
    └── src/
        ├── api.js              Backend API client
        ├── App.jsx             Routes & layout shell
        ├── components/         Sidebar, Header, drawers, shared UI
        └── pages/               Dashboard, Fleet, Batteries, Charging,
                                  Copilot, Simulator, Reports, Settings
```

## Running locally

### 1. Backend

```bash
cd backend
npm install
npm start
```
Starts the API at `http://localhost:4000`. Health check: `GET /api/health`.

### 2. Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```
Opens the dashboard at `http://localhost:5173`. Vite proxies all `/api/*`
requests to the backend automatically (see `vite.config.js`), so no CORS
configuration is needed in development.

## What's implemented

- **Dashboard** — 6 live KPI cards, 30‑day fleet health trend chart, animated
  live fleet map, AI insights, alerts (critical/warning/info) and AI recommendations.
- **Fleet** — searchable/filterable vehicle table (18 sample vehicles) with a
  slide-in detail drawer (battery diagnostics, maintenance history, AI analysis).
- **Batteries** — searchable/filterable battery grid (14 sample batteries) with a
  full Battery Passport drawer including a 14‑day temperature trend chart,
  charging history and inspection reports.
- **Charging** — 4 charging station cards with live sessions, occupancy,
  efficiency, cost and AI recommendations.
- **AI Copilot** — chat interface that answers the exact question set from the
  spec (maintenance due, low battery health, overloaded chargers, critical
  alerts, "why is EVxxx high risk", fleet summary, replacement candidates)
  with explanations, bullet lists and inline charts.
- **Operational Decision Simulator** — 6 scenarios (Normal Day, Heat Wave,
  Heavy Traffic, Peak Delivery Hours, Charger Failure, Battery Aging) with
  before/after comparisons, AI analysis and recommendations.
- **Reports** — 6 report types that generate and download **real PDF files**
  (via `pdfkit` on the backend) with fleet summary, AI summary and recommendations.
- **Settings** — profile, theme/language/units preferences, notification
  toggles, system status, logout.

## Notes

- All data is realistic mock data generated deterministically in
  `backend/data/mockData.js` — no external services required.
- The AI Copilot and Simulator are rule-based mock "AI" responses designed to
  demonstrate the intended UX; swap `answerCopilot()` in `server.js` for a real
  LLM call to make it fully dynamic.
- Design system (colors, glassmorphism, typography, animations) lives entirely
  in `frontend/src/index.css` as CSS custom properties — easy to re-theme.
