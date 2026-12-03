export default function DashboardCard({ title, value, icon: Icon, accent = 'cyan', children }) {
  const accents = {
    cyan: 'bg-[#E3FBFD] text-[#399AA8]',
    lavender: 'bg-[#F1E8F8] text-[#8060AC]',
    purple: 'bg-[#ECE8FB] text-[#6E3FE6]',
    magenta: 'bg-[#F9E5F7] text-[#B91CE6]',
  }
  return (
    <section className="glass-card rounded-[24px] p-5 transition duration-300 hover:-translate-y-1">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-semibold text-[#817398]">{title}</p>
          {value !== undefined && <p className="mt-2 truncate text-3xl font-extrabold tracking-tight text-[#392B59]">{value}</p>}
        </div>
        {Icon && <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${accents[accent]}`}><Icon className="h-5 w-5" /></div>}
      </div>
      {children}
    </section>
  )
}
