export default function Button({
  children,
  variant = 'primary',
  className = '',
  loading = false,
  type = 'button',
  ...props
}) {
  const styles = variant === 'secondary'
    ? 'border border-white/80 bg-white/70 text-[#5A39E0] shadow-sm hover:bg-white'
    : 'primary-gradient text-white shadow-[0_12px_28px_rgba(90,57,224,0.24)] hover:-translate-y-0.5'
  return (
    <button type={type} disabled={loading || props.disabled} className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-bold transition duration-200 disabled:cursor-not-allowed disabled:opacity-60 ${styles} ${className}`} {...props}>
      {loading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" />}
      {children}
    </button>
  )
}
