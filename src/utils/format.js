export const formatNumber = (value) =>
  new Intl.NumberFormat().format(Number(value || 0))

export function formatTimeOnly(value) {
  if (!value) return '--'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date)
}

export function formatDateTime(value) {
  if (!value) return '--'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

export function formatAlertTimestamp(value) {
  const date = value ? new Date(value) : new Date()
  if (Number.isNaN(date.getTime())) return String(value || '')
  const monthDayYear = new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: '2-digit',
    year: 'numeric',
  })
    .format(date)
    .replace(',', '')
  const time = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
  return `${monthDayYear}  ${time}`
}

export function formatDwellLong(minutes) {
  if (minutes == null || Number.isNaN(Number(minutes))) return '—'
  const totalSeconds = Math.max(0, Math.round(Number(minutes) * 60))
  const mins = Math.floor(totalSeconds / 60)
  const secs = totalSeconds % 60
  return `${String(mins).padStart(2, '0')}min ${String(secs).padStart(2, '0')}sec`
}

export function formatDwellClock(minutes) {
  if (minutes == null || Number.isNaN(Number(minutes))) return '--'
  const totalMins = Math.max(0, Math.round(Number(minutes)))
  const hrs = Math.floor(totalMins / 60)
  const mins = totalMins % 60
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`
}

export function rangeForToday() {
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  return { fromUtc: start.getTime(), toUtc: Date.now() }
}

export function rangeForYesterday() {
  const now = new Date()
  const start = new Date(now)
  start.setDate(start.getDate() - 1)
  start.setHours(0, 0, 0, 0)
  const end = new Date(now)
  end.setDate(end.getDate() - 1)
  return { fromUtc: start.getTime(), toUtc: end.getTime() }
}

export function getComparison(todayVal, yesterdayVal) {
  if (todayVal == null || yesterdayVal == null) return null
  const t = Number(todayVal)
  const y = Number(yesterdayVal)
  if (!Number.isFinite(t) || !Number.isFinite(y) || y <= 0) return null
  const diffPct = Math.round(((t - y) / y) * 100)
  if (diffPct === 0) {
    return { direction: 'up', pct: 0, text: 'Same as yesterday' }
  }
  return {
    direction: diffPct > 0 ? 'up' : 'down',
    pct: Math.abs(diffPct),
    text: `${Math.abs(diffPct)}% ${diffPct > 0 ? 'More' : 'Less'} than yesterday`,
  }
}

function formatHourLabel(raw, index) {
  if (typeof raw === 'string') {
    const match = raw.match(/(\d{1,2}):(\d{2})/)
    if (match) return `${Number(match[1])}:${match[2]}`
    const parsed = new Date(raw)
    if (!Number.isNaN(parsed.getTime())) {
      return `${parsed.getHours()}:${String(parsed.getMinutes()).padStart(2, '0')}`
    }
    return raw
  }
  if (typeof raw === 'number') {
    const parsed = new Date(raw)
    if (!Number.isNaN(parsed.getTime())) {
      return `${parsed.getHours()}:00`
    }
  }
  return `${8 + index}:00`
}

export function toChartPoints(response, kind) {
  const collection = Array.isArray(response)
    ? response
    : response?.buckets || response?.data || []
  if (!Array.isArray(collection)) return []
  return collection
    .map((item, index) => ({
      label: formatHourLabel(
        item.hourLocal || item.label || item.time || item.timestamp || item.utc,
        index,
      ),
      occupancy: Number(
        item.occupancy ?? item.averageOccupancy ?? item.avg ?? item.count ?? 0,
      ),
      male: Number(item.male ?? item.maleCount ?? 0),
      female: Number(item.female ?? item.femaleCount ?? 0),
    }))
    .filter((point) =>
      kind === 'occupancy'
        ? Number.isFinite(point.occupancy)
        : Number.isFinite(point.male + point.female),
    )
}
