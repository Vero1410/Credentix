import { Bell, Menu, Search } from 'lucide-react'
import useAuth from '../hooks/useAuth'

export default function TopNavbar({ onMenu }) {
  const { organization } = useAuth()
  const initials = organization?.adminName?.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'CX'
  return (
    <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-white/50 bg-[#DDE3F1]/75 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onMenu} className="grid h-10 w-10 place-items-center rounded-2xl bg-white/70 text-[#5A39E0] lg:hidden" aria-label="Open navigation"><Menu className="h-5 w-5" /></button>
        <div className="hidden items-center gap-2 rounded-2xl border border-white/70 bg-white/55 px-4 py-2.5 text-sm text-[#817398] md:flex"><Search className="h-4 w-4" /><span>Search certificates</span></div>
      </div>
      <div className="flex items-center gap-3">
        <button type="button" aria-label="Notifications" className="grid h-10 w-10 place-items-center rounded-2xl border border-white/70 bg-white/60 text-[#716581]"><Bell className="h-5 w-5" /></button>
        <div className="flex items-center gap-3 rounded-2xl border border-white/70 bg-white/55 p-1.5 pr-3">
          <div className="primary-gradient grid h-9 w-9 place-items-center rounded-xl text-xs font-extrabold text-white">{initials}</div>
          <div className="hidden leading-tight sm:block">
            <p className="max-w-36 truncate text-sm font-bold text-[#392B59]">{organization?.adminName || 'Organization admin'}</p>
            <p className="max-w-36 truncate text-xs text-[#817398]">{organization?.name}</p>
          </div>
        </div>
      </div>
    </header>
  )
}
