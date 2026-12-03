import { useState } from 'react'
import { Mail, LockKeyhole, ArrowRight } from 'lucide-react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import Button from '../components/Button'
import Input from '../components/Input'
import ErrorMessage from '../components/ErrorMessage'
import useAuth from '../hooks/useAuth'
import { getApiError } from '../services/api'

export default function Login() {
  const { login, loading, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [apiError, setApiError] = useState('')

  if (isAuthenticated) {
    return <Navigate to={location.state?.from?.pathname || '/dashboard'} replace />
  }

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value })

  const submit = async (event) => {
    event.preventDefault()
    const nextErrors = {}
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) nextErrors.email = 'Enter a valid email'
    if (!form.password) nextErrors.password = 'Password is required'
    setErrors(nextErrors)
    setApiError('')
    if (Object.keys(nextErrors).length) return
    try {
      await login({ email: form.email.trim().toLowerCase(), password: form.password })
      navigate(location.state?.from?.pathname || '/dashboard', { replace: true })
    } catch (error) {
      setApiError(getApiError(error, 'Unable to sign in'))
    }
  }

  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <div className="glass-card grid w-full max-w-[980px] overflow-hidden rounded-[32px] md:grid-cols-[0.82fr_1.18fr]">
        <section className="sidebar-gradient relative hidden min-h-[620px] flex-col justify-between p-10 text-white md:flex">
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-2xl border border-white/50 bg-white/25 font-extrabold">C</div>
            <span className="brand-font font-extrabold tracking-[0.09em]">CREDENTIX</span>
          </div>
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-white/75">Credential trust</p>
            <h1 className="mt-4 text-4xl font-extrabold leading-tight">Verify confidence.<br />Protect every credential.</h1>
          </div>
          <p className="text-sm leading-6 text-white/75">A secure organization workspace for creating and managing trusted certificates.</p>
        </section>
        <section className="flex min-h-[620px] flex-col justify-center px-6 py-10 sm:px-12">
          <div className="mx-auto w-full max-w-[420px]">
            <p className="brand-font text-sm font-bold text-[#6E3FE6]">Welcome back</p>
            <h1 className="mt-2 text-3xl font-extrabold text-[#392B59]">Sign in to your organization</h1>
            <p className="mt-3 text-sm text-[#817398]">Use your organization administrator account.</p>
            <form className="mt-8 space-y-5" onSubmit={submit} noValidate>
              <ErrorMessage message={apiError} />
              <Input id="login-email" label="Email address" name="email" type="email" icon={Mail} placeholder="admin@organization.com" value={form.email} onChange={update} error={errors.email} />
              <Input id="login-password" label="Password" name="password" type="password" icon={LockKeyhole} placeholder="Enter your password" value={form.password} onChange={update} error={errors.password} />
              <Button type="submit" loading={loading} className="w-full">Sign in <ArrowRight className="h-4 w-4" /></Button>
            </form>
            <p className="mt-7 text-center text-sm text-[#817398]">New organization? <Link to="/register" className="font-bold text-[#6E3FE6]">Create an account</Link></p>
          </div>
        </section>
      </div>
    </main>
  )
}
