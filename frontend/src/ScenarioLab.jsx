import { useEffect, useState } from 'react'
import {stations as localStations} from '../../backend/data/stations.js'
import {simulateScenario,compareScenarios} from '../../backend/services/simulationService.js'
import { downloadScenarioCSV } from './scenarioExport.js'

const offline = import.meta.env.VITE_STATIC_DEMO === '1'
const api = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')
const fieldSpecs = [
  ['population','Population',1,500,1],
  ['forecastDays','Forecast days',1,30,1],
  ['outdoorTempC','Outdoor temperature (°C)',-90,30,.1],
  ['waterProductionLitresPerDay','Water output (L/day)',0,100000,1],
  ['generationCapacityKw','Generation capacity (kW)',0,10000,.1],
  ['daysUntilResupply','Days until assumed resupply',1,365,1],
]
const flags = [['wornPipe','Simulated worn pipe'], ['poorInsulation','Simulated poor insulation'], ['coldStoreFault','Simulated cold-store fault']]
const fmt = value => typeof value === 'number' ? value.toLocaleString() : value
const signed = value => value > 0 ? '+' + fmt(value) : fmt(value)
const planOnly = ({stationId, forecastDays, ...plan}) => plan
const comparisonMetrics = [
  ['waterLitres','Water (L)'], ['fuelLitres','Fuel (L)'], ['foodMeals','Food (meals)'],
  ['powerDemandKw','Power demand (kW)'], ['powerMarginKw','Power margin (kW)'],
]
const initial = station => ({
  stationId: station.id, population: station.defaults.population, forecastDays: 7,
  outdoorTempC: station.defaults.outdoorTempC,
  waterProductionLitresPerDay: station.defaults.waterProductionLitresPerDay,
  generationCapacityKw: station.defaults.generationCapacityKw,
  daysUntilResupply: station.defaults.daysUntilResupply,
  wornPipe: false, poorInsulation: false, coldStoreFault: false,
})

async function getJSON(path, options) {
  if (offline) {
    if(path==='/api/stations') return Object.values(localStations)
    const body=JSON.parse(options.body)
    const station=localStations[body.stationId]
    if(!station) throw Error('Unknown synthetic station')
    return path==='/api/simulate/compare' ? compareScenarios(station,body) : simulateScenario(station,body)
  }
  const response = await fetch(api + path, options)
  if (!response.ok) {
    let message = `API returned ${response.status}`
    try { message = (await response.json()).error || message } catch { /* non-JSON response */ }
    throw new Error(message)
  }
  return response.json()
}

export default function ScenarioLab({weatherPreset}) {
  const [stations, setStations] = useState([])
  const [inputs, setInputs] = useState(null)
  const [result, setResult] = useState(null)
  const [baseline, setBaseline] = useState(null)
  const [comparison, setComparison] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [weatherNote, setWeatherNote] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    setError('')
    getJSON('/api/stations', {signal: controller.signal})
      .then(items => {
        if (!Array.isArray(items) || !items.length) throw new Error('No station profiles returned')
        setStations(items)
        setInputs(initial(items[0]))
      })
      .catch(err => {
        if (err.name !== 'AbortError') setError(`Cannot load synthetic station profiles. Start the backend and retry. (${err.message})`)
      })
    return () => controller.abort()
  }, [attempt])

  useEffect(()=>{
    if(!weatherPreset||!stations.length) return
    const station=stations.find(s=>s.id===weatherPreset.stationId)
    if(!station) return
    setInputs(old=>({...((old?.stationId===station.id)?old:initial(station)),outdoorTempC:weatherPreset.tempC}))
    setBaseline(old=>old?.station.id===station.id?old:null)
    setResult(null);setComparison(null);setError('')
    setWeatherNote(`Historical reference: ${weatherPreset.site}, ${weatherPreset.date}, ${weatherPreset.tempC} °C. Assumed constant in the fictional station forecast.`)
  },[weatherPreset,stations])
  function update(key, value) {
    if(key==='outdoorTempC')setWeatherNote('')
    setResult(null)
    setComparison(null)
    if (key === 'forecastDays' && Number(value) !== baseline?.input.forecastDays) setBaseline(null)
    setInputs(old => ({...old, [key]: value}))
  }

  async function run(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    setResult(null)
    setComparison(null)
    try {
      const candidate = Object.fromEntries(Object.entries(inputs).map(([k,v]) =>
        [k, fieldSpecs.some(([key]) => key === k) ? Number(v) : v]))
      const body = baseline ? {
        stationId: candidate.stationId, forecastDays: candidate.forecastDays,
        baseline: planOnly(baseline.input), candidate: planOnly(candidate)
      } : candidate
      const response = await getJSON(baseline ? '/api/simulate/compare' : '/api/simulate', {
        method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(body)
      })
      if (baseline) {
        setComparison(response)
        setResult(response.candidate)
      } else setResult(response)
    } catch (err) { setError(`Simulation could not run: ${err.message}`) }
    finally { setBusy(false) }
  }

  return <section className="section lab" id="scenario-lab">
    <div className="lab-heading">
      <div><p className="eyebrow">{offline ? "LOCAL BROWSER ENGINE · SYNTHETIC DATA" : "LIVE LOCAL API · SYNTHETIC DATA"}</p><h2>Scenario lab</h2></div>
      <span className="lab-pill">{inputs ? (offline?'Offline demo ready':'API connected') : 'API connection required'}</span>
    </div>
    <p className="lead">Choose a station, change illustrative assumptions and inspect the daily resource forecast and threshold crossings. No connection to actual research stations.</p>
    {error && <p role="alert" className="lab-error">{error}</p>}
    {!inputs ? <div className="panel"><p>Start the Express backend on port 5000, then load the demo station profiles.</p><button type="button" onClick={() => setAttempt(n => n + 1)}>Retry connection</button></div> :
      <form className="panel lab-form" onSubmit={run}>
        <fieldset disabled={busy}>
          <legend>Scenario inputs</legend>
          <label>Station
            <select value={inputs.stationId} onChange={e => {
              setWeatherNote('');setInputs(initial(stations.find(s => s.id === e.target.value))); setResult(null); setBaseline(null); setComparison(null); setError('')
            }}>
              {stations.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
          <div className="lab-fields">{fieldSpecs.map(([key,label,min,max,step]) =>
            <label key={key}>{label}<input required type="number" min={min} max={max} step={step} value={inputs[key]} onChange={e => update(key,e.target.value)} /></label>
          )}</div>
          {weatherNote && <p role="status" className="lab-baseline">{weatherNote}</p>}
          <div className="lab-flags">{flags.map(([key,label]) =>
            <label key={key}><input type="checkbox" checked={inputs[key]} onChange={e => update(key,e.target.checked)} />{label}</label>
          )}</div>
          {baseline && <div className="lab-baseline" role="status">
            <strong>Baseline pinned</strong> · {baseline.station.name}, {baseline.input.forecastDays} days.
            Change the assumptions and run again to compare. Changing the station or horizon clears the baseline.
          </div>}
          <div className="lab-actions">
            <button type="submit">{busy ? 'Running…' : baseline ? 'Compare with baseline' : 'Run scenario'}</button>
            <button type="button" className="lab-secondary" onClick={() => {
              setWeatherNote('');setInputs(initial(stations.find(s => s.id === inputs.stationId))); setResult(null); setBaseline(null); setComparison(null)
            }}>Reset assumptions</button>
            {baseline && <button type="button" className="lab-secondary" onClick={() => {
              setBaseline(null); setComparison(null)
            }}>Clear baseline</button>}
          </div>
        </fieldset>
      </form>
    }
    {result && <div className="panel lab-result" aria-live="polite">
      <div className="lab-heading"><h3>{result.station.name} · Day {result.input.forecastDays}</h3><span className={result.risks.length ? 'lab-risk-pill' : 'lab-pill'}>{result.riskCount} risk(s)</span></div>
      <div className="lab-actions">
        <button type="button" className="lab-secondary" onClick={() => {setBaseline(result); setComparison(null)}}>
          {baseline ? 'Replace pinned baseline' : 'Pin as baseline'}
        </button>
        <button type="button" className="lab-secondary" onClick={() => downloadScenarioCSV(result, comparison)}>
          Download {comparison ? 'comparison' : 'scenario'} CSV
        </button>
      </div>
      {comparison && <section className="lab-comparison" aria-label="Scenario comparison">
        <h4>Baseline versus candidate · end of day {comparison.forecastDays}</h4>
        <p>Signed deltas are candidate minus baseline; positive is not always better.</p>
        <div className="lab-table" tabIndex="0"><table>
          <thead><tr>{['Metric','Baseline','Candidate','Δ'].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
          <tbody>{comparisonMetrics.map(([key,label]) => {
            const before = comparison.baseline.timeline.at(-1)[key]
            const after = comparison.candidate.timeline.at(-1)[key]
            return <tr key={key}><th scope="row">{label}</th><td>{fmt(before)}</td><td>{fmt(after)}</td><td>{signed(comparison.endDeltas[key])}</td></tr>
          })}</tbody>
        </table></div>
        <h4>Risk transitions</h4>
        <div className="lab-table" tabIndex="0"><table>
          <thead><tr>{['System','Transition','Baseline crossing','Candidate crossing'].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
          <tbody>{comparison.riskChanges.map(change => <tr key={change.system}>
            <th scope="row">{change.system}</th><td className={`risk-${change.status}`}>{change.status}</td>
            <td>{change.baselineCrossingDay === null ? 'None' : `Day ${change.baselineCrossingDay} (${change.baselineSeverity})`}</td>
            <td>{change.candidateCrossingDay === null ? 'None' : `Day ${change.candidateCrossingDay} (${change.candidateSeverity})`}</td>
          </tr>)}</tbody>
        </table></div>
        <p className="lab-disclaimer">{comparison.disclaimer}</p>
      </section>}
      <div className="lab-metrics">
        {[['Power demand (kW)',result.forecast.projectedPowerDemandKw],['Water balance (L)',result.forecast.projectedWaterLitres],['Fuel balance (L)',result.forecast.projectedFuelLitres],['Food balance (meals)',result.forecast.projectedFoodMeals]].map(([label,value]) =>
          <div className="card" key={label}><small>{label}</small><strong>{fmt(value)}</strong></div>
        )}
      </div>
      <p>Resource reserve crossing before assumed resupply (within modeled horizon): <strong>{result.forecast.resupplyGapRisk ? 'Yes' : 'Not detected'}</strong>. Deliveries are not modeled. Negative balances indicate modeled shortage.</p>
      <h4>Threshold crossings</h4>
      {result.risks.length ? <ul className="lab-risks">{result.risks.map(risk =>
        <li key={risk.system} className={risk.severity === 'critical' ? 'lab-critical' : 'lab-warning'}>
          <strong>{risk.title} · Day {risk.firstCrossingDay}</strong> <small>({risk.severity})</small>
          <p>{risk.detail}. {risk.rootCause}. {risk.suggestedResponse}.</p>
        </li>
      )}</ul> : <p>No modeled thresholds crossed in the selected forecast horizon.</p>}
      <h4>Daily resource balances</h4>
      <div className="lab-table" tabIndex="0"><table><thead><tr>{['Day','Water (L)','Fuel (L)','Food (meals)','Power margin (kW)'].map(x => <th key={x} scope="col">{x}</th>)}</tr></thead>
      <tbody>{result.timeline.map(day => <tr key={day.day}>{[day.day,day.waterLitres,day.fuelLitres,day.foodMeals,day.powerMarginKw].map((x,i) => <td key={i}>{fmt(x)}</td>)}</tr>)}</tbody></table></div>
      <p className="lab-disclaimer">{result.disclaimer}</p>
    </div>}
  </section>
}
