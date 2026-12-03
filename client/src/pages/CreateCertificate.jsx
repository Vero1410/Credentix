import { useState } from 'react'
import { ArrowLeft, Award, CheckCircle2 } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import api, { getApiError } from '../services/api'
import Button from '../components/Button'
import Input from '../components/Input'
import ErrorMessage from '../components/ErrorMessage'

export default function CreateCertificate() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    recipientName: '',
    recipientEmail: '',
    courseName: '',
    issuedAt: '',
    description: '',
  })
  const [errors, setErrors] = useState({})
  const [apiError, setApiError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState('')

  const update = (event) => {
    setForm({ ...form, [event.target.name]: event.target.value })
    setErrors({ ...errors, [event.target.name]: undefined })
  }

  const submit = async (event) => {
    event.preventDefault()
    if (submitting) return

    const nextErrors = {}
    if (!form.recipientName.trim()) nextErrors.recipientName = 'Recipient name is required'
    else if (form.recipientName.trim().length > 100) nextErrors.recipientName = 'Recipient name is too long'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.recipientEmail)) nextErrors.recipientEmail = 'Enter a valid recipient email'
    if (!form.courseName.trim()) nextErrors.courseName = 'Course/program name is required'
    else if (form.courseName.trim().length > 200) nextErrors.courseName = 'Course/program name is too long'
    if (!form.issuedAt) nextErrors.issuedAt = 'Issue date is required'
    else if (Number.isNaN(new Date(`${form.issuedAt}T00:00:00`).getTime())) nextErrors.issuedAt = 'Enter a valid issue date'
    if (form.description.length > 1000) nextErrors.description = 'Description is too long'
    setErrors(nextErrors)
    setApiError('')
    setSuccess('')
    if (Object.keys(nextErrors).length) return

    setSubmitting(true)
    try {
      const response = await api.post('/certificates', {
        recipientName: form.recipientName.trim(),
        recipientEmail: form.recipientEmail.trim().toLowerCase(),
        courseName: form.courseName.trim(),
        issuedAt: form.issuedAt,
        description: form.description.trim() || undefined,
      })
      setSuccess('Certificate created successfully')
      const certificateId = response.data.certificate.certificateId
      window.setTimeout(() => navigate(`/certificates/${encodeURIComponent(certificateId)}`), 500)
    } catch (error) {
      setApiError(getApiError(error, 'Unable to create certificate'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-[980px]">
      <Link to="/certificates" className="mb-5 inline-flex items-center gap-2 text-sm font-bold text-[#6E3FE6]"><ArrowLeft className="h-4 w-4" />Back to certificates</Link>
      <section className="glass-card rounded-[28px] p-5 sm:p-8">
        <div className="flex items-start gap-4 border-b border-[#C596E5]/20 pb-6">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#ECE8FB] text-[#6E3FE6]"><Award className="h-5 w-5" /></div>
          <div>
            <p className="text-sm font-bold text-[#6E3FE6]">New credential</p>
            <h1 className="mt-1 text-3xl font-extrabold text-[#392B59]">Create certificate</h1>
            <p className="mt-2 text-sm text-[#817398]">Certificate details will be hashed and issued by your organization.</p>
          </div>
        </div>

        <form className="mt-6 grid gap-5 md:grid-cols-2" onSubmit={submit} noValidate>
          <div className="md:col-span-2"><ErrorMessage message={apiError} /></div>
          {success && (
            <div role="status" className="md:col-span-2 flex items-center gap-2 rounded-2xl border border-[#63F4FD]/50 bg-[#E8FBFD] px-4 py-3 text-sm font-bold text-[#397F87]">
              <CheckCircle2 className="h-4 w-4" />{success}
            </div>
          )}
          <Input id="recipient-name" label="Recipient name" name="recipientName" value={form.recipientName} onChange={update} error={errors.recipientName} placeholder="Recipient full name" />
          <Input id="recipient-email" label="Recipient email" name="recipientEmail" type="email" value={form.recipientEmail} onChange={update} error={errors.recipientEmail} placeholder="recipient@example.com" />
          <Input id="course-name" label="Course/program name" name="courseName" value={form.courseName} onChange={update} error={errors.courseName} placeholder="Advanced Certificate Program" />
          <Input id="issued-at" label="Issue date" name="issuedAt" type="date" value={form.issuedAt} onChange={update} error={errors.issuedAt} />
          <label className="block md:col-span-2" htmlFor="certificate-description">
            <span className="mb-2 block text-sm font-semibold text-[#4D4168]">Description <span className="font-normal text-[#817398]">(optional)</span></span>
            <textarea
              id="certificate-description"
              name="description"
              rows="4"
              value={form.description}
              onChange={update}
              maxLength={1000}
              placeholder="Add an optional certificate description"
              className={`w-full rounded-2xl border bg-white/80 px-4 py-3 text-sm text-[#392B59] outline-none transition placeholder:text-[#A79DAF] focus:border-[#8E63EC] focus:ring-4 focus:ring-[#C596E5]/20 ${errors.description ? 'border-[#D94A85]' : 'border-white/90'}`}
            />
            {errors.description && <span className="mt-1.5 block text-xs font-semibold text-[#C52D70]">{errors.description}</span>}
          </label>
          <div className="md:col-span-2 flex justify-end gap-3 pt-2">
            <Link to="/certificates"><Button variant="secondary" type="button">Cancel</Button></Link>
            <Button type="submit" loading={submitting}>Create certificate</Button>
          </div>
        </form>
      </section>
    </div>
  )
}
