import { Calendar, TrendingDown, TrendingUp } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { api } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { EmptyState, ErrorState, LoadingState } from '../components/States'
import { useWorkspace } from '../context/WorkspaceContext'
import {
  formatDwellLong,
  formatNumber,
  getComparison,
  rangeForToday,
  rangeForYesterday,
  toChartPoints,
} from '../utils/format'

export function OverviewPage() {
  const { token } = useAuth()
  const {
    siteId,
    sitesStatus,
    sitesError,
    refreshSites,
    socketStatus,
    liveOccupancy,
  } = useWorkspace()

  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')
  const [data, setData] = useState(null)
  const [yesterdayData, setYesterdayData] = useState(null)

  const load = useCallback(async () => {
    if (!siteId) {
      if (sitesStatus === 'empty') setStatus('empty')
      else if (sitesStatus === 'error') {
        setError(sitesError)
        setStatus('error')
      }
      return
    }

    setStatus('loading')
    setError('')
    try {
      const todayRange = { siteId, ...rangeForToday() }
      const yestRange = { siteId, ...rangeForYesterday() }

      const [
        footfall,
        dwell,
        occupancy,
        demographics,
        yFootfall,
        yDwell,
        yOccupancy,
      ] = await Promise.all([
        api.getFootfall(token, todayRange),
        api.getDwell(token, todayRange),
        api.getOccupancy(token, todayRange),
        api.getDemographics(token, todayRange),
        api.getFootfall(token, yestRange).catch(() => null),
        api.getDwell(token, yestRange).catch(() => null),
        api.getOccupancy(token, yestRange).catch(() => null),
      ])

      setData({ footfall, dwell, occupancy, demographics })
      setYesterdayData({
        footfall: yFootfall,
        dwell: yDwell,
        occupancy: yOccupancy,
      })
      setStatus('ready')
    } catch (err) {
      setError(
        err.status === 401
          ? 'Your session is no longer valid. Please sign in again.'
          : err.message || 'Dashboard data could not be loaded.',
      )
      setStatus('error')
    }
  }, [siteId, sitesError, sitesStatus, token])

  useEffect(() => {
    load()
  }, [load])

  const occupancyPoints = useMemo(() => {
    const pts = toChartPoints(data?.occupancy, 'occupancy')
    if (liveOccupancy != null && pts.length) {
      return pts.map((pt, idx) =>
        idx === pts.length - 1 ? { ...pt, occupancy: liveOccupancy } : pt,
      )
    }
    return pts
  }, [data, liveOccupancy])

  const yesterdayOccupancyPoints = useMemo(
    () => toChartPoints(yesterdayData?.occupancy, 'occupancy'),
    [yesterdayData],
  )

  const demographicPoints = useMemo(
    () => toChartPoints(data?.demographics, 'demographics'),
    [data],
  )

  const demographicTotals = useMemo(() => {
    const totalMale = demographicPoints.reduce((sum, p) => sum + p.male, 0)
    const totalFemale = demographicPoints.reduce((sum, p) => sum + p.female, 0)
    const total = totalMale + totalFemale
    if (total <= 0) return { malePct: 50, femalePct: 50, hasData: false }
    const malePct = Math.round((totalMale / total) * 100)
    return { malePct, femalePct: 100 - malePct, hasData: true }
  }, [demographicPoints])

  const latestOccupancy = liveOccupancy ?? occupancyPoints.at(-1)?.occupancy
  const yesterdayOccupancy = yesterdayOccupancyPoints.at(-1)?.occupancy

  const occComp = getComparison(latestOccupancy, yesterdayOccupancy)
  const footfallComp = getComparison(
    data?.footfall?.footfall,
    yesterdayData?.footfall?.footfall,
  )
  const dwellComp = getComparison(
    data?.dwell?.avgDwellMinutes,
    yesterdayData?.dwell?.avgDwellMinutes,
  )

  const handleRetry = () => {
    if (sitesStatus === 'error') refreshSites()
    else load()
  }

  return (
    <>
      <div className="overview-header">
        <h1>Overview</h1>
        <button
          type="button"
          className="date-filter-btn"
          onClick={load}
          title="Refresh today's analytics"
        >
          <Calendar size={16} />
          <span>Today</span>
        </button>
      </div>

      {status === 'loading' && <LoadingState label="Loading dashboard…" />}
      {status === 'error' && <ErrorState message={error} onRetry={handleRetry} />}
      {status === 'empty' && (
        <EmptyState message="No sites are available for this account." />
      )}

      {status === 'ready' && (
        <>
          <section className="dashboard-section">
            <h2 className="section-title">Occupancy</h2>

            <div className="kpi-grid">
              <Kpi
                label="Live Occupancy"
                value={
                  latestOccupancy == null ? '—' : formatNumber(latestOccupancy)
                }
                comparison={occComp}
                fallbackSubtext={
                  liveOccupancy != null
                    ? 'Live event update'
                    : 'Latest available bucket'
                }
              />
              <Kpi
                label="Today’s Footfall"
                value={formatNumber(data.footfall?.footfall)}
                comparison={footfallComp}
                fallbackSubtext="Entry events today"
              />
              <Kpi
                label="Avg Dwell Time"
                value={formatDwellLong(data.dwell?.avgDwellMinutes)}
                comparison={dwellComp}
                fallbackSubtext={
                  data.dwell?.dwellRecords != null
                    ? `${formatNumber(data.dwell.dwellRecords)} dwell records`
                    : 'Recorded visits'
                }
              />
            </div>

            <article className="chart-card occupancy-chart-card">
              <div className="chart-card-head">
                <h3>Overall Occupancy</h3>
                <span className="chart-legend-item">
                  <i style={{ background: '#4b9b97' }} />
                  Occupancy
                </span>
              </div>
              <OccupancyChart
                points={occupancyPoints}
                isLive={socketStatus === 'live' || liveOccupancy != null}
              />
            </article>
          </section>

          <section className="dashboard-section">
            <h2 className="section-title">Demographics</h2>
            <div className="demographics-grid">
              <article className="chart-card donut-card">
                <div className="chart-card-head">
                  <h3>Chart of Demographics</h3>
                </div>
                <DemographicsDonut totals={demographicTotals} />
              </article>

              <article className="chart-card">
                <div className="chart-card-head">
                  <h3>Demographics Analysis</h3>
                  <div className="chart-legend-group">
                    <span className="chart-legend-item">
                      <i style={{ background: '#6da7a5' }} />
                      Male
                    </span>
                    <span className="chart-legend-item">
                      <i style={{ background: '#a8d5d3' }} />
                      Female
                    </span>
                  </div>
                </div>
                <DemographicChart points={demographicPoints} />
              </article>
            </div>
          </section>
        </>
      )}
    </>
  )
}

function Kpi({ label, value, comparison, fallbackSubtext }) {
  return (
    <article className="kpi-card">
      <p>{label}</p>
      <strong>{value}</strong>
      {comparison ? (
        <div className={`kpi-trend ${comparison.direction}`}>
          {comparison.direction === 'down' ? (
            <TrendingDown size={15} />
          ) : (
            <TrendingUp size={15} />
          )}
          <span>{comparison.text}</span>
        </div>
      ) : (
        <small>{fallbackSubtext}</small>
      )}
    </article>
  )
}

function LiveLabel({ viewBox }) {
  if (!viewBox) return null
  const { x } = viewBox
  return (
    <g transform={`translate(${x - 9}, 6)`}>
      <rect width="18" height="32" rx="3" fill="#b71c1c" />
      <text
        x="9"
        y="16"
        textAnchor="middle"
        fill="#ffffff"
        fontSize="8"
        fontWeight="700"
        transform="rotate(-90 9 16)"
      >
        LIVE
      </text>
    </g>
  )
}

function OccupancyChart({ points, isLive }) {
  if (!points.length) {
    return (
      <EmptyState message="Occupancy buckets were not returned in a chartable format." />
    )
  }
  const liveLabel = points.at(-1)?.label
  return (
    <div className="chart">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={points} margin={{ top: 18, right: 20, left: 6, bottom: 14 }}>
          <defs>
            <linearGradient id="occupancy-area" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#4b9b97" stopOpacity={0.25} />
              <stop offset="100%" stopColor="#4b9b97" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#eef1f4" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={{ stroke: '#e5e8ec' }}
            tick={{ fontSize: 11, fill: '#6b7280' }}
            label={{ value: 'Time', position: 'insideBottom', offset: -8, fontSize: 11, fill: '#4b5563' }}
          />
          <YAxis
            tickLine={false}
            axisLine={{ stroke: '#e5e8ec' }}
            tick={{ fontSize: 11, fill: '#6b7280' }}
            label={{ value: 'Count', angle: -90, position: 'insideLeft', fontSize: 11, fill: '#4b5563' }}
          />
          <Tooltip />
          <Area
            type="monotone"
            dataKey="occupancy"
            stroke="#4b9b97"
            fill="url(#occupancy-area)"
            strokeWidth={2}
          />
          {isLive && liveLabel && (
            <ReferenceLine
              x={liveLabel}
              stroke="#b71c1c"
              strokeDasharray="4 4"
              strokeWidth={1.5}
              label={<LiveLabel />}
            />
          )}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

function DemographicsDonut({ totals }) {
  const pieData = [
    { name: 'Males', value: totals.malePct, color: '#74a8a6' },
    { name: 'Females', value: totals.femalePct, color: '#b4dddc' },
  ]
  return (
    <div className="donut-wrap">
      <div className="donut-chart-box">
        <ResponsiveContainer width="100%" height={190}>
          <PieChart>
            <Pie
              data={pieData}
              dataKey="value"
              innerRadius={56}
              outerRadius={76}
              paddingAngle={3}
              cornerRadius={6}
              startAngle={90}
              endAngle={-270}
            >
              {pieData.map((entry) => (
                <Cell key={entry.name} fill={entry.color} stroke="none" />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="donut-center">
          <span>Total Crowd</span>
          <strong>{totals.hasData ? '100%' : '—'}</strong>
        </div>
      </div>

      <div className="donut-legend">
        <div className="donut-legend-row">
          <span className="gender-badge male">♂</span>
          <span>{totals.hasData ? `${totals.malePct}% Males` : '— Males'}</span>
        </div>
        <div className="donut-legend-row">
          <span className="gender-badge female">♀</span>
          <span>{totals.hasData ? `${totals.femalePct}% Females` : '— Females'}</span>
        </div>
      </div>
    </div>
  )
}

function DemographicChart({ points }) {
  if (!points.length) {
    return (
      <EmptyState message="Demographic buckets were not returned in a chartable format." />
    )
  }
  return (
    <div className="chart">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={points} margin={{ top: 10, right: 16, left: 6, bottom: 14 }}>
          <defs>
            <linearGradient id="male-area" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#6da7a5" stopOpacity={0.22} />
              <stop offset="100%" stopColor="#6da7a5" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="female-area" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#a8d5d3" stopOpacity={0.22} />
              <stop offset="100%" stopColor="#a8d5d3" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#eef1f4" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={{ stroke: '#e5e8ec' }}
            tick={{ fontSize: 11, fill: '#6b7280' }}
            label={{ value: 'Time', position: 'insideBottom', offset: -8, fontSize: 11, fill: '#4b5563' }}
          />
          <YAxis
            tickLine={false}
            axisLine={{ stroke: '#e5e8ec' }}
            tick={{ fontSize: 11, fill: '#6b7280' }}
            label={{ value: 'Count', angle: -90, position: 'insideLeft', fontSize: 11, fill: '#4b5563' }}
          />
          <Tooltip />
          <Area
            type="monotone"
            dataKey="male"
            name="Male"
            stroke="#6da7a5"
            fill="url(#male-area)"
            strokeWidth={2}
          />
          <Area
            type="monotone"
            dataKey="female"
            name="Female"
            stroke="#a8d5d3"
            fill="url(#female-area)"
            strokeWidth={2}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
