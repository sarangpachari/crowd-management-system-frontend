import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { api } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { EmptyState, ErrorState, LoadingState } from '../components/States'
import { useWorkspace } from '../context/WorkspaceContext'
import {
  formatDwellClock,
  formatTimeOnly,
  rangeForToday,
} from '../utils/format'

const PAGE_SIZE = 10

function buildPageList(current, total) {
  if (total <= 5) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }
  if (current <= 3) {
    return [1, 2, 3, '...', total]
  }
  if (current >= total - 2) {
    return [1, '...', total - 2, total - 1, total]
  }
  return [1, '...', current - 1, current, current + 1, '...', total]
}

export function EntriesPage() {
  const { token } = useAuth()
  const { siteId, sitesStatus, sitesError, refreshSites } = useWorkspace()
  const [page, setPage] = useState(1)
  const [result, setResult] = useState(null)
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')

  useEffect(() => {
    setPage(1)
  }, [siteId])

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
      const response = await api.getEntryExit(token, {
        siteId,
        ...rangeForToday(),
        pageSize: PAGE_SIZE,
        pageNumber: page,
      })
      setResult(response)
      setStatus('ready')
    } catch (err) {
      setError(err.message || 'Visitor records could not be loaded.')
      setStatus('error')
    }
  }, [page, siteId, sitesError, sitesStatus, token])

  useEffect(() => {
    load()
  }, [load])

  const records = result?.records || []
  const totalPages = Math.max(1, result?.totalPages || 1)
  const pageItems = buildPageList(page, totalPages)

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
          title="Refresh today's entries"
        >
          <Calendar size={16} />
          <span>Today</span>
        </button>
      </div>

      <section className="table-card">
        {status === 'loading' && (
          <LoadingState label="Loading crowd entries…" />
        )}
        {status === 'error' && (
          <ErrorState message={error} onRetry={handleRetry} />
        )}
        {status === 'empty' && (
          <EmptyState message="No sites are available for this account." />
        )}
        {status === 'ready' &&
          (records.length ? (
            <>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Sex</th>
                      <th>Entry</th>
                      <th>Exit</th>
                      <th>Dwell Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((record, index) => {
                      const name = record.personName || 'Unknown visitor'
                      const sexRaw = record.gender || record.sex || ''
                      const sex = sexRaw
                        ? sexRaw.charAt(0).toUpperCase() + sexRaw.slice(1).toLowerCase()
                        : '—'
                      return (
                        <tr
                          key={`${record.personId || name}-${record.entryUtc || index}`}
                        >
                          <td>
                            <div className="visitor">
                              <span>{name.slice(0, 1).toUpperCase()}</span>
                              <strong>{name}</strong>
                            </div>
                          </td>
                          <td>{sex}</td>
                          <td>
                            {formatTimeOnly(record.entryUtc || record.entryLocal)}
                          </td>
                          <td>
                            {record.exitUtc || record.exitLocal
                              ? formatTimeOnly(record.exitUtc || record.exitLocal)
                              : '--'}
                          </td>
                          <td>{formatDwellClock(record.dwellMinutes)}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              <div className="numbered-pagination">
                <button
                  type="button"
                  className="page-nav"
                  aria-label="Previous page"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                >
                  <ChevronLeft size={16} />
                </button>

                {pageItems.map((item, idx) =>
                  item === '...' ? (
                    <span key={`ellipsis-${idx}`} className="page-ellipsis">
                      ...
                    </span>
                  ) : (
                    <button
                      key={item}
                      type="button"
                      className={`page-num ${page === item ? 'active' : ''}`}
                      onClick={() => setPage(item)}
                    >
                      {item}
                    </button>
                  ),
                )}

                <button
                  type="button"
                  className="page-nav"
                  aria-label="Next page"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </>
          ) : (
            <EmptyState message="No visitor sessions were found for today." />
          ))}
      </section>
    </>
  )
}
