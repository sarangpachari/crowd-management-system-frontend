import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, SOCKET_BASE_URL } from '../api/client'
import { useAuth } from '../auth/AuthContext'

const WorkspaceContext = createContext(null)

function extractOccupancyValue(event) {
  const payload = event?.data && typeof event.data === 'object' ? event.data : event
  if (!payload || typeof payload !== 'object') {
    const n = Number(payload)
    return Number.isFinite(n) ? n : null
  }
  const preferredKeys = [
    'siteOccupancy',
    'occupancy',
    'currentOccupancy',
    'liveOccupancy',
    'totalOccupancy',
    'zoneOccupancy',
    'peopleCount',
    'activeCount',
    'insideCount',
    'occupants',
    'count',
    'total',
    'value',
  ]
  for (const key of preferredKeys) {
    if (payload[key] != null) {
      const n = Number(payload[key])
      if (Number.isFinite(n)) return n
    }
  }
  if (Array.isArray(payload.zones) && payload.zones.length) {
    let sum = 0
    let found = false
    for (const z of payload.zones) {
      const n = Number(z?.occupancy ?? z?.count ?? z?.liveOccupancy)
      if (Number.isFinite(n)) {
        sum += n
        found = true
      }
    }
    if (found) return sum
  }
  const ignoredKeys = new Set(['ts', 'timestamp', 'utc', 'time', 'fromUtc', 'toUtc', 'id'])
  for (const [key, val] of Object.entries(payload)) {
    if (ignoredKeys.has(key)) continue
    if (typeof val === 'number' && Number.isFinite(val)) return val
  }
  return null
}

function normalizeAlert(event) {
  const actionRaw = String(
    event?.direction || event?.action || event?.eventType || event?.type || 'entry',
  ).toLowerCase()
  const actionLabel = actionRaw.includes('exit') ? 'Exited' : 'Entered'
  const personName = event?.personName || event?.name || event?.visitorName || 'Visitor'
  const zoneName = event?.zoneName || event?.zone || event?.zoneId || 'Main Zone'
  const severityRaw = String(event?.severity || event?.securityLevel || 'low').toLowerCase()
  const severity = ['high', 'medium', 'low'].includes(severityRaw) ? severityRaw : 'low'
  return {
    id: event?.id || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    siteId: event?.siteId || null,
    title: event?.message || `${personName} ${actionLabel}`,
    zoneName,
    severity,
    timestamp: event?.timestamp || event?.ts || event?.utc || Date.now(),
  }
}

function parseJwtRole(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]))
    return String(payload?.role || payload?.user?.role || '').toLowerCase()
  } catch {
    return ''
  }
}

export function WorkspaceProvider({ children }) {
  const { token } = useAuth()
  const isAdmin = useMemo(() => (token ? parseJwtRole(token) === 'admin' : false), [token])
  const [sites, setSites] = useState([])
  const [siteId, setSiteId] = useState('')
  const [sitesStatus, setSitesStatus] = useState('loading')
  const [sitesError, setSitesError] = useState('')
  const [socketStatus, setSocketStatus] = useState('connecting')
  const [liveOccupancyBySite, setLiveOccupancyBySite] = useState({})
  const [alerts, setAlerts] = useState([])
  const [unreadAlerts, setUnreadAlerts] = useState(0)
  const [simState, setSimState] = useState('idle') // 'idle' | 'running' | 'stopped' | 'forbidden'
  const [simBusy, setSimBusy] = useState(false)

  const refreshSites = useCallback(async () => {
    if (!token) return
    setSitesStatus('loading')
    setSitesError('')
    try {
      const siteList = await api.getSites(token)
      const normalized = Array.isArray(siteList) ? siteList : []
      setSites(normalized)
      setSiteId((prev) => prev || normalized[0]?.siteId || '')
      setSitesStatus(normalized.length ? 'ready' : 'empty')
    } catch (err) {
      setSitesError(
        err.status === 401
          ? 'Your session is no longer valid. Please sign in again.'
          : err.message || 'Sites could not be loaded.',
      )
      setSitesStatus('error')
    }
  }, [token])

  useEffect(() => {
    refreshSites()
  }, [refreshSites])

  const startSimulation = useCallback(async () => {
    if (!token) return
    setSimBusy(true)
    try {
      await api.simStart(token)
      setSimState('running')
    } catch (err) {
      if (err.status === 409) {
        setSimState('running')
      } else if (err.status === 403) {
        setSimState('forbidden')
      }
    } finally {
      setSimBusy(false)
    }
  }, [token])

  const stopSimulation = useCallback(async () => {
    if (!token) return
    setSimBusy(true)
    try {
      await api.simStop(token)
      setSimState('stopped')
    } catch (err) {
      if (err.status === 409) {
        setSimState('stopped')
      } else if (err.status === 403) {
        setSimState('forbidden')
      }
    } finally {
      setSimBusy(false)
    }
  }, [token])

  useEffect(() => {
    if (!token) return undefined
    let socket
    let active = true
    setSocketStatus('connecting')

    import('socket.io-client').then(({ io }) => {
      if (!active) return
      socket = io(SOCKET_BASE_URL, {
        auth: { token },
        transports: ['websocket', 'polling'],
      })

      socket.on('connect', () => {
        if (!active) return
        setSocketStatus('live')
      })

      socket.on('disconnect', () => {
        if (!active) return
        setSocketStatus('reconnecting')
      })

      socket.on('connect_error', () => {
        if (!active) return
        setSocketStatus('unavailable')
      })

      socket.on('live_occupancy', (event) => {
        if (!active) return
        const value = extractOccupancyValue(event)
        if (value == null) return
        const payload = event?.data && typeof event.data === 'object' ? event.data : event
        const key = payload?.siteId || event?.siteId || '__default__'
        setLiveOccupancyBySite((prev) => ({ ...prev, [key]: value }))
      })

      socket.on('alert', (event) => {
        if (!active) return
        const item = normalizeAlert(event)
        setAlerts((prev) => [item, ...prev].slice(0, 50))
        setUnreadAlerts((prev) => prev + 1)
      })
    })

    return () => {
      active = false
      socket?.disconnect()
    }
  }, [token])

  const liveOccupancy =
    liveOccupancyBySite[siteId] ?? liveOccupancyBySite.__default__ ?? null

  const clearUnreadAlerts = useCallback(() => setUnreadAlerts(0), [])

  const value = useMemo(
    () => ({
      sites,
      siteId,
      setSiteId,
      sitesStatus,
      sitesError,
      refreshSites,
      socketStatus,
      liveOccupancy,
      alerts,
      unreadAlerts,
      clearUnreadAlerts,
      simState,
      simBusy,
      isAdmin,
      startSimulation,
      stopSimulation,
    }),
    [
      sites,
      siteId,
      sitesStatus,
      sitesError,
      refreshSites,
      socketStatus,
      liveOccupancy,
      alerts,
      unreadAlerts,
      clearUnreadAlerts,
      simState,
      simBusy,
      isAdmin,
      startSimulation,
      stopSimulation,
    ],
  )

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  )
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext)
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider')
  return ctx
}
