import { useRef, useState } from 'react'
import { CheckCircle2, FileCheck2, FileText, Image, ShieldCheck, UploadCloud, X } from 'lucide-react'
import Button from '../components/Button'
import ErrorMessage from '../components/ErrorMessage'
import api, { getApiError } from '../services/api'

const MAX_FILE_SIZE = 10 * 1024 * 1024
const ALLOWED_EXTENSIONS = new Set(['pdf', 'png', 'jpg', 'jpeg'])
const ALLOWED_MIME_TYPES = new Set(['application/pdf', 'image/png', 'image/jpeg'])

function formatFileSize(size) {
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / (1024 * 1024)).toFixed(2)} MB`
}

function formatFileType(file) {
  const extension = file.name.split('.').pop()?.toUpperCase()
  return extension === 'JPG' ? 'JPEG image' : `${extension || 'Document'} file`
}

export default function DocumentVerification() {
  const fileInput = useRef(null)
  const [file, setFile] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [dragging, setDragging] = useState(false)

  const selectFile = (candidate) => {
    if (!candidate) return
    setError('')
    setSuccess('')
    setProgress(0)

    const extension = candidate.name.split('.').pop()?.toLowerCase()
    if (!ALLOWED_EXTENSIONS.has(extension) || (candidate.type && !ALLOWED_MIME_TYPES.has(candidate.type))) {
      setFile(null)
      setError('Choose a PDF, PNG, JPG, or JPEG document.')
      return
    }
    if (candidate.size === 0) {
      setFile(null)
      setError('This file is empty. Choose a valid document.')
      return
    }
    if (candidate.size > MAX_FILE_SIZE) {
      setFile(null)
      setError('The file is too large. Maximum size is 10 MB.')
      return
    }
    setFile(candidate)
  }

  const handleFileInput = (event) => {
    selectFile(event.target.files?.[0])
    event.target.value = ''
  }

  const handleDrop = (event) => {
    event.preventDefault()
    setDragging(false)
    selectFile(event.dataTransfer.files?.[0])
  }

  const removeFile = () => {
    setFile(null)
    setError('')
    setSuccess('')
    setProgress(0)
  }

  const uploadFile = async () => {
    if (!file || uploading) return
    setUploading(true)
    setError('')
    setSuccess('')
    setProgress(0)

    const body = new FormData()
    body.append('document', file)
    try {
      const response = await api.post('/documents', body, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 120000,
        onUploadProgress: (event) => {
          if (event.total) setProgress(Math.round((event.loaded / event.total) * 100))
        },
      })
      setProgress(100)
      setSuccess(response.data.message || 'Document received and is awaiting analysis.')
    } catch (uploadError) {
      setError(getApiError(uploadError, 'Unable to upload this document. Please try again.'))
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="mx-auto max-w-[1080px]">
      <section className="mb-6">
        <p className="text-sm font-bold text-[#6E3FE6]">Document workspace</p>
        <h1 className="mt-1 text-3xl font-extrabold text-[#392B59] sm:text-4xl">Document Verification</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#817398]">
          Upload a certificate document securely. It will be prepared for future analysis; OCR and authenticity verification are not available yet.
        </p>
      </section>

      <section className="glass-card rounded-[28px] p-5 sm:p-8">
        <div className="mb-6 flex items-start gap-4 border-b border-[#C596E5]/20 pb-6">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#ECE8FB] text-[#6E3FE6]">
            <FileCheck2 className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-[#392B59]">Upload a certificate</h2>
            <p className="mt-1 text-sm text-[#817398]">PDF, PNG, JPG, or JPEG · Maximum file size 10 MB</p>
          </div>
        </div>

        <ErrorMessage message={error} />
        {success && (
          <div role="status" className="mb-5 flex items-start gap-3 rounded-2xl border border-[#63F4FD]/50 bg-[#E8FBFD] px-4 py-3 text-sm font-semibold text-[#397F87]">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <input
          ref={fileInput}
          type="file"
          accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
          className="sr-only"
          aria-label="Choose a certificate document"
          onChange={handleFileInput}
          disabled={uploading}
        />

        {!file ? (
          <div
            onDragEnter={(event) => { event.preventDefault(); setDragging(true) }}
            onDragOver={(event) => event.preventDefault()}
            onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false) }}
            onDrop={handleDrop}
            className={`rounded-[24px] border-2 border-dashed px-5 py-12 text-center transition sm:py-16 ${dragging ? 'border-[#6E3FE6] bg-[#ECE8FB]/70' : 'border-[#C596E5]/50 bg-white/35'}`}
          >
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-[22px] bg-[#ECE8FB] text-[#6E3FE6]">
              <UploadCloud className="h-8 w-8" />
            </div>
            <h3 className="mt-5 text-lg font-extrabold text-[#392B59]">Drag and drop your document here</h3>
            <p className="mt-2 text-sm text-[#817398]">or choose a file from your device</p>
            <Button className="mt-5" onClick={() => fileInput.current?.click()}>
              Browse files
            </Button>
            <p className="mt-4 text-xs text-[#817398]">PDF, PNG, JPG, JPEG · Up to 10 MB</p>
          </div>
        ) : (
          <div className="rounded-[24px] border border-[#C596E5]/35 bg-white/55 p-4 sm:p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#ECE8FB] text-[#6E3FE6]">
                {file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
                  ? <FileText className="h-6 w-6" />
                  : <Image className="h-6 w-6" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold text-[#392B59]" title={file.name}>{file.name}</p>
                <p className="mt-1 text-xs text-[#817398]">{formatFileType(file)} · {formatFileSize(file.size)}</p>
                {uploading && (
                  <div className="mt-3" aria-label={`Upload progress: ${progress}%`}>
                    <div className="h-2 overflow-hidden rounded-full bg-[#ECE8FB]">
                      <div className="h-full rounded-full primary-gradient transition-[width]" style={{ width: `${progress}%` }} />
                    </div>
                    <p className="mt-1 text-xs font-semibold text-[#716581]">Uploading… {progress}%</p>
                  </div>
                )}
              </div>
              {!success && (
                <div className="flex shrink-0 gap-2">
                  <Button variant="secondary" onClick={() => fileInput.current?.click()} disabled={uploading}>
                    Replace file
                  </Button>
                  <button
                    type="button"
                    onClick={removeFile}
                    disabled={uploading}
                    aria-label="Remove selected file"
                    className="grid h-11 w-11 place-items-center rounded-2xl border border-white/80 bg-white/70 text-[#716581] transition hover:bg-white disabled:opacity-50"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              )}
            </div>
            {success && (
              <p className="mt-4 flex items-center gap-2 text-xs font-bold text-[#397F87]">
                <CheckCircle2 className="h-4 w-4" />Received · Awaiting analysis
              </p>
            )}
          </div>
        )}

        {file && !success && (
          <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-center gap-2 text-xs leading-5 text-[#817398]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#6E3FE6]" />
              Files are checked before upload and stored privately for your organization.
            </p>
            <Button onClick={uploadFile} loading={uploading} disabled={uploading}>
              {uploading ? 'Uploading document' : 'Upload document'}
            </Button>
          </div>
        )}
        {file && success && (
          <div className="mt-5 flex justify-end">
            <Button variant="secondary" onClick={() => fileInput.current?.click()}>
              Upload another document
            </Button>
          </div>
        )}
      </section>
    </div>
  )
}
