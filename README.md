# POLARCONNECT | Antarctic Station Decision-Support Prototype

[![React](https://img.shields.io/badge/Frontend-React-61DAFB?style=for-the-badge&logo=react&logoColor=152839)](frontend/)
[![Node.js](https://img.shields.io/badge/Backend-Node.js-539E43?style=for-the-badge&logo=node.js&logoColor=white)](backend/)
[![Scenario Lab](https://img.shields.io/badge/Demo-Scenario_Lab-1594BD?style=for-the-badge)](#run-the-local-starter)
[![Tests](https://img.shields.io/badge/Verification-Node_Test_Runner-7C3AED?style=for-the-badge)](backend/test/simulation.test.js)

> Research-station monitoring, resource forecasting and decision support for an Antarctic setting.

![Original POLARCONNECT concept presentation visual](assets/images/00-polarconnect-presentation-visual.png)

The project originated as a digital-twin concept for Maitri and Bharati: severe weather, limited resupply, and interconnected station systems motivate a unified operator-assistance interface. The goal is to make developing resource risks more understandable and reduce avoidable monitoring effort.

**What is in this repository?** A runnable *starter edition* with a React/Vite scenario lab connected to a Node.js/Express forecasting API, synthetic inputs, and unit tests; plus screenshots and design documentation from the earlier, richer prototype. The original website source was not included. This starter is a separate implementation, not a reproduction of the original 3D dashboard.

## What works in the local starter

| Layer | Implemented functionality |
|---|---|
| Station profiles | Maitri and Bharati **illustrative** baseline assumptions |
| Scenario lab | Select a station, modify population, forecast duration, temperature, water output, generation and resupply assumptions |
| Fault variables | Toggle simulated pipe leakage, poor insulation and cold-store loss |
| Forecast API | Daily water, fuel, food and power balances, first modeled threshold-crossing day and risk explanations |
| Validation | Reject invalid numeric ranges, nonfinite values, non-boolean fault flags and unknown stations |
| Review | Final metrics, resource risk list, daily forecast table, API connection/error state |
| Maintenance endpoint | In-memory demo log; separate API, not connected to real maintenance |
| Tests | Node's built-in test runner covers both stations, threshold crossings, food loss, shortfalls, and validation |

The model is a deterministic, transparent heuristic. **It is not a trained AI model, calibrated scientific forecast, or safety system.** All values are synthetic and not official station data.

## Run the local starter

Requires Node.js 20+ and npm. Start the API and frontend in separate terminals.

**Terminal 1 — Express**

```bash
cd backend
npm ci
npm start
```

**Terminal 2 — React/Vite**

```bash
cd frontend
npm ci
npm run dev
```

Open the URL shown by Vite (normally `http://localhost:5173`). The local frontend proxies `/api` to `http://localhost:5000`. Choose a station, change a scenario and click **Run scenario**. The backend must be running; connection issues are reported instead of showing fabricated predictions.

The dev server and preview use a local proxy. A separately deployed frontend needs a running API, a public `VITE_API_BASE_URL`, and matching backend CORS configuration (`FRONTEND_ORIGIN`). A static GitHub Pages deployment alone does not provide the Express API. No external API credentials are needed for this demo.

### Verification

Local execution on Node 24: the Vite production build succeeded, all six Node unit tests passed, and HTTP smoke tests passed for health, station listing, valid forecast, four invalid payloads, and invalid station lookup. The original 3D website was not rebuilt or verified. The frontend build check used a temporary source checkout excluding historical image assets.

### Run the simulation unit tests

```bash
cd backend
npm test
```

### Example API request

```bash
curl -X POST http://localhost:5000/api/simulate \
  -H "Content-Type: application/json" \
  -d '{"stationId":"maitri","population":36,"forecastDays":7,"waterProductionLitresPerDay":3000,"wornPipe":true}'
```

This synthetic case projects the first water reserve crossing on **day 5** (daily resolution). The response includes the selected station, validated assumptions, resource thresholds, daily timeline, endpoint forecast and risks. Negative balances represent modeled shortfall, not physical negative storage.

See [API documentation](backend/README.md) for routes and limits. Use [demo data](data/README.md) and [the source model](backend/services/simulationService.js) for calculation assumptions.

## Architecture

```
Synthetic station profile + validated user inputs
                     |
                     v
             Express scenario API
                     |
                     v
        Deterministic daily forecast model
                     |
                     +----> first threshold crossings
                     |
                     v
      React scenario lab: metrics + risk + timeline
```

The wider research concept also includes live sensors, continuous forecasting, spatial risk highlighting and response comparison. These features are described in [technical design](docs/HOW_POLARCONNECT_WORKS.md) and illustrated in the original screenshots, **not implemented in the local starter**.

## Original prototype gallery

| Forecast and resource outlook | Spatial risk visualization |
|---|---|
| ![Original water forecast screenshot](assets/images/01-water-resource-forecast.png) | ![Original future-risk 3D view](assets/images/04-future-risk-3d-view.png) |
| Water resource forecast | Earlier prototype 3D visualization |
| ![Original plan comparison](assets/images/09-plan-comparison-and-research-capacity.png) | ![Original Maitri simulation lab](assets/images/11-maitri-overview-simulation-lab.png) |
| Plan comparison and research capacity | Maitri simulation lab |

The 00 cover visual is a generated presentation concept; the numbered images document the earlier prototype. See all [15 original prototype images](assets/images/), [image descriptions](docs/IMAGE_DETAILS.md), [original demo script](docs/DEMO_SCRIPT.md), and [project manifest](PROJECT_MANIFEST.json).

## Source and resources

- [Frontend](frontend/) — Vite / React interface, including [ScenarioLab](frontend/src/ScenarioLab.jsx)
- [Backend](backend/) — Express routes and transparent forecast model
- [Scenario tests](backend/test/simulation.test.js) — unit tests for deterministic forecasting
- [Synthetic data](data/) — station profiles, sample readings, weather, thresholds and scenarios
- [Technical documentation](docs/) — original concept and visual walkthroughs
- [Development screenshots](Screenshots/) — preserved historical project evidence

## Limitations and responsible use

- The simulation uses fictional baseline quantities and simple arithmetic; no official station telemetry, hardware, live weather, validated prediction, or real controls.
- Daily forecast does not account for actual deliveries, storage capacity, uncertainty, physical interactions, or station operating procedures. Resupply indicator is a simple comparison within the modeled horizon.
- The original 3D visualization, cutaways, interactive plan comparison, learned anomaly models and edge-based integration are design goals/evidence from the earlier prototype, not part of this starter.
- Maintenance data is an unauthenticated, in-memory demonstration and is lost when the backend restarts.
- This educational prototype must not be used for actual station operations, emergency decisions, or infrastructure control.
