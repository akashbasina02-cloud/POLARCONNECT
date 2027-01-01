import test from 'node:test'
import assert from 'node:assert/strict'
import {scenarioCSV} from './scenarioExport.js'

const baselineRow = {day: 0, waterLitres: 0, fuelLitres: 10, foodMeals: 20, powerDemandKw: 30, powerMarginKw: 40}
const candidateRow = {...baselineRow, waterLitres: -5, powerMarginKw: 0}
const baseline = {timeline: [baselineRow]}
const candidate = {timeline: [candidateRow]}
const delta = {day: 0, waterLitres: -5, fuelLitres: 0, foodMeals: 0, powerDemandKw: 0, powerMarginKw: -40}

test('single-scenario CSV includes units in headers and preserves zero and negative values', () => {
  assert.equal(scenarioCSV(candidate),
    'day,waterLitres,fuelLitres,foodMeals,powerDemandKw,powerMarginKw\r\n0,-5,10,20,30,0\r\n')
})

test('comparison CSV includes aligned baseline, candidate and signed deltas for each metric', () => {
  const csv = scenarioCSV(candidate, {baseline, candidate, timelineDeltas: [delta]})
  const [header, data] = csv.trim().split('\r\n').map(line => line.split(','))
  assert.equal(header.length, 16)
  assert.equal(data.length, 16)
  assert.deepEqual(header.slice(1, 4), ['baseline_waterLitres', 'candidate_waterLitres', 'delta_waterLitres'])
  assert.deepEqual(data.slice(1, 4), ['0', '-5', '-5'])
  assert.deepEqual(data.slice(-3), ['40', '0', '-40'])
})
