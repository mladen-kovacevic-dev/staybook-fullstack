import type { LucideIcon } from 'lucide-react'

type Props = {
  label: string
  value: string
  icon: LucideIcon
  detail: string
}

export function StatCard({ label, value, icon: Icon, detail }: Props) {
  return (
    <div className="stat-card">
      <div className="stat-icon"><Icon size={20} /></div>
      <span>{label}</span>
      <strong>{value}</strong>
      <p>{detail}</p>
    </div>
  )
}
