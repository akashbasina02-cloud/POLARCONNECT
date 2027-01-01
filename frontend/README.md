# POLARCONNECT frontend — scenario lab

<p align="center"><a href="../README.md"><img src="../readme-overview.svg" width="100%" alt="POLARCONNECT: 02 Station profiles; 18 Automated tests; 30 Max forecast days"/></a></p>

[![Overview: Repository](https://img.shields.io/badge/Overview-Repository-7C3AED?style=for-the-badge)](../README.md) [![Verify: CI passed](https://img.shields.io/badge/Verify-CI%20passed-16A085?style=for-the-badge)](https://github.com/akashbasina02-cloud/POLARCONNECT/actions/runs/53115067512)


Start the backend first, then install and run this Vite app:

```bash
npm ci
npm run dev
```

Open the URL printed by Vite. Local development and `npm run preview` proxy `/api` to `http://localhost:5000`. The scenario lab fetches sample station profiles, validates form values and requests daily scenario forecasts; connection failures are shown in the interface. Run a forecast and pin it as baseline, edit the assumptions without changing the station or horizon, then run a candidate to compare resource balances and risk transitions. Download numeric single-run or aligned comparison CSV output for analysis.

`npm test` checks both CSV formats and the measured-weather parser, quality exclusions, chronological holdout and metric reconciliation. `npm run build` creates the frontend bundle. The API build still needs the running backend. Alternatively, `npm run build:demo` creates a static /POLARCONNECT/ demo using the same deterministic synthetic engine in the browser. Preview with `npm run preview -- --base=/POLARCONNECT/` and open /POLARCONNECT/. For a separately hosted frontend, configure public `VITE_API_BASE_URL` and backend CORS `FRONTEND_ORIGIN`.

Original dashboard/3D screenshots are historical documentation; this runnable starter is not the earlier website implementation. Resource station data and fault assumptions are illustrative. The separate measured-weather panel uses quality-filtered historical NOAA reference observations and displays held-out 2025 hindcasts. See [provenance](../data/weather/README.md).
