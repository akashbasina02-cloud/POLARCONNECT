# Archived Antarctic weather observations

Source: NOAA National Centers for Environmental Information, Global Historical Climatology Network Daily (GHCN-Daily), v3. [Dataset landing page and documentation](https://www.ncei.noaa.gov/products/land-based-station/global-historical-climatology-network-daily) · [Fixed width README](https://www.ncei.noaa.gov/pub/data/ghcn/daily/readme.txt) · [Station metadata](https://www.ncei.noaa.gov/pub/data/ghcn/daily/ghcnd-stations.txt).

Retrieved 2027-01-01 UTC, as a fixed snapshot of monthly records between January 2022 and December 2025 for element **TAVG** (daily average temperature in tenths of a degree Celsius); each file is a line-for-line subset of its upstream station file, retaining original missing codes, flags and all day fields. The upstream files can change; use the included snapshots for reproducible metrics.

| Reference station | Upstream data file | Lat/lon | Extract SHA-256 |
|---|---|---|---|
| Novolazarevskaya | [AYM00089512](https://www.ncei.noaa.gov/pub/data/ghcn/daily/all/AYM00089512.dly) | −70.767°, 11.833° | `2fc8f0a879a46b81614b6eedb0ffa07a00a18bb207e10567334a31f7383532ee` |
| Progress | [AYM00089574](https://www.ncei.noaa.gov/pub/data/ghcn/daily/all/AYM00089574.dly) | −69.383°, 76.383° | `2770675ec9947a873796031c04060b2a2ccd8ea2c8687f7a19da99ed7c8a5531` |

Reproduce the extract by selecting records with year (characters 12–15) between 2022 and 2025 and element (characters 18–21) TAVG. The JS parser reads each 8-character day block, rejects invalid calendar positions, ignores value -9999 and nonblank quality flags, and divides valid temperature values by 10. There are 1,366 valid observations at Novolazarevskaya and 1,318 at Progress. These are real independent weather reference sites, not official telemetry from Maitri or Bharati. No real resource data is included.

For hindcasting, monthly means use 2022–23 only. Five candidate methods are compared using 2024 next-day MAE over contiguous valid observation pairs. The validation winner is frozen before inspecting 2025. The selected method at both sites is 75% persistence (previous day) / 25% seasonal monthly mean. 2025 scores are computed on 332 and 311 pairs, with MAE 1.86°C and 2.31°C respectively. The daily forecast is a simple historical baseline demonstration, not a live meteorological or physical station forecast.

Citation: Menne, M.J. et al. (2012). Global Historical Climatology Network - Daily (GHCN-Daily), Version 3. NOAA National Climatic Data Center. [doi:10.7289/V5D21VHZ](https://doi.org/10.7289/V5D21VHZ).
