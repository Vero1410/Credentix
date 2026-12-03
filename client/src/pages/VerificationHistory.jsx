import { useCallback, useEffect, useState } from 'react'
import { BadgeCheck, RefreshCw } from 'lucide-react'
import api, { getApiError } from '../services/api'
import Loader from '../components/Loader'
import ErrorMessage from '../components/ErrorMessage'
import StatusBadge from '../components/StatusBadge'
import Button from '../components/Button'

function formatDate(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString()
}

export default function VerificationHistory() {
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ page: 1, pageCount: 1, total: 0 })

  const loadHistory = useCallback(() => {
    setLoading(true)
    setError('')
    api.get('/verify/history', { params: { page, pageSize: 20 } })
      .then((response) => {
        setRecords(response.data.records || [])
        setPagination(response.data.pagination || { page, pageCount: 1, total: 0 })
      })
      .catch((requestError) => setError(getApiError(requestError, 'Unable to load verification history')))
      .finally(() => setLoading(false))
  }, [page])

  useEffect(() => {
    const timeoutId = window.setTimeout(loadHistory, 0)
    return () => window.clearTimeout(timeoutId)
  }, [loadHistory])

  return (
    <div className="mx-auto max-w-[1000px]">
      <section className="mb-6 flex items-end justify-between gap-4">
        <div>
          <p className="text-sm font-bold text-[#6E3FE6]">Public verification</p>
          <h1 className="mt-1 text-3xl font-extrabold text-[#392B59] sm:text-4xl">Verification history</h1>
        </div>
        <Button variant="secondary" onClick={loadHistory} loading={loading}><RefreshCw className="h-4 w-4" />Refresh</Button>
      </section>
      <ErrorMessage message={error} />
      <section className="glass-card mt-5 rounded-[28px] p-5 sm:p-6">
        {loading ? (
          <Loader label="Loading verification history..." />
        ) : records.length === 0 ? (
          <div className="rounded-[20px] border border-dashed border-[#C596E5]/50 px-5 py-12 text-center">
            <BadgeCheck className="mx-auto h-8 w-8 text-[#6E3FE6]" />
            <p className="mt-3 font-bold text-[#392B59]">No verification history yet</p>
            <p className="mt-1 text-sm text-[#817398]">Public checks for your organization will appear here.</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left">
                <thead>
                  <tr className="border-b border-[#C596E5]/20 text-xs font-bold uppercase tracking-[0.08em] text-[#817398]">
                    <th className="px-3 py-3">Certificate ID</th>
                    <th className="px-3 py-3">Recipient</th>
                    <th className="px-3 py-3">Course</th>
                    <th className="px-3 py-3">Result</th>
                    <th className="px-3 py-3">Verified date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#C596E5]/12">
                  {records.map((record, index) => (
                    <tr key={`${record.certificateId}-${record.verifiedAt}-${index}`} className="text-sm">
                      <td className="max-w-[220px] px-3 py-4"><span className="block truncate font-mono text-xs font-bold text-[#392B59]">{record.certificateId}</span></td>
                      <td className="px-3 py-4 text-[#392B59]">{record.recipientName || '—'}</td>
                      <td className="px-3 py-4 text-[#716581]">{record.courseName || '—'}</td>
                      <td className="px-3 py-4"><StatusBadge status={record.result} /></td>
                      <td className="px-3 py-4 text-[#716581]">{formatDate(record.verifiedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {pagination.pageCount > 1 && (
              <div className="mt-5 flex items-center justify-between text-sm">
                <span className="text-[#817398]">Page {pagination.page} of {pagination.pageCount}</span>
                <div className="flex gap-2">
                  <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-xl border border-white/80 bg-white/60 px-3 py-2 font-bold text-[#5A39E0] disabled:opacity-40">Previous</button>
                  <button type="button" disabled={page >= pagination.pageCount} onClick={() => setPage(page + 1)} className="rounded-xl border border-white/80 bg-white/60 px-3 py-2 font-bold text-[#5A39E0] disabled:opacity-40">Next</button>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  )
}
