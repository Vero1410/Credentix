import { useCallback, useEffect, useState } from 'react'
import { ArrowLeft, BadgeCheck, Search, ShieldAlert, ShieldCheck, XCircle } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import api, { getApiError } from '../services/api'
import Input from '../components/Input'
import Button from '../components/Button'
import Loader from '../components/Loader'
import ErrorMessage from '../components/ErrorMessage'

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString()
}

export default function Verification() {
  const { certificateId: routeCertificateId } = useParams()
  const navigate = useNavigate()
  const [certificateId, setCertificateId] = useState(routeCertificateId || '')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const verify = useCallback((identifier) => {
    const cleaned = identifier?.trim()
    if (!cleaned) {
      setError('Enter a certificate ID')
      return
    }
    if (cleaned.length > 128) {
      setError('Certificate ID is too long')
      return
    }
    setLoading(true)
    setError('')
    setResult(null)
    api.get(`/verify/${encodeURIComponent(cleaned)}`)
      .then((response) => setResult(response.data))
      .catch((requestError) => {
        if (requestError.response?.data) {
          setResult(requestError.response.data)
        } else {
          setError(getApiError(requestError, 'Unable to verify certificate'))
        }
      })
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!routeCertificateId) return undefined
    const timeoutId = window.setTimeout(() => verify(routeCertificateId), 0)
    return () => window.clearTimeout(timeoutId)
  }, [routeCertificateId, verify])

  const submit = (event) => {
    event.preventDefault()
    navigate(`/verify/${encodeURIComponent(certificateId.trim())}`)
  }

  const status = result?.integrityFailure
    ? 'INTEGRITY FAILURE'
    : result?.status || ''

  const statusStyle = status === 'VALID'
    ? 'border-[#63F4FD]/60 bg-[#E8FBFD] text-[#397F87]'
    : status === 'REVOKED'
      ? 'border-[#C596E5]/50 bg-[#F6D9F4] text-[#8A3AA1]'
      : 'border-[#E9A7C5]/60 bg-[#FFF4FA] text-[#A42B63]'

  const StatusIcon = status === 'VALID'
    ? ShieldCheck
    : status === 'REVOKED'
      ? ShieldAlert
      : XCircle

  return (
    <main className="min-h-screen px-4 py-8 sm:px-6 lg:py-12">
      <div className="mx-auto max-w-[900px]">
        <div className="mb-6 flex items-center justify-between">
          <Link to="/dashboard" className="inline-flex items-center gap-2 text-sm font-bold text-[#6E3FE6]">
            <ArrowLeft className="h-4 w-4" />Organization dashboard
          </Link>
          <div className="flex items-center gap-2">
            <div className="primary-gradient grid h-9 w-9 place-items-center rounded-xl font-extrabold text-white">C</div>
            <span className="brand-font hidden font-extrabold tracking-[0.08em] text-[#5A39E0] sm:block">CREDENTIX</span>
          </div>
        </div>

        <section className="glass-card rounded-[28px] p-5 sm:p-8">
          <div className="flex items-start gap-4">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#ECE8FB] text-[#6E3FE6]">
              <BadgeCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#6E3FE6]">Public verification</p>
              <h1 className="mt-1 text-3xl font-extrabold text-[#392B59]">Verify a certificate</h1>
              <p className="mt-2 text-sm text-[#817398]">Enter the certificate ID to check its current status and integrity.</p>
            </div>
          </div>

          <form className="mt-6 flex flex-col gap-3 sm:flex-row" onSubmit={submit}>
            <div className="flex-1">
              <Input
                id="public-certificate-id"
                icon={Search}
                name="certificateId"
                value={certificateId}
                onChange={(event) => setCertificateId(event.target.value)}
                placeholder="Enter certificate ID"
                aria-label="Certificate ID"
              />
            </div>
            <Button type="submit" loading={loading} className="sm:min-w-[140px]"><Search className="h-4 w-4" />Verify</Button>
          </form>

          <ErrorMessage message={error} />

          {loading ? (
            <div className="mt-6"><Loader label="Verifying certificate..." /></div>
          ) : result ? (
            <div className="mt-6">
              <div className={`flex items-start gap-4 rounded-[24px] border p-5 ${statusStyle}`}>
                <StatusIcon className="h-7 w-7 shrink-0" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.12em]">Verification status</p>
                  <h2 className="mt-1 text-2xl font-extrabold">{status}</h2>
                  {result.error && <p className="mt-2 text-sm">{result.error}</p>}
                </div>
              </div>

              {result.certificateId && status !== 'INTEGRITY FAILURE' && (
                <dl className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-white/70 bg-white/45 p-4">
                    <dt className="text-xs font-bold uppercase tracking-[0.08em] text-[#817398]">Certificate ID</dt>
                    <dd className="mt-2 break-all font-mono text-xs font-bold text-[#392B59]">{result.certificateId}</dd>
                  </div>
                  {result.recipientName && (
                    <div className="rounded-2xl border border-white/70 bg-white/45 p-4">
                      <dt className="text-xs font-bold uppercase tracking-[0.08em] text-[#817398]">Recipient</dt>
                      <dd className="mt-2 text-sm font-bold text-[#392B59]">{result.recipientName}</dd>
                    </div>
                  )}
                  {result.courseName && (
                    <div className="rounded-2xl border border-white/70 bg-white/45 p-4">
                      <dt className="text-xs font-bold uppercase tracking-[0.08em] text-[#817398]">Course/program</dt>
                      <dd className="mt-2 text-sm font-bold text-[#392B59]">{result.courseName}</dd>
                    </div>
                  )}
                  {result.issuingOrganization && (
                    <div className="rounded-2xl border border-white/70 bg-white/45 p-4">
                      <dt className="text-xs font-bold uppercase tracking-[0.08em] text-[#817398]">Issuing organization</dt>
                      <dd className="mt-2 text-sm font-bold text-[#392B59]">{result.issuingOrganization}</dd>
                    </div>
                  )}
                  {result.issueDate && (
                    <div className="rounded-2xl border border-white/70 bg-white/45 p-4">
                      <dt className="text-xs font-bold uppercase tracking-[0.08em] text-[#817398]">Issue date</dt>
                      <dd className="mt-2 text-sm font-bold text-[#392B59]">{formatDate(result.issueDate)}</dd>
                    </div>
                  )}
                  {result.verifiedAt && (
                    <div className="rounded-2xl border border-white/70 bg-white/45 p-4">
                      <dt className="text-xs font-bold uppercase tracking-[0.08em] text-[#817398]">Verified at</dt>
                      <dd className="mt-2 text-sm font-bold text-[#392B59]">{formatDate(result.verifiedAt)}</dd>
                    </div>
                  )}
                </dl>
              )}

              {status === 'INTEGRITY FAILURE' && result.verifiedAt && (
                <p className="mt-4 text-sm text-[#817398]">Verified at {formatDate(result.verifiedAt)}</p>
              )}
            </div>
          ) : null}
        </section>
      </div>
    </main>
  )
}
