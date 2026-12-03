export default function ConfirmationDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  onConfirm,
  onCancel,
  children,
  confirming = false,
}) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[#392B59]/20 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
      <div className="glass-card w-full max-w-md rounded-[28px] p-6">
        <h2 className="text-xl font-bold text-[#392B59]">{title}</h2>
        {message && <p className="mt-2 text-sm leading-6 text-[#817398]">{message}</p>}
        {children}
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={onCancel} disabled={confirming} className="rounded-2xl px-4 py-2.5 text-sm font-bold text-[#716581] disabled:opacity-50">Cancel</button>
          <button type="button" onClick={onConfirm} disabled={confirming} className="primary-gradient rounded-2xl px-4 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-60">{confirmLabel}</button>
        </div>
      </div>
    </div>
  )
}
