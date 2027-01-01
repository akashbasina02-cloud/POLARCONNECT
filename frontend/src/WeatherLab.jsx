import {useMemo,useState} from 'react'
import nov from '../../data/weather/AYM00089512.dly?raw'
import progress from '../../data/weather/AYM00089574.dly?raw'
import {parseGHCND,climateModel,stationRefs} from './weatherAnalysis.js'

const sources=[nov,progress]
const datasets=stationRefs.map((ref,i)=>{
  const rows=parseGHCND(sources[i],ref.id)
  return {ref,rows,model:climateModel(rows)}
})
const signed=x=>Number(x).toFixed(1)
function mapPosition(ref){
  const angle=ref.longitude*Math.PI/180, radius=(90+ref.latitude)*3.5
  return [110+radius*Math.sin(angle),110-radius*Math.cos(angle)]
}
export default function WeatherLab({onApply}){
  const [index,setIndex]=useState(0)
  const [month,setMonth]=useState('07')
  const {ref,rows,model}=datasets[index]
  const monthly=useMemo(()=> model.test.predictions.filter(row=>row.date.slice(5,7)===month),[model,month])
  const [selectedDate,setSelectedDate]=useState('')
  const selected=monthly.find(x=>x.date===selectedDate)||monthly[0]
  const yDomain=monthly.flatMap(x=>[x.tempC,x.predictedC])
  const lo=Math.floor(Math.min(...yDomain)/5)*5-5, hi=Math.ceil(Math.max(...yDomain)/5)*5+5
  const xPos=x=>45+(Number(x.date.slice(8,10))-1)/30*570, yPos=temp=>177-(temp-lo)/(hi-lo)*145
  const segments=key=>monthly.slice(1).filter((x,i)=>Number(x.date.slice(8,10))-Number(monthly[i].date.slice(8,10))===1).map(x=>{
    const i=monthly.indexOf(x),previous=monthly[i-1]
    return <line key={x.date+key} x1={xPos(previous)} y1={yPos(previous[key])} x2={xPos(x)} y2={yPos(x[key])} stroke={key==='tempC'?'#67d5ed':'#c5a3ff'} strokeWidth="2"/>
  })
  return <section className="section lab weather-lab" id="weather-lab">
    <div className="lab-heading"><div><p className="eyebrow">MEASURED WEATHER · NOAA GHCN-DAILY</p><h2>Antarctic climate evidence lab</h2></div><span className="lab-pill">Archived 2022–2025</span></div>
    <p className="lead">Study real archived daily mean air temperatures at independent Antarctic observation sites. Evaluate one-day temperature hindcasts, then explicitly pass a historical observation to the fictional station fuel, water and heat scenario.</p>
    <div className="weather-layout">
      <div className="panel weather-map">
        <h3>Weather reference sites</h3>
        <svg viewBox="0 0 220 220" role="img" aria-label="Schematic south-polar projection of two reference weather sites, not a geographical map">
          {[35,70,105].map(r=><circle key={r} cx="110" cy="110" r={r} fill="none" stroke="#31526b" strokeDasharray="3 3"/>)}
          <line x1="110" y1="5" x2="110" y2="215" stroke="#31526b"/><line x1="5" y1="110" x2="215" y2="110" stroke="#31526b"/>
          <text x="110" y="106" textAnchor="middle" fill="#9cb9ce" fontSize="9">SOUTH POLE</text>
          {datasets.map(({ref:r},i)=>{const [x,y]=mapPosition(r); return <g key={r.id}>
            <circle cx={x} cy={y} r={i===index?9:5} fill={i===index?'#67d5ed':'#9f85f8'} stroke="#dae8ff"/>
            <text x={x} y={y-14} textAnchor="middle" fontSize="10" fill="#eafbff">{i===0?'NOVO':'PROGRESS'}</text>
          </g>})}
        </svg>
        <p>Radial schematic only; no coastline or terrain geometry. Coordinates from NOAA station metadata.</p>
        {datasets.map(({ref:r},i)=><button type="button" key={r.id} className={index===i?'':'lab-secondary'} onClick={()=>{setIndex(i);setSelectedDate('')}} aria-pressed={index===i}>{r.name}</button>)}
      </div>
      <div className="panel weather-evidence">
        <h3>{ref.name} · {ref.id}</h3>
        <p>{ref.note} {Math.abs(ref.latitude)}° S · {ref.longitude}° E.</p>
        <div className="lab-metrics weather-metrics">
          <div className="card"><small>Valid observations</small><strong>{rows.length}</strong></div>
          <div className="card"><small>2025 test pairs</small><strong>{model.test.n}</strong></div>
          <div className="card"><small>Test MAE</small><strong>{model.test.mae} °C</strong></div>
        </div>
        <p>Selected on 2024 validation only: <strong>{model.name}</strong>. The training monthly means use 2022–2023.</p>
        <div className="lab-table" tabIndex="0"><table><thead><tr><th scope="col">One-day method</th><th scope="col">2024 MAE</th><th scope="col">2025 MAE</th></tr></thead><tbody>{model.comparison.map(x=><tr key={x.name}><th scope="row">{x.name}{x.name===model.name?' ★':''}</th><td>{x.validationMAE} °C</td><td>{x.testMAE} °C</td></tr>)}</tbody></table></div>
      </div>
    </div>
    <div className="panel weather-trace">
      <div className="lab-heading"><h3>2025 held-out historical replay</h3><label>Month <select value={month} onChange={e=>{setMonth(e.target.value);setSelectedDate('')}}>{Array.from({length:12},(_,i)=>String(i+1).padStart(2,'0')).map(m=><option key={m} value={m}>{m}</option>)}</select></label></div>
      <p className="weather-legend"><span>● Observed daily mean</span><span>● Prior-day hindcast</span></p>
      {monthly.length>0?<><svg viewBox="0 0 650 205" role="img" aria-label="Held-out historical measured and forecast daily mean temperatures in Celsius">
        {Array.from({length:5},(_,i)=>lo+(hi-lo)*i/4).map(v=><g key={v}><line x1="45" y1={yPos(v)} x2="615" y2={yPos(v)} stroke="#31526b"/><text x="39" y={yPos(v)+4} textAnchor="end" fill="#adc5d6" fontSize="11">{v.toFixed(0)}°</text></g>)}
        {segments('tempC')}{segments('predictedC')}
        {monthly.map(x=><g key={x.date}><circle cx={xPos(x)} cy={yPos(x.tempC)} r={x===selected?5:2} fill="#67d5ed"/><circle cx={xPos(x)} cy={yPos(x.predictedC)} r="2" fill="#c5a3ff"/></g>)}
        {[1,8,15,22,31].map(day=><text key={day} x={45+(day-1)/30*570} y="195" textAnchor="middle" fill="#adc5d6" fontSize="12">{day}</text>)}
      </svg>
      <div className="lab-actions"><label>Replay date <select value={selected.date} onChange={e=>setSelectedDate(e.target.value)}>{monthly.map(x=><option key={x.date} value={x.date}>{x.date}</option>)}</select></label><strong>Observed {signed(selected.tempC)} °C · hindcast {signed(selected.predictedC)} °C</strong>
        <button type="button" onClick={()=>onApply({stationId:ref.scenario,tempC:selected.tempC,date:selected.date,site:ref.name})}>Use observed temperature in scenario ↓</button></div></>:<p>No paired observations in this month.</p>}
      <p className="lab-disclaimer">Historical replay, not a live weather forecast. Missing or quality-flagged values are excluded; gaps are not interpolated. Each hindcast uses the previous measured day known at the time and the training-month mean. The synthetic station assumes that selected reference temperature is constant for its modeled horizon. It is not calibrated to either weather site or research station.</p>
      <p className="lab-disclaimer">NOAA NCEI · <a href="https://www.ncei.noaa.gov/products/land-based-station/global-historical-climatology-network-daily">GHCN-Daily data documentation</a> · Archived fixed-width TAVG extracts are bundled with the repository.</p>
    </div>
  </section>
}
