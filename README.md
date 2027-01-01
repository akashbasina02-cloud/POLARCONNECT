# POLARCONNECT | Antarctic Station Decision-Support Prototype

<p align="center"><a href="#run-the-local-starter"><img src="readme-overview.svg" width="100%" alt="POLARCONNECT: 02 Station profiles; 14 Tests passed; 30 Max forecast days"/></a></p>

[![Try: Quick start](https://img.shields.io/badge/Try-Quick%20start-16A085?style=for-the-badge)](#run-the-local-starter) [![Inspect: Forecast API](https://img.shields.io/badge/Inspect-Forecast%20API-7C3AED?style=for-the-badge)](backend/README.md) [![CI: Verified run](https://img.shields.io/badge/CI-Verified%20run-DB2777?style=for-the-badge)](https://github.com/akashbasina02-cloud/POLARCONNECT/actions/runs/53115067512)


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
| Scenario comparison | Pin a baseline, rerun a candidate for the same station/horizon, review signed resource deltas and risk transitions |
| CSV export | Download daily output for one run or aligned baseline/candidate/delta rows for comparison |
| Maintenance endpoint | In-memory demo log; separate API, not connected to real maintenance |
| Tests | Node unit, HTTP route and CSV tests; frontend production build |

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

### Compare two scenarios

1. Select Maitri and run the default seven-day scenario. Click **Pin as baseline**.
2. Keep the station and forecast horizon unchanged; set population to 36, water output to 3,000 L/day, and enable the worn-pipe fault.
3. Click **Compare with baseline**. The comparison shows end-day balances, signed candidate-minus-baseline deltas, and risk transitions with both crossing days. In this synthetic example, the water threshold crossing is introduced at day 5 and the end-day water balance falls by 30,380 L relative to the baseline.
4. Use **Download comparison CSV** to inspect the aligned daily rows in a spreadsheet. Change the station/horizon or clear the baseline to start a new comparison.

A resolved risk means it is not detected inside the selected modeled horizon; it is not proof of actual safety or prevention.

The dev server and preview use a local proxy. A separately deployed frontend needs a running API, a public `VITE_API_BASE_URL`, and matching backend CORS configuration (`FRONTEND_ORIGIN`). A static GitHub Pages deployment alone does not provide the Express API. No external API credentials are needed for this demo.

### Verification

Local execution on Node 24: 10 pure forecast/comparison tests, two HTTP route tests and two CSV export tests passed; the Vite production build succeeded (31 modules). An independent smoke check through the actual Express entrypoint passed for health, station listing, the single and comparison routes, and six malformed comparison requests. The current starter is tested as a local API and build; complete interactive browser testing and the historic 3D website were not verified. The local frontend build check used a source checkout excluding archived image assets.

The [verification workflow](.github/workflows/verify.yml) runs clean dependency installs, backend tests, CSV tests and the frontend production build on GitHub Actions. A passing CI badge should only be considered evidence once an actual workflow run succeeds.

```bash
cd backend
npm ci
npm test
cd ../frontend
npm ci
npm test
npm run build
```

### Example API request

```bash
curl -X POST http://localhost:5000/api/simulate \
  -H "Content-Type: application/json" \
  -d '{"stationId":"maitri","population":36,"forecastDays":7,"waterProductionLitresPerDay":3000,"wornPipe":true}'
```

This synthetic case projects the first water reserve crossing on **day 5** (daily resolution). The response includes the selected station, validated assumptions, resource thresholds, daily timeline, endpoint forecast and risks. Negative balances represent modeled shortfall, not physical negative storage.

To compare independently through the API:

```bash
curl -X POST http://localhost:5000/api/simulate/compare \
  -H "Content-Type: application/json" \
  -d '{"stationId":"maitri","forecastDays":7,"baseline":{},"candidate":{"population":36,"waterProductionLitresPerDay":3000,"wornPipe":true}}'
```

The shared station and horizon align daily rows. The API returns both complete forecasts, daily and end-day deltas, and risk transitions (`introduced`, `resolved`, `persisting`, or `unchanged`). A missing crossing is JSON `null`; no day shift is invented when one plan has no crossing.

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
      React scenario lab: metrics + risk + timeline + comparison/CSV
```

The starter compares two explicitly configured heuristic plans; the wider research concept includes live sensors, continuous forecasting, spatial risk highlighting and richer operational plan/research-capacity analyses. Those broader features are documented in [technical design](docs/HOW_POLARCONNECT_WORKS.md) and are **not implemented in the local starter**.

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
- The original 3D visualization, cutaways, research-capacity plan views, learned anomaly models and edge-based integration are design goals/evidence from the earlier prototype, not part of this starter. The current A/B comparison is limited to the same-station heuristic resource model.
- Maintenance data is an unauthenticated, in-memory demonstration and is lost when the backend restarts.
- This educational prototype must not be used for actual station operations, emergency decisions, or infrastructure control.
