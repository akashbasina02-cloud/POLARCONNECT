import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import express from 'express'
import simulateRouter from '../routes/simulate.js'

async function withServer(t) {
  const app = express()
  app.use(express.json())
  app.use('/api/simulate', simulateRouter)
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(async () => { await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve())) })
  return `http://127.0.0.1:${server.address().port}/api/simulate`
}

const post = (url, body) => fetch(url, {
  method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body),
})

test('HTTP comparison route returns both validated plans and preserves the single forecast route', async t => {
  const base = await withServer(t)
  const candidate = {population: 36, waterProductionLitresPerDay: 3000, wornPipe: true}
  const singleResponse = await post(base, {stationId: 'maitri', forecastDays: 7, ...candidate})
  assert.equal(singleResponse.status, 200)
  const response = await post(base + '/compare', {stationId: 'MAITRI', forecastDays: 7, baseline: {}, candidate})
  assert.equal(response.status, 200)
  const comparison = await response.json()
  assert.equal(comparison.schemaVersion, 1)
  assert.deepEqual(comparison.candidate, await singleResponse.json())
  assert.equal(comparison.timelineDeltas.length, 8)
  assert.equal(comparison.endDeltas.waterLitres, -30380)
  assert.equal(comparison.riskChanges.find(r => r.system === 'water').candidateCrossingDay, 5)
})

test('HTTP comparison route rejects malformed requests with JSON status 400', async t => {
  const base = await withServer(t)
  for (const body of [
    {stationId: 'unknown', baseline: {}, candidate: {}},
    {baseline: {}, candidate: {forecastDays: 2}},
    {baseline: {}, candidate: {wornPipe: 'yes'}},
    {baseline: {}, candidate: []},
    [],
  ]) {
    const response = await post(base + '/compare', body)
    assert.equal(response.status, 400)
    assert.equal(typeof (await response.json()).error, 'string')
  }
})
