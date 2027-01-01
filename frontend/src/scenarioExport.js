// All exported cells are fixed labels or numeric model outputs, not user text.
const metrics = ['waterLitres', 'fuelLitres', 'foodMeals', 'powerDemandKw', 'powerMarginKw']

export function scenarioCSV(result, comparison = null) {
  const rows = []
  if (!comparison) {
    rows.push(['day', ...metrics])
    for (const row of result.timeline) rows.push([row.day, ...metrics.map(key => row[key])])
  } else {
    rows.push(['day', ...metrics.flatMap(key => [`baseline_${key}`, `candidate_${key}`, `delta_${key}`])])
    for (const row of comparison.candidate.timeline) {
      const i = row.day
      rows.push([i, ...metrics.flatMap(key => [comparison.baseline.timeline[i][key], row[key], comparison.timelineDeltas[i][key]])])
    }
  }
  return rows.map(row => row.join(',')).join('\r\n') + '\r\n'
}

export function downloadScenarioCSV(result, comparison = null) {
  const url = URL.createObjectURL(new Blob([scenarioCSV(result, comparison)], {type: 'text/csv;charset=utf-8'}))
  const link = document.createElement('a')
  link.href = url
  link.download = `polarconnect-${result.station.id}-${comparison ? 'comparison' : 'scenario'}.csv`
  document.body.appendChild(link)
  link.click()
  link.remove()
  // Let the browser start the download before releasing the object URL.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
