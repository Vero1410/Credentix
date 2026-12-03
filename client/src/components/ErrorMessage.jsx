import { AlertCircle } from 'lucide-react'
export default function ErrorMessage({ message }) {
  if (!message) return null
  return (
    <div role="alert" className="flex items-start gap-2 rounded-2xl border border-[#E9A7C5]/50 bg-[#FFF4FA] px-4 py-3 text-sm font-medium text-[#A42B63]">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{message}</span>
    </div>
  )
}
