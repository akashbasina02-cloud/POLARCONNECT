import { Router } from 'express'
import { stations } from '../data/stations.js'
import { simulateScenario, compareScenarios, SimulationInputError } from '../services/simulationService.js'

const router = Router()

function forecast(handler) {
  return (req, res) => {
    const body = req.body
    if (!body || Array.isArray(body) || typeof body !== 'object') {
      return res.status(400).json({error: 'Expected a JSON object'})
    }
    const stationId = body.stationId === undefined ? 'maitri' : body.stationId
    if (typeof stationId !== 'string' || !Object.hasOwn(stations, stationId.toLowerCase())) {
      return res.status(400).json({error: 'Unknown stationId', allowed: Object.keys(stations)})
    }
    try {
      res.json(handler(stations[stationId.toLowerCase()], body))
    } catch (error) {
      if (error instanceof SimulationInputError) return res.status(400).json({error: error.message})
      throw error
    }
  }
}

router.post('/', forecast(simulateScenario))
router.post('/compare', forecast(compareScenarios))

export default router
