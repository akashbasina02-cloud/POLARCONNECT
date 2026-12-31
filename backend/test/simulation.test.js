import test from 'node:test'
import assert from 'node:assert/strict'
import {stations} from '../data/stations.js'
import {simulateScenario, SimulationInputError} from '../services/simulationService.js'

const maitri = stations.maitri

test('both stations produce a complete deterministic daily timeline', () => {
  for (const station of Object.values(stations)) {
    const result = simulateScenario(station, {forecastDays: 3})
    assert.equal(result.station.id, station.id)
    assert.equal(result.timeline.length, 4)
    assert.equal(result.timeline[0].waterLitres, station.defaults.waterReserveLitres)
    assert.equal(result.timeline[3].waterLitres, result.forecast.projectedWaterLitres)
    assert.equal(result.riskCount, result.risks.length)
    assert.deepEqual(result, simulateScenario(station, {forecastDays: 3}))
  }
})

test('worn-pipe scenario creates a reserve crossing but healthy assumptions do not', () => {
  const healthy = simulateScenario(maitri, {forecastDays: 7})
  const stressed = simulateScenario(maitri, {forecastDays: 7, population: 36, waterProductionLitresPerDay: 3000, wornPipe: true})
  assert.equal(healthy.risks.some(r => r.system === 'water'), false)
  assert.equal(stressed.forecast.projectedWaterLitres < healthy.forecast.projectedWaterLitres, true)
  assert.equal(stressed.risks.find(r => r.system === 'water').firstCrossingDay, 5)
  assert.equal(stressed.forecast.resupplyGapRisk, true)
})

test('day-zero power risk does not imply a resource resupply gap', () => {
  const result = simulateScenario(maitri, {forecastDays: 1, generationCapacityKw: 0})
  assert.equal(result.risks.length, 1)
  assert.equal(result.risks[0].system, 'power')
  assert.equal(result.risks[0].firstCrossingDay, 0)
  assert.equal(result.forecast.resupplyGapRisk, false)
})

test('cold-store losses reduce food estimate and food endurance consistently', () => {
  const base = simulateScenario(maitri, {forecastDays: 3})
  const fault = simulateScenario(maitri, {forecastDays: 3, coldStoreFault: true})
  assert.equal(base.forecast.projectedFoodMeals - fault.forecast.projectedFoodMeals, 105)
  assert.ok(fault.forecast.resourceEnduranceDays.food < base.forecast.resourceEnduranceDays.food)
})

test('negative projected balance explicitly represents shortage', () => {
  const result = simulateScenario(maitri, {forecastDays: 30, waterProductionLitresPerDay: 0, population: 500})
  assert.ok(result.forecast.projectedWaterLitres < 0)
  assert.equal(result.risks.find(r => r.system === 'water').severity, 'critical')
  assert.ok(result.timeline.every(day => Object.values(day).every(Number.isFinite)))
})

test('input validation rejects malformed and out of range assumptions', () => {
  for (const input of [
    {population: 0}, {population: 1.5}, {forecastDays: 0}, {forecastDays: 31},
    {forecastDays: '7'}, {outdoorTempC: NaN}, {waterProductionLitresPerDay: -1},
    {generationCapacityKw: Infinity}, {daysUntilResupply: null},
    {wornPipe: 'false'}, {coldStoreFault: 1}, null, [],
  ]) assert.throws(() => simulateScenario(maitri, input), SimulationInputError)
})
