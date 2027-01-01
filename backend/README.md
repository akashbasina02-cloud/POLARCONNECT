# POLARCONNECT API — Local synthetic starter

<p align="center"><a href="../README.md"><img src="../readme-overview.svg" width="100%" alt="POLARCONNECT: 02 Station profiles; 14 Tests passed; 30 Max forecast days"/></a></p>

[![Overview: Repository](https://img.shields.io/badge/Overview-Repository-7C3AED?style=for-the-badge)](../README.md) [![Verify: CI passed](https://img.shields.io/badge/Verify-CI%20passed-16A085?style=for-the-badge)](https://github.com/akashbasina02-cloud/POLARCONNECT/actions/runs/53115067512)


Requires Node.js 20+.

```bash
npm ci
npm start
npm test
```

Default URL: `http://localhost:5000`. Optional backend `.env`: `PORT=5000` and `FRONTEND_ORIGIN=http://localhost:5173`. No external services or credentials are required.

| Method | Path | Function |
|---|---|---|
| GET | /api/health | Service status |
| GET | /api/stations | List illustrative station profiles |
| GET | /api/stations/:stationId | One profile |
| POST | /api/simulate | Validate and forecast a synthetic scenario |
| POST | /api/simulate/compare | Compare two plans under a shared station and forecast horizon |
| GET / POST | /api/maintenance | Read/add demonstration in-memory entries |

## Simulation request

Optional values default to a synthetic station baseline. The station ID must be maitri or bharati; numeric inputs must be finite JSON numbers rather than numeric strings. All switches are booleans.

| Field | Range |
|---|---|
| population | whole number 1–500 |
| forecastDays | whole number 1–30 |
| outdoorTempC | −90 to 30 |
| waterProductionLitresPerDay | 0–100000 |
| generationCapacityKw | 0–10000 |
| daysUntilResupply | whole number 1–365 |
| wornPipe / poorInsulation / coldStoreFault | true or false |

Example:

```json
{"stationId":"maitri","population":36,"forecastDays":7,"waterProductionLitresPerDay":3000,"wornPipe":true}
```

The response contains validated inputs, thresholds, daily balances including day zero, end-horizon metrics, first crossing day, risk explanations, resource endurance and a simple within-horizon resupply indicator. A negative balance shows modeled unmet demand only. Input errors return HTTP 400.

## Scenario comparison request

Both `baseline` and `candidate` must be JSON objects. Place the station ID and forecast horizon at the top level, not in the nested plans. Other fields use the same validation/defaults as a single scenario.

```json
{"stationId":"maitri","forecastDays":7,"baseline":{},"candidate":{"population":36,"waterProductionLitresPerDay":3000,"wornPipe":true}}
```

Response schema version 1:

- `baseline` and `candidate`: complete single-scenario forecasts with validated assumptions.
- `timelineDeltas`: signed candidate-minus-baseline values for every day including day zero; `endDeltas` is its final row.
- `riskChanges`: one record per resource or power risk with status, baseline/candidate severity and crossing day. A missing crossing is `null`. Crossing-day delta is computed only when both plans cross a threshold.
- `disclaimer`: educational use and interpretation caveat.

The example introduces a modeled water reserve crossing on day 5 and reduces the end-day water balance by 30,380 L. Input errors return HTTP 400. No deliveries or physical intervention are simulated.

## Tests and scope

`npm test` exercises 10 forecast/comparison cases and two HTTP route tests on an ephemeral local port with Node's built-in runner; no manually started server or external data is needed. This is not a calibrated Antarctic model. No real telemetry, equipment controls, delivery simulation, trained ML, authentication or persistent storage is implemented.
