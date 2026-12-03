import { useState } from 'react'
import { Building2, UserRound, Mail, LockKeyhole, ArrowRight } from 'lucide-react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import Button from '../components/Button'
import Input from '../components/Input'
import ErrorMessage from '../components/ErrorMessage'
import useAuth from '../hooks/useAuth'
import { getApiError } from '../services/api'

export default function Register() {
  const { register, loading, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ organizationName: '', adminName: '', email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [apiError, setApiError] = useState('')

  if (isAuthenticated) return <Navigate to="/dashboard" replace />

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value })

  const submit = async (event) => {
    event.preventDefault()
    const nextErrors = {}
    if (!form.organizationName.trim()) nextErrors.organizationName = 'Organization name is required'
    else if (form.organizationName.trim().length > 120) nextErrors.organizationName = 'Organization name is too long'
    if (!form.adminName.trim()) nextErrors.adminName = 'Admin name is required'
    else if (form.adminName.trim().length > 100) nextErrors.adminName = 'Admin name is too long'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) nextErrors.email = 'Enter a valid email'
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,128}$/.test(form.password)) nextErrors.password = 'Use 8+ characters with uppercase, lowercase and a number'
    setErrors(nextErrors)
    setApiError('')
    if (Object.keys(nextErrors).length) return
    try {
      await register({
        organizationName: form.organizationName.trim(),
        adminName: form.adminName.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
      })
      navigate('/dashboard', { replace: true })
    } catch (error) {
      setApiError(getApiError(error, 'Unable to create the organization'))
    }
  }

  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <div className="glass-card grid w-full max-w-[1060px] overflow-hidden rounded-[32px] md:grid-cols-[1fr_1.15fr]">
        <section className="flex min-h-[680px] flex-col justify-between p-8 text-[#392B59] sm:p-12">
          <div>
            <div className="flex items-center gap-3">
              <div className="primary-gradient grid h-11 w-11 place-items-center rounded-2xl font-extrabold text-white">C</div>
              <span className="brand-font font-extrabold tracking-[0.09em] text-[#5A39E0]">CREDENTIX</span>
            </div>
            <p className="mt-12 text-sm font-bold uppercase tracking-[0.18em] text-[#6E3FE6]">Organization setup</p>
            <h1 className="mt-3 text-4xl font-extrabold leading-tight">Create your credential workspace</h1>
            <p className="mt-4 max-w-md text-sm leading-7 text-[#817398]">Register your organization to issue, manage and verify trusted digital certificates.</p>
          </div>
          <div className="hidden rounded-[24px] border border-white/70 bg-white/50 p-5 md:block">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-2xl bg-[#E3FBFD] text-[#399AA8]"><Building2 className="h-5 w-5" /></div>
              <div><p className="text-sm font-bold">Organization-owned access</p><p className="mt-1 text-xs text-[#817398]">Secure certificate data isolated by account.</p></div>
            </div>
          </div>
        </section>
        <section className="bg-white/32 px-6 py-10 sm:px-12">
          <div className="mx-auto max-w-[440px]">
            <p className="brand-font text-sm font-bold text-[#6E3FE6]">New account</p>
            <h2 className="mt-2 text-3xl font-extrabold text-[#392B59]">Register organization</h2>
            <form className="mt-7 space-y-4" onSubmit={submit} noValidate>
              <ErrorMessage message={apiError} />
              <Input id="organization-name" label="Organization name" name="organizationName" icon={Building2} placeholder="Example University" value={form.organizationName} onChange={update} error={errors.organizationName} />
              <Input id="admin-name" label="Admin name" name="adminName" icon={UserRound} placeholder="Alex Morgan" value={form.adminName} onChange={update} error={errors.adminName} />
              <Input id="register-email" label="Email address" name="email" type="email" icon={Mail} placeholder="admin@organization.com" value={form.email} onChange={update} error={errors.email} />
              <Input id="register-password" label="Password" name="password" type="password" icon={LockKeyhole} placeholder="Create a strong password" value={form.password} onChange={update} error={errors.password} />
              <Button type="submit" loading={loading} className="mt-2 w-full">Create organization <ArrowRight className="h-4 w-4" /></Button>
            </form>
            <p className="mt-6 text-center text-sm text-[#817398]">Already registered? <Link to="/login" className="font-bold text-[#6E3FE6]">Sign in</Link></p>
          </div>
        </section>
      </div>
    </main>
  )
}
