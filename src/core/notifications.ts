import type { ScheduledPayment } from '../types/wallet'
import { APP_CONFIG } from './config'
import { formatDateTime, formatMoney } from './format'

export function isWebNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (!isWebNotificationSupported()) return 'unsupported'
  return Notification.permission
}

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!isWebNotificationSupported()) return 'unsupported'
  try {
    return await Notification.requestPermission()
  } catch {
    return Notification.permission
  }
}

function readNotifiedMap(): Record<string, string> {
  try {
    const raw = localStorage.getItem(APP_CONFIG.storageKeys.notifiedPayments)
    return raw ? (JSON.parse(raw) as Record<string, string>) : {}
  } catch {
    return {}
  }
}

function writeNotifiedMap(map: Record<string, string>): void {
  try {
    localStorage.setItem(APP_CONFIG.storageKeys.notifiedPayments, JSON.stringify(map))
  } catch {
    // Ignore quota errors
  }
}

export function getDueScheduledPayments(
  payments: ScheduledPayment[],
  nowMs = Date.now()
): ScheduledPayment[] {
  return payments
    .filter((p) => {
      if (p.status !== 'PENDIENTE' || !p.notifActive) return false
      const effectiveDue = p.snoozeUntilMs > 0 ? p.snoozeUntilMs : p.dueTimestamp
      return effectiveDue <= nowMs
    })
    .sort((a, b) => a.dueTimestamp - b.dueTimestamp)
}

export async function notifyDuePayments(payments: ScheduledPayment[], masked = false): Promise<void> {
  if (!isWebNotificationSupported() || Notification.permission !== 'granted') return
  const due = getDueScheduledPayments(payments)
  if (due.length === 0) return

  const todayKey = new Date().toISOString().slice(0, 10)
  const notified = readNotifiedMap()
  let changed = false

  for (const p of due) {
    const key = `${p.id}`
    if (notified[key] === todayKey) continue
    notified[key] = todayKey
    changed = true

    const title = `Pago: ${p.title} · ${formatMoney(p.amount, masked)}`
    const body = p.payee
      ? `Pagar a: ${p.payee} · ${formatDateTime(p.dueTimestamp)}`
      : p.description || `Programado: ${formatDateTime(p.dueTimestamp)}`

    try {
      const reg = await navigator.serviceWorker?.getRegistration()
      if (reg) {
        await reg.showNotification(title, {
          body,
          icon: '/icon-192.png',
          badge: '/icon-192.png',
          tag: `awp-payment-${p.id}`,
          requireInteraction: p.persistent,
        })
      } else {
        new Notification(title, { body, icon: '/icon-192.png', requireInteraction: p.persistent })
      }
    } catch {
      // Fallback silently; in-app persistent banner still guarantees visibility
    }
  }
  if (changed) writeNotifiedMap(notified)
}

export function clearPaymentNotificationMark(paymentId: number): void {
  const map = readNotifiedMap()
  if (map[String(paymentId)]) {
    delete map[String(paymentId)]
    writeNotifiedMap(map)
  }
}

export function computeNextDueMs(payment: ScheduledPayment): number {
  const d = new Date(payment.dueTimestamp)
  switch (payment.recurrence) {
    case 'SEMANAL':
      d.setDate(d.getDate() + 7)
      return d.getTime()
    case 'QUINCENAL':
      d.setDate(d.getDate() + 14)
      return d.getTime()
    case 'MENSUAL':
      d.setMonth(d.getMonth() + 1)
      return d.getTime()
    default:
      return payment.dueTimestamp
  }
}
