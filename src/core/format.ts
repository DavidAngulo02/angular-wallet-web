import type { PaymentMethod, WalletSettings } from '../types/wallet'

const MXN_FORMATTER = new Intl.NumberFormat('es-MX', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const COMPACT_FORMATTER = new Intl.NumberFormat('es-MX', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

export function formatMoney(amount: number, masked = false): string {
  if (masked) return '$ ••••'
  const safe = Number.isFinite(amount) ? amount : 0
  const sign = safe < 0 ? '-' : ''
  return `${sign}$${MXN_FORMATTER.format(Math.abs(safe))}`
}

export function formatMoneyCompact(amount: number, masked = false): string {
  if (masked) return '$•••'
  const safe = Number.isFinite(amount) ? amount : 0
  const sign = safe < 0 ? '-' : ''
  return `${sign}$${COMPACT_FORMATTER.format(Math.abs(safe))}`
}

export function formatDecimalInput(value: number): string {
  if (!Number.isFinite(value) || value === 0) return ''
  return Number(value.toFixed(2)).toString()
}

export function parseMoneyInput(raw: string): number | null {
  const cleaned = raw.trim().replace(/\$/g, '').replace(/\s+/g, '').replace(/,/g, '')
  if (!cleaned) return null
  const num = Number(cleaned)
  if (!Number.isFinite(num)) return null
  return num
}

export function isCardMethod(method: PaymentMethod): boolean {
  return method === 'DEBITO' || method === 'CREDITO' || method === 'TRANSFERENCIA' || method === 'VALES'
}

export function activeKooxFare(settings: WalletSettings): number {
  return settings.kooxUsePreferential ? settings.kooxPreferentialFare : settings.kooxGeneralFare
}

export function totalAvailableBalance(settings: WalletSettings): number {
  return settings.cardBalance + settings.cashBalance
}

export function currentYearMonth(ms = Date.now()): string {
  const d = new Date(ms)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function monthStartMs(ms = Date.now()): number {
  const d = new Date(ms)
  return new Date(d.getFullYear(), d.getMonth(), 1, 0, 0, 0, 0).getTime()
}

export function monthEndMs(ms = Date.now()): number {
  const d = new Date(ms)
  return new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999).getTime()
}

export function daysRemainingInMonth(ms = Date.now()): number {
  const d = new Date(ms)
  const totalDays = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
  return Math.max(1, totalDays - d.getDate() + 1)
}

export function formatShortDate(ms: number): string {
  if (!ms) return '—'
  return new Intl.DateTimeFormat('es-MX', { day: '2-digit', month: 'short' }).format(new Date(ms))
}

export function formatDate(ms: number): string {
  if (!ms) return '—'
  return new Intl.DateTimeFormat('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(ms))
}

export function formatDateTime(ms: number): string {
  if (!ms) return '—'
  return new Intl.DateTimeFormat('es-MX', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ms))
}

export function toDateInputValue(ms = Date.now()): string {
  const d = new Date(ms)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function toDateTimeInputValue(ms = Date.now()): string {
  const d = new Date(ms)
  return `${toDateInputValue(ms)}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export function fromDateInputValue(str: string, endOfDay = false): number | null {
  if (!str) return null
  const [y, m, d] = str.split('-').map(Number)
  if (!y || !m || !d) return null
  return endOfDay
    ? new Date(y, m - 1, d, 23, 59, 59, 999).getTime()
    : new Date(y, m - 1, d, 0, 0, 0, 0).getTime()
}

export function initialsFromName(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[1][0]).toUpperCase()
}

export function hexLongToCss(value: unknown, fallback = '#5362FF'): string {
  if (typeof value === 'string') {
    return value.startsWith('#') ? value : fallback
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    // Convert Android ARGB Long (0xFF5362FF) to CSS #5362FF
    const rgb = (Math.trunc(value) & 0x00ffffff) >>> 0
    return `#${rgb.toString(16).padStart(6, '0').toUpperCase()}`
  }
  return fallback
}

export function cssHexToAndroidLong(hex: string): number {
  const cleaned = hex.replace('#', '').trim()
  const rgb = Number.parseInt(cleaned.length === 6 ? cleaned : '5362FF', 16)
  return Number.isFinite(rgb) ? (0xff000000 + (rgb & 0xffffff)) : 0xff5362ff
}

export function nextId(items: { id: number }[]): number {
  let max = 0
  for (const it of items) {
    if (it.id > max) max = it.id
  }
  return max + 1
}
