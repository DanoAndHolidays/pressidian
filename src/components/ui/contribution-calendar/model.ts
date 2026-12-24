export interface ContributionHistory {
  total: Record<string, number>
  contributions: Array<{ date: string; count: number }>
}

const DAY = 86_400_000

export function prepareHistory(history: ContributionHistory, today: string) {
  const years = Object.keys(history.total)
    .filter(year => /^\d{4}$/.test(year) && year <= today.slice(0, 4))
    .sort((a, b) => Number(b) - Number(a))
  const records = new Map(history.contributions.map(day => [day.date, day.count]))
  if (!years.length || !records.size) throw new Error('Empty contribution history')

  return {
    years: years.map(year => ({
      value: year,
      label: year + ' 年',
      hint: history.total[year].toLocaleString() + ' 次贡献',
    })),
    calendarFor: (year: string) => buildYear(records, Number(year), today),
  }
}

function buildYear(records: Map<string, number>, year: number, today: string) {
  const start = Date.UTC(year, 0, 1)
  const end = Date.UTC(year + 1, 0, 1)
  const offset = new Date(start).getUTCDay()
  const weeks = Math.ceil((offset + (end - start) / DAY) / 7)
  const months = Array.from({ length: 12 }, (_, month) => {
    const days = (Date.UTC(year, month, 1) - start) / DAY
    return Math.floor((offset + days) / 7) + 1
  })

  const stats = { total: 0, activeDays: 0, busiest: 0, longest: 0, current: 0 }
  const cells = []
  const completed = end <= Date.parse(today)
  let streak = 0
  for (let time = start; time < end; time += DAY) {
    const date = new Date(time).toISOString().slice(0, 10)
    const future = date > today
    const count = future ? 0 : records.get(date) ?? 0
    // Use the same contribution scale across all years.
    const level = Math.min(4, Math.ceil(Math.log2(count + 1)))
    const label = future ? undefined : date + ' · ' + count + ' 次贡献'
    cells.push({ date, level, label })

    if (count > 0) {
      stats.total += count
      stats.activeDays++
      stats.busiest = Math.max(stats.busiest, count)
      streak++
      stats.longest = Math.max(stats.longest, streak)
    } else if (date < today) {
      // Only a finished day can end a streak. Past years stop at December 31.
      streak = 0
    }
  }
  stats.current = streak
  return { year, offset, weeks, months, cells, stats, completed }
}
