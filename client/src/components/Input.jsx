export default function Input({ label, error, className = '', id, icon: Icon, ...props }) {
  return (
    <label className={`block ${className}`} htmlFor={id}>
      {label && <span className="mb-2 block text-sm font-semibold text-[#4D4168]">{label}</span>}
      <span className="relative block">
        {Icon && <Icon className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#817398]" />}
        <input id={id} className={`h-12 w-full rounded-2xl border bg-white/80 px-4 text-sm text-[#392B59] outline-none transition placeholder:text-[#A79DAF] focus:border-[#8E63EC] focus:ring-4 focus:ring-[#C596E5]/20 ${Icon ? 'pl-11' : ''} ${error ? 'border-[#D94A85]' : 'border-white/90'}`} {...props} />
      </span>
      {error && <span className="mt-1.5 block text-xs font-semibold text-[#C52D70]">{error}</span>}
    </label>
  )
}
