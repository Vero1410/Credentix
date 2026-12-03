export default function Loader({ label = 'Loading...' }) {
  return (
    <div className="flex items-center justify-center gap-3 py-10 text-sm font-semibold text-[#716581]">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#C596E5] border-r-transparent" />
      {label}
    </div>
  )
}
