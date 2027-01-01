import {useState} from 'react'
import WeatherLab from './WeatherLab.jsx'
import SystemCard from './components/SystemCard.jsx'
import Workflow from './components/Workflow.jsx'
import ScenarioLab from './ScenarioLab.jsx'

const systems = [
  ['Power', 'Electrical demand, generation and equipment capacity'],
  ['Heating', 'Indoor temperature and heating demand'],
  ['Ventilation', 'Airflow and ventilation equipment status'],
  ['Fuel', 'Fuel reserve and consumption forecast'],
  ['Water', 'Storage, production, consumption and leakage'],
  ['Air Quality', 'Indoor environmental monitoring'],
  ['Fire Safety', 'Alarm and fire-system status'],
  ['Weather', 'Outdoor temperature and station conditions'],
  ['Equipment Health', 'Faults and predictive maintenance indicators'],
  ['Food Storage', 'Food reserve and cold-store temperature'],
]

export default function App() {
  const [weatherPreset,setWeatherPreset]=useState(null)
  return (
    <>
      <header>
        <div>
          <strong>POLARCONNECT</strong>
          <span>PS-60</span>
        </div>
        <p>Antarctic Research Station Remote Management</p>
      </header>

      <main>
        <section className="hero">
          <div>
            <p className="eyebrow">OBSERVE · FORECAST · DECIDE</p>
            <h1>POLARCONNECT</h1>
            <h2>More research time through smarter station operations.</h2>
            <p>
              A research-station digital-twin concept, documented with original prototype screenshots. This edition combines archived measured Antarctic weather with a clearly separate synthetic station scenario lab for exploring resource balances and threshold risks.
            </p>
          </div>
          <img src={`${import.meta.env.BASE_URL}images/polarconnect-cover.png`} alt="POLARCONNECT project visual" />
        </section>

        <WeatherLab onApply={preset=>{setWeatherPreset(preset);document.getElementById("scenario-lab")?.scrollIntoView({behavior:"smooth"})}} />
        <ScenarioLab weatherPreset={weatherPreset} />

        <section className="section">
          <h2>Main Objective</h2>
          <p className="lead">
            Reduce avoidable monitoring and maintenance workload so scientists
            can spend more time on research while operators receive earlier,
            clearer information about developing system problems.
          </p>
        </section>

        <section className="section">
          <h2>Systems in the wider concept</h2>
          <div className="cards">
            {systems.map(([title, text]) => (
              <SystemCard key={title} title={title} text={text} />
            ))}
          </div>
        </section>

        <Workflow />

        <section className="section panel">
          <h2>Prediction Flow</h2>
          <p className="flow">
            Proposed full system: Sensors & Weather → Station Model → Future Simulation →
            Threshold Crossing → Root Cause → 3D Red Zone →
            Plan Comparison → Human Decision
          </p>
          <p>
            In a real deployment the forecast should update continuously from
            changing sensor and weather inputs and display confidence/ranges
            instead of presenting one fixed future as certain.
          </p>
        </section>

        <section className="section panel">
          <h2>Prototype Screenshots</h2>
          <p>
            Original prototype screens are preserved in the repository's assets/images/ and Screenshots/ folders. The current scenario lab is a distinct runnable starter, not a recreation of the original 3D interface.
          </p>
        </section>
      </main>

      <footer>
        POLARCONNECT — PS-60 · Antarctic Station Monitoring & Predictive Decision Support
      </footer>
    </>
  )
}
