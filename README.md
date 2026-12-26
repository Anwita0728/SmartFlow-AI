# SmartFlow AI

SmartFlow AI is a Vite and React command-center frontend for simulated urban traffic operations in Indian cities. It includes a connected Lucknow road network, synchronized intersection control, route planning, emergency priority, citizen reporting, gamification and bilingual voice assistance.

All traffic, weather, incident and vehicle-detection content is clearly labelled as simulated or demonstration data unless a teammate enables a live backend.

## Requirements

- Node.js 20 or newer
- npm 10 or newer
- A modern browser with speech support for voice features

## Installation

```bash
npm install
npm run dev
```

The default development address is `http://127.0.0.1:5173`.

Production build:

```bash
npm run lint
npm run build
npm run preview
```

## Frontend configuration

Copy the example environment file:

```bash
cp .env.example .env
```

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Environment variables:

```env
VITE_API_BASE_URL=http://localhost:8000
VITE_USE_MOCK_DATA=true
```

- `VITE_USE_MOCK_DATA=true` keeps the app fully functional without a backend.
- `VITE_USE_MOCK_DATA=false` switches data services to REST API calls.
- `VITE_API_BASE_URL` is the backend origin.

No component needs to change when switching modes. Service selection is centralized in `src/services/apiConfig.js`.

## Project structure

```text
src/
  components/       Shared UI, voice assistant, map and navigation
  contexts/         City provider and application contexts
  data/             Existing simulation structures and city configuration
  mocks/            Centralized mock and demonstration datasets
  pages/            Dashboard and route-level React views
  services/         Central API client and domain service modules
public/             Static assets
API_DOCUMENTATION.md
.env.example
```

## Implemented features

- Lucknow default city with Delhi, Mumbai, Bengaluru and Hyderabad selectors
- Six-node schematic Lucknow road network
- Dynamic road density, incidents, closures and diversions
- Closure-aware route planning
- Synchronized four-direction traffic signal simulation
- Ambulance priority and proximity alerts
- Citizen reports, verification indicators and XP/leaderboard UI
- English and Hindi voice assistant interactions
- Indian date, time, distance, speed and temperature formatting
- Centralized API-ready service modules
- Mock-only operation with no backend dependency

## Backend integration tasks

- Replace mock implementations in `src/services/` with verified backend contracts.
- Implement the endpoints listed in `API_DOCUMENTATION.md`.
- Add authentication and authorization when the backend is deployed.
- Add real Indian traffic and weather providers.
- Connect YOLOv8n vehicle detections to `vehicleDetectionService`.
- Persist citizen reports, XP, badges and leaderboard state.
- Validate and normalize backend city objects against the existing UI shape.
- Add production loading, error, retry and cancellation handling.
- Add integration tests and end-to-end API contract tests.
