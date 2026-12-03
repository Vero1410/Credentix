import { Award, BadgeCheck, Ban, Plus, RefreshCw } from 'lucide-react'
import DashboardCard from '../components/DashboardCard'
import Loader from '../components/Loader'
import ErrorMessage from '../components/ErrorMessage'
import StatusBadge from '../components/StatusBadge'
import Button from '../components/Button'
import useAuth from '../hooks/useAuth'
import useCertificates from '../hooks/useCertificates'
import { Link } from 'react-router-dom'

export default function Dashboard() {
  const { organization } = useAuth()
  const { certificates, loading, error, reload } = useCertificates()

  const activeCount = certificates.filter((certificate) => !certificate.revokedAt).length
  const revokedCount = certificates.filter((certificate) => certificate.revokedAt).length

  return (
    <div className="mx-auto max-w-[1380px]">
      <section className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-bold text-[#6E3FE6]">Organization workspace</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#392B59] sm:text-4xl">
            Welcome back, {organization?.adminName?.split(' ')[0] || 'Admin'}
          </h1>
          <p className="mt-2 text-sm text-[#817398]">{organization?.name}</p>
        </div>
        <Button onClick={reload} variant="secondary" loading={loading}>
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      </section>

      <ErrorMessage message={error} />

      <section className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardCard title="Total certificates" value={loading ? '—' : certificates.length} icon={Award} accent="cyan" />
        <DashboardCard title="Active certificates" value={loading ? '—' : activeCount} icon={BadgeCheck} accent="lavender" />
        <DashboardCard title="Revoked certificates" value={loading ? '—' : revokedCount} icon={Ban} accent="magenta" />
        <DashboardCard title="Organization" value={organization?.name || '—'} icon={Plus} accent="purple">
          <p className="mt-3 truncate text-xs font-semibold text-[#817398]">{organization?.email}</p>
        </DashboardCard>
      </section>

      <section className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div id="recent-activity" className="glass-card min-h-[300px] rounded-[24px] p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-extrabold text-[#392B59]">Recent certificate activity</h2>
              <p className="mt-1 text-sm text-[#817398]">Latest certificates from your organization</p>
            </div>
            <StatusBadge status={loading ? 'LOADING' : 'ACTIVE'} />
          </div>

          {loading ? (
            <Loader label="Loading certificates..." />
          ) : certificates.length === 0 ? (
            <div className="mt-8 rounded-[20px] border border-dashed border-[#C596E5]/50 bg-white/35 px-5 py-10 text-center">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#E3FBFD] text-[#399AA8]">
                <Award className="h-5 w-5" />
              </div>
              <p className="mt-4 font-bold text-[#392B59]">No certificates yet</p>
              <p className="mt-1 text-sm text-[#817398]">Your organization certificate activity will appear here.</p>
            </div>
          ) : (
            <div className="mt-5 divide-y divide-[#C596E5]/15">
              {certificates.slice(0, 6).map((certificate) => (
                <article key={certificate.id} className="flex items-center justify-between gap-3 py-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#392B59]">{certificate.recipientName}</p>
                    <p className="mt-1 truncate text-xs text-[#817398]">{certificate.courseName}</p>
                  </div>
                  <StatusBadge status={certificate.revokedAt ? 'REVOKED' : 'VALID'} />
                </article>
              ))}
            </div>
          )}
        </div>

        <aside className="glass-card rounded-[24px] p-5 sm:p-6">
          <h2 className="text-lg font-extrabold text-[#392B59]">Quick actions</h2>
          <p className="mt-1 text-sm text-[#817398]">Workspace utilities</p>
          <div className="mt-5 space-y-3">
            <Button variant="secondary" className="w-full" onClick={reload}>
              <RefreshCw className="h-4 w-4" />
              Refresh activity
            </Button>
            <Link to="/certificates/create" className="block">
              <Button className="w-full">
                <Award className="h-4 w-4" />
                Create certificate
              </Button>
            </Link>
          </div>
        </aside>
      </section>
    </div>
  )
}
