import { useMemo, useState } from 'react'
import { Search, Plus, Eye, RefreshCw } from 'lucide-react'
import { Link } from 'react-router-dom'
import useCertificates from '../hooks/useCertificates'
import Button from '../components/Button'
import Input from '../components/Input'
import Loader from '../components/Loader'
import ErrorMessage from '../components/ErrorMessage'
import StatusBadge from '../components/StatusBadge'

const PAGE_SIZE = 10

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString()
}

export default function Certificates() {
  const { certificates, loading, error, reload } = useCertificates()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('ALL')
  const [page, setPage] = useState(1)

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return certificates.filter((certificate) => {
      const matchesSearch = !query
        || certificate.certificateId.toLowerCase().includes(query)
        || certificate.recipientName.toLowerCase().includes(query)
      const certificateStatus = certificate.revokedAt ? 'REVOKED' : 'VALID'
      return matchesSearch && (status === 'ALL' || certificateStatus === status)
    })
  }, [certificates, search, status])

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, pageCount)
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const updateSearch = (event) => {
    setSearch(event.target.value)
    setPage(1)
  }
  const updateStatus = (event) => {
    setStatus(event.target.value)
    setPage(1)
  }

  return (
    <div className="mx-auto max-w-[1380px]">
      <section className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-bold text-[#6E3FE6]">Certificate workspace</p>
          <h1 className="mt-1 text-3xl font-extrabold text-[#392B59] sm:text-4xl">Certificates</h1>
          <p className="mt-2 text-sm text-[#817398]">Manage certificates issued by your organization</p>
        </div>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={reload} loading={loading}><RefreshCw className="h-4 w-4" />Refresh</Button>
          <Link to="/certificates/create"><Button type="button"><Plus className="h-4 w-4" />Create certificate</Button></Link>
        </div>
      </section>

      <ErrorMessage message={error} />

      <section className="glass-card mt-5 rounded-[24px] p-4 sm:p-6">
        <div className="mb-5 grid gap-3 md:grid-cols-[minmax(220px,1fr)_180px]">
          <Input
            id="certificate-search"
            icon={Search}
            name="search"
            value={search}
            onChange={updateSearch}
            placeholder="Search ID or recipient"
            aria-label="Search certificates"
          />
          <label className="block">
            <span className="sr-only">Status</span>
            <select
              value={status}
              onChange={updateStatus}
              className="h-12 w-full rounded-2xl border border-white/90 bg-white/80 px-4 text-sm font-semibold text-[#392B59] outline-none focus:border-[#8E63EC]"
            >
              <option value="ALL">All statuses</option>
              <option value="VALID">Valid</option>
              <option value="REVOKED">Revoked</option>
            </select>
          </label>
        </div>

        {loading ? (
          <Loader label="Loading certificates..." />
        ) : !error && filtered.length === 0 ? (
          <div className="rounded-[20px] border border-dashed border-[#C596E5]/50 px-5 py-12 text-center">
            <p className="font-bold text-[#392B59]">{certificates.length === 0 ? 'No certificates yet' : 'No matching certificates'}</p>
            <p className="mt-1 text-sm text-[#817398]">{certificates.length === 0 ? 'Create your first certificate to begin.' : 'Try a different search or status filter.'}</p>
          </div>
        ) : (
          <>
            <div className="soft-scrollbar overflow-x-auto">
              <table className="w-full min-w-[820px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#C596E5]/20 text-xs font-bold uppercase tracking-[0.08em] text-[#817398]">
                    <th className="px-3 py-3">Certificate ID</th>
                    <th className="px-3 py-3">Recipient</th>
                    <th className="px-3 py-3">Course</th>
                    <th className="px-3 py-3">Issue date</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#C596E5]/12">
                  {visible.map((certificate) => (
                    <tr key={certificate.id} className="text-sm text-[#392B59] transition hover:bg-white/45">
                      <td className="max-w-[210px] px-3 py-4">
                        <span className="block truncate font-mono text-xs font-semibold">{certificate.certificateId}</span>
                      </td>
                      <td className="px-3 py-4 font-bold">{certificate.recipientName}</td>
                      <td className="max-w-[220px] px-3 py-4 text-[#716581]">{certificate.courseName}</td>
                      <td className="px-3 py-4 text-[#716581]">{formatDate(certificate.issuedAt)}</td>
                      <td className="px-3 py-4"><StatusBadge status={certificate.revokedAt ? 'REVOKED' : 'VALID'} /></td>
                      <td className="px-3 py-4 text-right">
                        <Link to={`/certificates/${encodeURIComponent(certificate.certificateId)}`} className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-[#6E3FE6] hover:bg-[#ECE8FB]">
                          <Eye className="h-4 w-4" />View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {pageCount > 1 && (
              <div className="mt-5 flex items-center justify-between text-sm">
                <span className="text-[#817398]">Page {safePage} of {pageCount}</span>
                <div className="flex gap-2">
                  <button type="button" disabled={safePage === 1} onClick={() => setPage(safePage - 1)} className="rounded-xl border border-white/80 bg-white/60 px-3 py-2 font-bold text-[#5A39E0] disabled:opacity-40">Previous</button>
                  <button type="button" disabled={safePage === pageCount} onClick={() => setPage(safePage + 1)} className="rounded-xl border border-white/80 bg-white/60 px-3 py-2 font-bold text-[#5A39E0] disabled:opacity-40">Next</button>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  )
}
