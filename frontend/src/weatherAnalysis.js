// Historical, one-step hindcasting. No live weather or physical station forecast.
export const stationRefs = Object.freeze([
  {id:'AYM00089512', name:'Novolazarevskaya', latitude:-70.767, longitude:11.833, scenario:'maitri', note:'Weather reference near Maitri, not measurements from Maitri itself.'},
  {id:'AYM00089574', name:'Progress', latitude:-69.383, longitude:76.383, scenario:'bharati', note:'Regional weather reference for Bharati; not measurements from Bharati itself.'},
])
const dayMs=86400000
const month = day => Number(day.slice(5,7))
const prevDay = day => new Date(Date.parse(day+'T00:00:00Z')-dayMs).toISOString().slice(0,10)
const mean = a => a.reduce((s,x)=>s+x,0)/a.length
const round = x => Math.round(x*100)/100
export function parseGHCND(source, id) {
  const series = {}
  for (const line of source.split(/\r?\n/).filter(Boolean)) {
    if (line.slice(0,11)!==id || line.slice(17,21)!=='TAVG' || line.length!==269) throw Error('Invalid GHCN-Daily fixed-width record')
    const year=Number(line.slice(11,15)), mon=Number(line.slice(15,17))
    if (year<2022||year>2025||mon<1||mon>12) throw Error('Unexpected period')
    const days=new Date(Date.UTC(year,mon,0)).getUTCDate()
    for(let i=0;i<days;i++){
      const field=line.slice(21+i*8,29+i*8), raw=Number(field.slice(0,5))
      if (!Number.isInteger(raw)) throw Error('Noninteger temperature')
      if(raw===-9999||field[6]!==' ') continue // missing or failed QC
      if(raw < -900 || raw > 300) throw Error('Out-of-bounds temperature')
      const date=`${year}-${String(mon).padStart(2,'0')}-${String(i+1).padStart(2,'0')}`
      if(Object.hasOwn(series,date)) throw Error('Duplicate observation')
      series[date]=raw/10
    }
  }
  return Object.entries(series).sort(([a],[b])=>a.localeCompare(b)).map(([date,tempC])=>({date,tempC}))
}
export function climateModel(rows) {
  const train=rows.filter(x=>x.date<'2024-01-01')
  const lookup=new Map(rows.map(x=>[x.date,x.tempC]))
  const normals=Array.from({length:12},(_,i)=> {
    const temps=train.filter(x=>month(x.date)===i+1).map(x=>x.tempC)
    if(!temps.length) throw Error('Missing training month')
    return mean(temps)
  })
  const candidates=[
    ['Persistence',1],['Monthly mean',0],['Blend 25%',.25],['Blend 50%',.5],['Blend 75%',.75]
  ]
  const evalPeriod=(year,weight)=>{
    const predictions=rows.filter(x=>x.date.startsWith(year) && lookup.has(prevDay(x.date))).map(x=>{
      const forecast=weight*lookup.get(prevDay(x.date))+(1-weight)*normals[month(x.date)-1]
      return {...x,predictedC:round(forecast),error:Math.abs(x.tempC-forecast)}
    })
    if(!predictions.length) throw Error('No evaluable dates')
    return {n:predictions.length,mae:round(mean(predictions.map(x=>x.error))),predictions}
  }
  const models=candidates.map(([name,weight])=>({name,weight,validation:evalPeriod('2024',weight)}))
  const best=models.reduce((a,b)=>a.validation.mae<=b.validation.mae?a:b)
  // Do not choose based on held-out test performance.
  return {
    trainingCount:train.length, validationCount:best.validation.n,
    test:evalPeriod('2025',best.weight),
    name:best.name, weight:best.weight, normals,
    comparison:models.map(m=>({name:m.name,validationMAE:m.validation.mae,testMAE:evalPeriod('2025',m.weight).mae})),
  }
}
