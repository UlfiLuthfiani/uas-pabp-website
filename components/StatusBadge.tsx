interface StatusBadgeProps {
  status: 'pending' | 'proses' | 'selesai'
}

const statusConfig = {
  pending: { label: 'Menunggu', icon: '⏳', className: 'badge-pending' },
  proses: { label: 'Diproses', icon: '🔧', className: 'badge-proses' },
  selesai: { label: 'Selesai', icon: '✅', className: 'badge-selesai' },
}

export default function StatusBadge({ status }: StatusBadgeProps) {
  const config = statusConfig[status]
  return (
    <span className={config.className}>
      {config.icon} {config.label}
    </span>
  )
}
