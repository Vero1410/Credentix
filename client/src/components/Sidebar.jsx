import { LayoutDashboard, Award, PlusCircle, BadgeCheck, FileCheck2, LogOut, X } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import useAuth from '../hooks/useAuth'

const navigation = [
  { label: 'Overview', icon: LayoutDashboard, to: '/dashboard' },
  { label: 'Certificates', icon: Award, to: '/certificates' },
  { label: 'Create Certificate', icon: PlusCircle, to: '/certificates/create' },
  { label: 'Verification History', icon: BadgeCheck, to: '/verification-history' },
  { label: 'Document Verification', icon: FileCheck2, to: '/document-verification' },
]

export default function Sidebar({ open, onClose }) {
  const { logout } = useAuth()
  return (
    <>
      {open && <button type="button" aria-label="Close navigation" className="fixed inset-0 z-30 bg-[#392B59]/20 backdrop-blur-sm lg:hidden" onClick={onClose} />}
      <aside className={`sidebar-gradient fixed inset-y-0 left-0 z-40 flex w-[238px] flex-col px-4 py-5 text-white transition-transform duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-14 items-center justify-between px-2">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-2xl border border-white/50 bg-white/25 font-extrabold">C</div>
            <span className="brand-font text-lg font-extrabold tracking-[0.08em]">CREDENTIX</span>
          </div>
          <button type="button" onClick={onClose} className="rounded-xl p-2 lg:hidden" aria-label="Close sidebar"><X className="h-5 w-5" /></button>
        </div>
        <nav className="mt-8 flex flex-1 flex-col gap-2" aria-label="Main navigation">
          {navigation.map(({ label, icon: Icon, to }) => (
            <NavLink key={label} to={to} onClick={onClose} className={({ isActive }) => `flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold transition ${isActive ? 'bg-white/30 backdrop-blur-md' : 'text-white/80 hover:bg-white/15'}`}>
              <Icon className="h-[19px] w-[19px]" />{label}
            </NavLink>
          ))}
        </nav>
        <button type="button" onClick={logout} className="flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold text-white/85 hover:bg-white/15"><LogOut className="h-[19px] w-[19px]" />Sign out</button>
      </aside>
    </>
  )
}
