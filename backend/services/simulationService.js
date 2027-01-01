export class SimulationInputError extends Error {
  constructor(message) {
    super(message)
    this.name = 'SimulationInputError'
  }
}

function numberField(input, name, fallback, min, max, integer = false) {
  const value = input[name] === undefined ? fallback : input[name]
  if (typeof value !== 'number' || !Number.isFinite(value) ||
      value < min || value > max || (integer && !Number.isInteger(value))) {
    throw new SimulationInputError(`${name} must be a ${integer ? 'whole ' : ''}number between ${min} and ${max}`)
  }
  return value
}

function flagField(input, name) {
  const value = input[name] === undefined ? false : input[name]
  if (typeof value !== 'boolean') throw new SimulationInputError(`${name} must be a boolean`)
  return value
}

const round = value => Math.round(value * 10) / 10

// Deliberately illustrative arithmetic, not a calibrated physical model.
// All inputs and baseline values are synthetic; no real equipment is controlled.
export function simulateScenario(station, input = {}) {
  if (!station?.defaults || !input || Array.isArray(input) || typeof input !== 'object') {
    throw new SimulationInputError('A station and JSON object are required')
  }
  const defaults = station.defaults
  const population = numberField(input, 'population', defaults.population, 1, 500, true)
  const forecastDays = numberField(input, 'forecastDays', 7, 1, 30, true)
  const outdoorTempC = numberField(input, 'outdoorTempC', defaults.outdoorTempC, -90, 30)
  const waterProductionLitresPerDay = numberField(input, 'waterProductionLitresPerDay', defaults.waterProductionLitresPerDay, 0, 100000)
  const generationCapacityKw = numberField(input, 'generationCapacityKw', defaults.generationCapacityKw, 0, 10000)
  const daysUntilResupply = numberField(input, 'daysUntilResupply', defaults.daysUntilResupply, 1, 365, true)
  const wornPipe = flagField(input, 'wornPipe')
  const poorInsulation = flagField(input, 'poorInsulation')
  const coldStoreFault = flagField(input, 'coldStoreFault')

  // The original starter's heuristic coefficients are unchanged.
  const tempPenalty = Math.max(0, (-10 - outdoorTempC) * 1.5)
  const populationPowerDelta = Math.max(0, population - defaults.population) * 1.2
  const insulationPenalty = poorInsulation ? 28 : 0
  const projectedPowerDemandKw = defaults.basePowerDemandKw + tempPenalty + populationPowerDelta + insulationPenalty
  const waterDemandPerDay = population * defaults.waterUsePerPersonPerDay
  const waterLeakPerDay = wornPipe ? 900 : 0
  const netWaterPerDay = waterProductionLitresPerDay - waterDemandPerDay - waterLeakPerDay
  const fuelWeatherMultiplier = outdoorTempC < -25 ? 1.25 : outdoorTempC < -15 ? 1.12 : 1
  const projectedFuelUsePerDay = defaults.fuelUseLitresPerDay * fuelWeatherMultiplier * (poorInsulation ? 1.15 : 1)
  const foodUsePerDay = population * defaults.mealsPerPersonPerDay + (coldStoreFault ? 35 : 0)

  const thresholds = {
    water: defaults.waterReserveLitres * .2,
    fuel: defaults.fuelReserveLitres * .2,
    food: defaults.foodMeals * .15,
  }
  // Negative balances represent unmet demand, not physical stock below zero.
  // Daily resolution (day 0 = starting state), no simulated delivery or repair.
  const timeline = Array.from({length: forecastDays + 1}, (_, day) => ({
    day,
    waterLitres: Math.round(defaults.waterReserveLitres + netWaterPerDay * day),
    fuelLitres: Math.round(defaults.fuelReserveLitres - projectedFuelUsePerDay * day),
    foodMeals: Math.round(defaults.foodMeals - foodUsePerDay * day),
    powerDemandKw: round(projectedPowerDemandKw),
    powerMarginKw: round(generationCapacityKw - projectedPowerDemandKw),
  }))
  const end = timeline[timeline.length - 1]
  const firstCrossing = (initial, rate, reserve) => {
    if (initial <= reserve) return 0
    if (rate >= 0) return null
    const crossing = Math.ceil((initial - reserve) / -rate)
    return crossing <= forecastDays ? crossing : null
  }
  const risks = []
  if (projectedPowerDemandKw > generationCapacityKw) {
    risks.push({
      system: 'power', severity: 'critical', firstCrossingDay: 0,
      title: 'Power demand exceeds capacity',
      detail: `${Math.round(projectedPowerDemandKw)} kW required > ${Math.round(generationCapacityKw)} kW available`,
      rootCause: poorInsulation ? 'Higher heating demand combined with the simulated poor-insulation assumption' : 'Electrical demand exceeds configured generation capacity',
      suggestedResponse: 'Compare demand and generation assumptions in the simulation'
    })
  }
  const resourceRisks = [
    {
      system: 'water', initial: defaults.waterReserveLitres, rate: netWaterPerDay,
      balance: end.waterLitres, unit: 'L',
      rootCause: wornPipe ? 'Water demand plus simulated pipe leakage exceeds production' : 'Water demand exceeds assumed production',
      suggestedResponse: 'Compare higher production, lower demand or removing the simulated leak'
    },
    {
      system: 'fuel', initial: defaults.fuelReserveLitres, rate: -projectedFuelUsePerDay,
      balance: end.fuelLitres, unit: 'L',
      rootCause: 'The modeled heating/generation demand consumes fuel',
      suggestedResponse: 'Compare alternative heating and load assumptions'
    },
    {
      system: 'food', initial: defaults.foodMeals, rate: -foodUsePerDay,
      balance: end.foodMeals, unit: 'meals',
      rootCause: coldStoreFault ? 'Consumption plus simulated cold-store losses reduce food endurance' : 'Population demand reduces food stock',
      suggestedResponse: 'Compare alternate consumption and fault assumptions'
    },
  ]
  for (const risk of resourceRisks) {
    const day = firstCrossing(risk.initial, risk.rate, thresholds[risk.system])
    if (day !== null) {
      risks.push({
        system: risk.system,
        severity: risk.initial + risk.rate * forecastDays <= 0 ? 'critical' : 'warning',
        title: `${risk.system[0].toUpperCase() + risk.system.slice(1)} reserve risk`,
        firstCrossingDay: day,
        detail: `${risk.balance} ${risk.unit} projected by day ${forecastDays}`,
        rootCause: risk.rootCause,
        suggestedResponse: risk.suggestedResponse,
      })
    }
  }
  risks.sort((a,b) => a.firstCrossingDay - b.firstCrossingDay)
  return {
    station: {id: station.id, name: station.name},
    input: {population, forecastDays, outdoorTempC, waterProductionLitresPerDay, generationCapacityKw, daysUntilResupply, wornPipe, poorInsulation, coldStoreFault},
    thresholds, timeline,
    forecast: {
      projectedPowerDemandKw: end.powerDemandKw,
      projectedWaterLitres: end.waterLitres,
      projectedFuelLitres: end.fuelLitres,
      projectedFoodMeals: end.foodMeals,
      resourceEnduranceDays: {
        water: netWaterPerDay >= 0 ? 'stable/increasing' : round(defaults.waterReserveLitres / -netWaterPerDay),
        fuel: round(defaults.fuelReserveLitres / projectedFuelUsePerDay),
        food: round(defaults.foodMeals / foodUsePerDay),
      },
      resupplyGapRisk: risks.some(risk => risk.system !== 'power' && risk.firstCrossingDay < daysUntilResupply),
    },
    risks,
    riskCount: risks.length,
    status: risks.length === 0 ? 'healthy' : 'attention_required',
    disclaimer: 'Synthetic prototype simulation only. Daily heuristic estimates are not calibrated engineering forecasts or real operating guidance. The model does not simulate deliveries, storage capacity, or actual controls.'
  }
}

// Same station and daily horizon are required, so every compared row aligns.
// Deltas are signed candidate minus baseline; a missing crossing is null.
export function compareScenarios(station, request) {
  if (!request || Array.isArray(request) || typeof request !== 'object') {
    throw new SimulationInputError('A JSON comparison object is required')
  }
  const forecastDays = numberField(request, 'forecastDays', 7, 1, 30, true)
  for (const key of ['baseline', 'candidate']) {
    const plan = request[key]
    if (!plan || Array.isArray(plan) || typeof plan !== 'object') {
      throw new SimulationInputError(`${key} must be a JSON object`)
    }
    if (Object.hasOwn(plan, 'stationId') || Object.hasOwn(plan, 'forecastDays')) {
      throw new SimulationInputError(`${key} must not specify stationId or forecastDays; use the shared values`)
    }
  }
  const baseline = simulateScenario(station, {...request.baseline, forecastDays})
  const candidate = simulateScenario(station, {...request.candidate, forecastDays})
  const timelineDeltas = candidate.timeline.map((day, i) => ({
    day: day.day,
    waterLitres: day.waterLitres - baseline.timeline[i].waterLitres,
    fuelLitres: day.fuelLitres - baseline.timeline[i].fuelLitres,
    foodMeals: day.foodMeals - baseline.timeline[i].foodMeals,
    powerDemandKw: round(day.powerDemandKw - baseline.timeline[i].powerDemandKw),
    powerMarginKw: round(day.powerMarginKw - baseline.timeline[i].powerMarginKw),
  }))
  const riskChanges = ['power', 'water', 'fuel', 'food'].map(system => {
    const before = baseline.risks.find(r => r.system === system)
    const after = candidate.risks.find(r => r.system === system)
    return {
      system,
      status: before ? (after ? 'persisting' : 'resolved') : (after ? 'introduced' : 'unchanged'),
      baselineSeverity: before?.severity ?? null,
      candidateSeverity: after?.severity ?? null,
      baselineCrossingDay: before?.firstCrossingDay ?? null,
      candidateCrossingDay: after?.firstCrossingDay ?? null,
      crossingDayDelta: before && after ? after.firstCrossingDay - before.firstCrossingDay : null,
    }
  })
  return {
    schemaVersion: 1, station: baseline.station, forecastDays,
    baseline, candidate, timelineDeltas, endDeltas: timelineDeltas.at(-1), riskChanges,
    disclaimer: 'Synthetic scenario comparison only. Deltas are candidate minus baseline; a resolved risk means no crossing within the selected horizon, not a real operational improvement.',
  }
}
