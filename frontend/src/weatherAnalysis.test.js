import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parseGHCND, climateModel, stationRefs} from './weatherAnalysis.js'
const load = id=> parseGHCND(readFileSync(new URL('../../data/weather/'+id+'.dly',import.meta.url),'utf8'),id)
test('official snapshots cover four years, no duplicate dates, valid range',()=>{
 for(const ref of stationRefs){
  const rows=load(ref.id)
  assert.ok(rows.length>1200 && rows.length<=1461)
  assert.equal(new Set(rows.map(r=>r.date)).size, rows.length)
  assert.ok(rows.every(r=>r.date>='2022-01-01'&&r.date<='2025-12-31'&&r.tempC>=-90&&r.tempC<=30))
 }
})
test('fixed width parser excludes missing and flagged values',()=>{
 const field=(v,q=' ')=>String(v).padStart(5,' ')+' '+q+'S'
 const s='AYM00089512'+'2022'+'01'+'TAVG'+field(-123)+field(-9999)+field(-131,'X')+field(-135)+field(-9999).repeat(27)
 assert.deepEqual(parseGHCND(s,'AYM00089512'),[{date:'2022-01-01',tempC:-12.3},{date:'2022-01-04',tempC:-13.5}])
 assert.throws(()=>parseGHCND(s+'\n'+s,'AYM00089512'),/Duplicate/)
})
test('2025 held-out results never select model or alter training normals',()=>{
 const rows=load(stationRefs[0].id)
 const original=climateModel(rows)
 const changed=climateModel(rows.map(r=>r.date.startsWith('2025')?{...r,tempC:r.tempC+10}:r))
 assert.equal(original.name,changed.name)
 assert.deepEqual(original.normals,changed.normals)
 assert.deepEqual(original.comparison.map(m=>m.validationMAE),changed.comparison.map(m=>m.validationMAE))
 assert.ok(original.test.n>250)
 assert.ok(original.test.predictions.every(r=>r.date.startsWith('2025')&&Number.isFinite(r.predictedC)))
})
test('reported winner is based on validation only and metrics reconcile',()=>{
 for(const ref of stationRefs){
  const m=climateModel(load(ref.id))
  assert.equal(m.comparison.find(x=>x.name===m.name).validationMAE,Math.min(...m.comparison.map(x=>x.validationMAE)))
  assert.equal(m.test.mae,m.comparison.find(x=>x.name===m.name).testMAE)
  assert.equal(m.test.n,m.test.predictions.length)
  assert.equal(Math.round(m.test.predictions.reduce((s,r)=>s+r.error,0)/m.test.n*100)/100,m.test.mae)
 }
})
