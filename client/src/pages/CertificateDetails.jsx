import { useCallback, useEffect, useState } from 'react'
import { ArrowLeft, Copy, Download, ExternalLink, Ban, CheckCircle2 } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import api, { getApiError } from '../services/api'
import Loader from '../components/Loader'
import ErrorMessage from '../components/ErrorMessage'
import StatusBadge from '../components/StatusBadge'
import Button from '../components/Button'
import ConfirmationDialog from '../components/ConfirmationDialog'

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString()
}

export default function CertificateDetails() {
  const { id } = useParams()
  const [certificate, setCertificate] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [revokeOpen, setRevokeOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState('')
  const [revoking, setRevoking] = useState(false)
  const [actionError, setActionError] = useState('')

  const loadCertificate = useCallback(() => {
    setLoading(true)
    setError('')
    api.get(`/certificates/${encodeURIComponent(id)}`)
      .then((response) => setCertificate(response.data.certificate))
      .catch((requestError) => setError(getApiError(requestError, 'Unable to load certificate')))
      .finally(() => setLoading(false))
  }, [id])

  useEffect(() => {
    const timeoutId = window.setTimeout(loadCertificate, 0)
    return () => window.clearTimeout(timeoutId)
  }, [loadCertificate])

  const copyId = async () => {
    if (!certificate) return
    try {
      await navigator.clipboard.writeText(certificate.certificateId)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setActionError('Unable to copy the certificate ID')
    }
  }

  const downloadQr = () => {
    if (!certificate?.qrCodeDataUrl) return
    const anchor = document.createElement('a')
    anchor.href = certificate.qrCodeDataUrl
    anchor.download = `credentix-${certificate.certificateId}.png`
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
  }

  const openVerification = () => {
    if (!certificate?.verificationUrl) return
    window.open(certificate.verificationUrl, '_blank', 'noopener,noreferrer')
  }

  const revoke = async () => {
    if (!certificate || certificate.revokedAt) return
    const cleanedReason = reason.trim()
    if (!cleanedReason) {
      setReasonError('Revocation reason is required')
      return
    }
    if (cleanedReason.length > 1000) {
      setReasonError('Revocation reason is too long')
      return
    }

    setRevoking(true)
    setReasonError('')
    setActionError('')
    try {
      await api.patch(`/certificates/${encodeURIComponent(certificate.certificateId)}/revoke`, {
        reason: cleanedReason,
      })
      setRevokeOpen(false)
      setReason('')
      loadCertificate()
    } catch (requestError) {
      setActionError(getApiError(requestError, 'Unable to revoke certificate'))
    } finally {
      setRevoking(false)
    }
  }

  return (
    <div className="mx-auto max-w-[1100px]">
      <Link to="/certificates" className="mb-5 inline-flex items-center gap-2 text-sm font-bold text-[#6E3FE6]"><ArrowLeft className="h-4 w-4" />Back to certificates</Link>
      <ErrorMessage message={error || actionError} />

      {loading ? (
        <div className="glass-card mt-5 rounded-[28px]"><Loader label="Loading certificate..." /></div>
      ) : certificate ? (
        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <section className="glass-card rounded-[28px] p-5 sm:p-7">
            <div className="flex flex-col gap-4 border-b border-[#C596E5]/20 pb-6 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-sm font-bold text-[#6E3FE6]">Certificate record</p>
                <h1 className="mt-1 text-2xl font-extrabold text-[#392B59] sm:text-3xl">{certificate.courseName}</h1>
                <p className="mt-2 text-sm text-[#817398]">Issued to {certificate.recipientName}</p>
              </div>
              <StatusBadge status={certificate.revokedAt ? 'REVOKED' : 'VALID'} />
            </div>

            <dl className="mt-6 grid gap-5 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/70 bg-white/45 p-4">
                <dt className="text-xs font-bold uppercase tracking-[0.08em] text-[#817398]">Certificate ID</dt>
                <dd className="mt-2 flex items-center justify-between gap-3">
                  <span className="break-all font-mono text-xs font-bold text-[#392B59]">{certificate.certificateId}</span>
                  <button type="button" onClick={copyId} className="shrink-0 rounded-xl bg-[#ECE8FB] p-2 text-[#6E3FE6]" aria-label="Copy certificate ID">
                    {copied ? <CheckCircle2 className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  </button>
                </dd>
              </div>
              <div className="rounded-2xl border border-white/70 bg-white/45 p-4">
                <dt className="text-xs font-bold uppercase tracking-[0.08em] text-[#817398]">Recipient</dt>
                <dd className="mt-2 text-sm font-bold text-[#392B59]">{certificate.recipientName}</dd>
                <dd className="mt-1 text-xs text-[#817398]">{certificate.recipientEmail}</dd>
              </div>
              <div className="rounded-2xl border border-white/70 bg-white/45 p-4">
                <dt className="text-xs font-bold uppercase tracking-[0.08em] text-[#817398]">Issuing organization</dt>
                <dd className="mt-2 text-sm font-bold text-[#392B59]">{certificate.issuerName}</dd>
              </div>
              <div className="rounded-2xl border border-white/70 bg-white/45 p-4">
                <dt className="text-xs font-bold uppercase tracking-[0.08em] text-[#817398]">Issue date</dt>
                <dd className="mt-2 text-sm font-bold text-[#392B59]">{formatDate(certificate.issuedAt)}</dd>
              </div>
              {certificate.description && (
                <div className="rounded-2xl border border-white/70 bg-white/45 p-4 sm:col-span-2">
                  <dt className="text-xs font-bold uppercase tracking-[0.08em] text-[#817398]">Description</dt>
                  <dd className="mt-2 text-sm leading-6 text-[#716581]">{certificate.description}</dd>
                </div>
              )}
              <div className="rounded-2xl border border-white/70 bg-white/45 p-4 sm:col-span-2">
                <dt className="text-xs font-bold uppercase tracking-[0.08em] text-[#817398]">SHA-256 hash</dt>
                <dd className="mt-2 break-all font-mono text-xs font-bold leading-5 text-[#392B59]">{certificate.sha256Hash}</dd>
              </div>
            </dl>
          </section>

          <aside className="glass-card h-fit rounded-[28px] p-5">
            <h2 className="text-lg font-extrabold text-[#392B59]">Verification QR</h2>
            {certificate.qrCodeDataUrl ? (
              <div className="mt-4 rounded-[22px] bg-white p-4 shadow-sm">
                <img src={certificate.qrCodeDataUrl} alt="Certificate verification QR code" className="aspect-square w-full" />
              </div>
            ) : (
              <p className="mt-4 text-sm text-[#817398]">QR code unavailable.</p>
            )}
            <div className="mt-5 space-y-3">
              <Button variant="secondary" className="w-full" onClick={downloadQr} disabled={!certificate.qrCodeDataUrl}><Download className="h-4 w-4" />Download QR</Button>
              <Button variant="secondary" className="w-full" onClick={openVerification} disabled={!certificate.verificationUrl}><ExternalLink className="h-4 w-4" />Open verification</Button>
              {!certificate.revokedAt && (
                <Button className="w-full" onClick={() => setRevokeOpen(true)}><Ban className="h-4 w-4" />Revoke certificate</Button>
              )}
            </div>
          </aside>
        </div>
      ) : null}

      <ConfirmationDialog
        open={revokeOpen}
        title="Revoke certificate"
        message="This action marks the certificate as revoked. The certificate ID and integrity hash are preserved."
        confirmLabel="Revoke"
        confirming={revoking}
        onCancel={() => {
          if (!revoking) {
            setRevokeOpen(false)
            setReason('')
            setReasonError('')
          }
        }}
        onConfirm={revoke}
      >
        <label className="mt-5 block" htmlFor="revocation-reason">
          <span className="mb-2 block text-sm font-semibold text-[#4D4168]">Revocation reason</span>
          <textarea
            id="revocation-reason"
            rows="3"
            maxLength={1000}
            value={reason}
            onChange={(event) => {
              setReason(event.target.value)
              setReasonError('')
            }}
            placeholder="Explain why this certificate is being revoked"
            className={`w-full rounded-2xl border bg-white/80 px-4 py-3 text-sm text-[#392B59] outline-none ${reasonError ? 'border-[#D94A85]' : 'border-white/90'}`}
          />
          {reasonError && <span className="mt-1.5 block text-xs font-semibold text-[#C52D70]">{reasonError}</span>}
        </label>
      </ConfirmationDialog>
    </div>
  )
}
