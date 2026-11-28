export const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })

export function date(value: string) {
  return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(value))
}

export function nights(checkIn: string, checkOut: string) {
  const start = new Date(checkIn).getTime()
  const end = new Date(checkOut).getTime()
  return Math.max(1, Math.round((end - start) / 86_400_000))
}

export function statusLabel(value: string) {
  return value.replace(/([a-z])([A-Z])/g, '$1 $2')
}
