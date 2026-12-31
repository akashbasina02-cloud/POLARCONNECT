# POLARCONNECT API — Local synthetic starter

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

## Tests and scope

`npm test` exercises the pure forecast function with Node's built-in runner; no server or external data is needed. This is not a calibrated Antarctic model. No real telemetry, equipment controls, delivery simulation, trained ML, authentication or persistent storage is implemented.
