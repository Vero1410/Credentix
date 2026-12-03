export default function StatusBadge({ status = 'ACTIVE' }) {
  const normalized = String(status).toUpperCase()
  const styles = normalized === 'REVOKED'
    ? 'bg-[#FCE4EF] text-[#B91CE6]'
    : normalized === 'INVALID'
      ? 'bg-[#FFF0D9] text-[#A96A12]'
      : 'bg-[#DCF8FB] text-[#3A9AA8]'
  return <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${styles}`}>{normalized}</span>
}
