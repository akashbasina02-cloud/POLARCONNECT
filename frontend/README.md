# POLARCONNECT frontend — scenario lab

Start the backend first, then install and run this Vite app:

```bash
npm ci
npm run dev
```

Open the URL printed by Vite. Local development and `npm run preview` proxy `/api` to `http://localhost:5000`. The scenario lab fetches sample station profiles, validates form values and requests daily scenario forecasts; connection failures are shown in the interface.

`npm run build` creates the frontend bundle. It still needs the running API. For a separately hosted frontend, configure public `VITE_API_BASE_URL` and backend CORS `FRONTEND_ORIGIN`.

Original dashboard/3D screenshots are historical documentation; this runnable starter is not the earlier website implementation. All station data and fault assumptions are illustrative.
