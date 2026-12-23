import type {
  AlertItem,
  BarSlice,
  ChartPoint,
  SearchFilter,
  TimeRange,
  UnifiedEntry,
  WalletData,
} from '../types/wallet'
import {
  APP_CONFIG,
  GENERAL_CATEGORIES,
  PAYMENT_METHOD_LABELS,
  TRANSFER_KIND_META,
  TRANSPORT_MODES,
  WALLET_MODULE_META,
} from './config'
import {
  activeKooxFare,
  currentYearMonth,
  daysRemainingInMonth,
  formatMoney,
  monthStartMs,
} from './format'
import { getDueScheduledPayments } from './notifications'

export function buildUnifiedEntries(data: WalletData): UnifiedEntry[] {
  const entries: UnifiedEntry[] = []

  for (const g of data.generalExpenses) {
    const catMeta = GENERAL_CATEGORIES[g.category]
    entries.push({
      uid: `gen_${g.id}`,
      sourceId: g.id,
      module: 'GENERAL',
      subCategory: catMeta.label,
      title: g.merchant || catMeta.label,
      subtitle: g.note || PAYMENT_METHOD_LABELS[g.paymentMethod],
      timestamp: g.timestamp,
      amount: g.amount,
      isIncome: false,
      paymentMethod: g.paymentMethod,
      personOrPile: '',
      placeOrRoute: g.merchant,
      tags: g.tags,
      countsAsExpense: true,
      accentColor: catMeta.color,
    })
  }

  for (const t of data.trips) {
    const modeMeta = TRANSPORT_MODES[t.mode]
    const isRecharge = t.type === 'RECHARGE'
    const isAdjust = t.type === 'ADJUST'
    entries.push({
      uid: `trp_${t.id}`,
      sourceId: t.id,
      module: 'TRANSPORTE',
      subCategory: isRecharge ? 'Recarga' : isAdjust ? 'Ajuste' : modeMeta.label,
      title: isRecharge
        ? `Recarga Ko'ox${t.rechargePlace ? ` · ${t.rechargePlace}` : ''}`
        : isAdjust
          ? 'Ajuste saldo Ko\'ox'
          : t.routeName || modeMeta.label,
      subtitle: t.isFreeTransfer
        ? 'Transbordo gratis (90 min)'
        : t.note || PAYMENT_METHOD_LABELS[t.paymentMethod],
      timestamp: t.timestamp,
      amount: Math.abs(t.amount),
      isIncome: isRecharge,
      paymentMethod: t.paymentMethod,
      personOrPile: '',
      placeOrRoute: t.routeName || t.rechargePlace,
      tags: t.isFreeTransfer ? ['transbordo'] : t.mode.startsWith('KOOX') ? ['koox'] : [],
      countsAsExpense: t.type === 'RIDE' && !t.isFreeTransfer && t.paymentMethod !== 'KOOX',
      accentColor: modeMeta.color,
    })
  }

  for (const p of data.medicinePurchases) {
    entries.push({
      uid: `med_${p.id}`,
      sourceId: p.id,
      module: 'MEDICINAS',
      subCategory: 'Medicina',
      title: p.medicineName || 'Medicina',
      subtitle: `${p.pharmacy || 'Farmacia'}${p.note ? ` · ${p.note}` : ''}`,
      timestamp: p.timestamp,
      amount: p.totalPrice,
      isIncome: false,
      paymentMethod: p.paymentMethod,
      personOrPile: '',
      placeOrRoute: p.pharmacy,
      tags: ['medicina', 'farmacia'],
      countsAsExpense: p.paymentMethod !== 'KOOX',
      accentColor: APP_CONFIG.palette.cyan,
    })
  }

  for (const o of data.laundryOrders) {
    const pieces = o.items.reduce((acc, i) => acc + i.qtySent, 0)
    const piles = Array.from(new Set(o.items.map((i) => i.pileName).filter(Boolean))).join(', ')
    entries.push({
      uid: `lau_${o.id}`,
      sourceId: o.id,
      module: 'LAVANDERIA',
      subCategory: 'Lavandería',
      title: `Lavandería (${pieces} pzas)`,
      subtitle: [piles, o.note].filter(Boolean).join(' · ') || PAYMENT_METHOD_LABELS[o.paymentMethod],
      timestamp: o.timestamp,
      amount: o.totalCost,
      isIncome: false,
      paymentMethod: o.paymentMethod,
      personOrPile: piles,
      placeOrRoute: 'Lavandería',
      tags: ['lavanderia'],
      countsAsExpense: o.paymentMethod !== 'KOOX',
      accentColor: APP_CONFIG.palette.yellow,
    })
  }

  const fixedMap = new Map(data.fixedExpenses.map((f) => [f.id, f]))
  for (const fp of data.fixedPayments) {
    const def = fixedMap.get(fp.fixedId)
    entries.push({
      uid: `fix_${fp.id}`,
      sourceId: fp.id,
      module: 'FIJOS',
      subCategory: def?.categoryLabel || 'Gasto fijo',
      title: def?.name || 'Gasto fijo',
      subtitle: fp.note || `Mes ${fp.yearMonth}`,
      timestamp: fp.timestamp,
      amount: fp.amount,
      isIncome: false,
      paymentMethod: fp.paymentMethod,
      personOrPile: '',
      placeOrRoute: def?.categoryLabel || '',
      tags: ['fijo'],
      countsAsExpense: fp.paymentMethod !== 'KOOX',
      accentColor: APP_CONFIG.palette.green,
    })
  }

  for (const tr of data.transfers) {
    const meta = TRANSFER_KIND_META[tr.kind]
    const counts =
      meta.countsAsExpense || (data.settings.includeLoansInTotals && tr.kind === 'PRESTAMO_DADO')
    entries.push({
      uid: `trf_${tr.id}`,
      sourceId: tr.id,
      module: 'TRANSFERENCIAS',
      subCategory: meta.label,
      title: tr.contactName || 'Contacto',
      subtitle: tr.note || meta.label,
      timestamp: tr.timestamp,
      amount: tr.amount + tr.fee,
      isIncome: tr.kind === 'PRESTAMO_RECIBIDO',
      paymentMethod: tr.paymentMethod,
      personOrPile: tr.contactName,
      placeOrRoute: tr.sharedCategory,
      tags: ['transferencia'],
      countsAsExpense: counts && tr.paymentMethod !== 'KOOX',
      accentColor: meta.color,
    })
  }

  for (const inc of data.incomes) {
    entries.push({
      uid: `inc_${inc.id}`,
      sourceId: inc.id,
      module: 'GENERAL',
      subCategory: 'Ingreso',
      title: inc.source || 'Ingreso',
      subtitle: inc.note || PAYMENT_METHOD_LABELS[inc.paymentMethod],
      timestamp: inc.timestamp,
      amount: inc.amount,
      isIncome: true,
      paymentMethod: inc.paymentMethod,
      personOrPile: '',
      placeOrRoute: inc.source,
      tags: ['ingreso'],
      countsAsExpense: false,
      accentColor: APP_CONFIG.palette.green,
    })
  }

  return entries.sort((a, b) => b.timestamp - a.timestamp)
}

export function rangeStartMs(range: TimeRange, nowMs = Date.now()): number {
  if (range === 'TODO') return 0
  if (range === 'MES') return monthStartMs(nowMs)
  const days = range === 'D7' ? 7 : range === 'D30' ? 30 : 365
  return nowMs - days * 86_400_000
}

/**
 * Computes monthly spend strictly for Tarjeta + Efectivo (EXCLUDING Ko'ox separate card).
 */
export function computeMonthSpend(data: WalletData, nowMs = Date.now()): {
  walletSpend: number
  kooxSpend: number
  monthIncome: number
  dailySuggested: number
  daysLeft: number
  byCategory: Record<string, number>
} {
  const start = monthStartMs(nowMs)
  const ym = currentYearMonth(nowMs)
  let walletSpend = 0
  let kooxSpend = 0
  let monthIncome = 0
  const byCategory: Record<string, number> = {
    TIENDITA: 0,
    OXXO: 0,
    SUPER: 0,
    CENAS: 0,
    TRANSPORTE: 0,
    MEDICINAS: 0,
    LAVANDERIA: 0,
    FIJOS: 0,
    TRANSFERENCIAS: 0,
  }

  for (const g of data.generalExpenses) {
    if (g.timestamp < start) continue
    if (g.paymentMethod === 'KOOX') {
      kooxSpend += g.amount
    } else {
      walletSpend += g.amount
      byCategory[g.category] += g.amount
    }
  }

  for (const t of data.trips) {
    if (t.timestamp < start || t.type !== 'RIDE' || t.isFreeTransfer) continue
    if (t.paymentMethod === 'KOOX') {
      kooxSpend += t.amount
    } else {
      walletSpend += t.amount
      byCategory.TRANSPORTE += t.amount
    }
  }

  for (const m of data.medicinePurchases) {
    if (m.timestamp < start) continue
    if (m.paymentMethod === 'KOOX') kooxSpend += m.totalPrice
    else {
      walletSpend += m.totalPrice
      byCategory.MEDICINAS += m.totalPrice
    }
  }

  for (const o of data.laundryOrders) {
    if (o.timestamp < start) continue
    if (o.paymentMethod === 'KOOX') kooxSpend += o.totalCost
    else {
      walletSpend += o.totalCost
      byCategory.LAVANDERIA += o.totalCost
    }
  }

  for (const fp of data.fixedPayments) {
    if (fp.yearMonth !== ym && fp.timestamp < start) continue
    if (fp.paymentMethod === 'KOOX') kooxSpend += fp.amount
    else {
      walletSpend += fp.amount
      byCategory.FIJOS += fp.amount
    }
  }

  for (const tr of data.transfers) {
    if (tr.timestamp < start) continue
    const counts =
      TRANSFER_KIND_META[tr.kind].countsAsExpense ||
      (data.settings.includeLoansInTotals && tr.kind === 'PRESTAMO_DADO')
    if (!counts) continue
    const out = tr.amount + tr.fee
    if (tr.paymentMethod === 'KOOX') kooxSpend += out
    else {
      walletSpend += out
      byCategory.TRANSFERENCIAS += out
    }
  }

  for (const inc of data.incomes) {
    if (inc.timestamp >= start && inc.paymentMethod !== 'KOOX') {
      monthIncome += inc.amount
    }
  }

  const daysLeft = daysRemainingInMonth(nowMs)
  const remainingBudget = Math.max(0, data.settings.monthlyBudget - walletSpend)
  const dailySuggested = remainingBudget / daysLeft

  return { walletSpend, kooxSpend, monthIncome, dailySuggested, daysLeft, byCategory }
}

export function computeAlerts(data: WalletData, nowMs = Date.now()): AlertItem[] {
  const alerts: AlertItem[] = []
  const fare = activeKooxFare(data.settings)

  const duePayments = getDueScheduledPayments(data.scheduledPayments, nowMs)
  if (duePayments.length > 0) {
    alerts.push({
      id: 'due_payments',
      title: `${duePayments.length} pago${duePayments.length > 1 ? 's' : ''} por atender`,
      detail: `${duePayments[0].title} · ${formatMoney(duePayments[0].amount, data.settings.privacyMasked)}`,
      color: APP_CONFIG.palette.coral,
      route: 'REMINDERS',
    })
  }

  if (data.settings.kooxBalance > 0 && data.settings.kooxBalance <= data.settings.kooxLowThreshold) {
    alerts.push({
      id: 'koox_low',
      title: "Saldo Ko'ox bajo",
      detail: `${formatMoney(data.settings.kooxBalance, data.settings.privacyMasked)} (~${Math.floor(data.settings.kooxBalance / Math.max(1, fare))} viajes)`,
      color: APP_CONFIG.palette.purple,
      route: 'TRANSPORT',
    })
  }

  const ym = currentYearMonth(nowMs)
  const paidIds = new Set(data.fixedPayments.filter((p) => p.yearMonth === ym).map((p) => p.fixedId))
  const todayDay = new Date(nowMs).getDate()
  for (const f of data.fixedExpenses) {
    if (!f.active || !f.reminderEnabled || paidIds.has(f.id)) continue
    const diff = f.dueDay - todayDay
    if (diff <= data.settings.reminderDaysBefore && diff >= -10) {
      alerts.push({
        id: `fixed_${f.id}`,
        title: diff < 0 ? `Vencido: ${f.name}` : diff === 0 ? `Hoy vence: ${f.name}` : `Próximo: ${f.name}`,
        detail: `${formatMoney(f.defaultAmount, data.settings.privacyMasked)} · día ${f.dueDay}`,
        color: diff < 0 ? APP_CONFIG.palette.coral : APP_CONFIG.palette.yellow,
        route: 'FIXED',
      })
    }
  }

  for (const med of data.medicines) {
    if (med.lastPurchaseMs <= 0 || med.cycleDays <= 0) continue
    const daysSince = (nowMs - med.lastPurchaseMs) / 86_400_000
    if (daysSince >= med.cycleDays - 3) {
      alerts.push({
        id: `med_${med.id}`,
        title: `Posible recompra: ${med.name}`,
        detail: `Última compra hace ${Math.floor(daysSince)} días (ciclo ${med.cycleDays} d)`,
        color: APP_CONFIG.palette.cyan,
        route: 'MEDICINES',
      })
    }
  }

  const missingOrders = data.laundryOrders.filter(
    (o) => o.status === 'RECOGIDA' && o.items.some((i) => i.qtyReturned < i.qtySent)
  )
  if (missingOrders.length > 0) {
    alerts.push({
      id: 'laundry_missing',
      title: 'Prendas faltantes en lavandería',
      detail: `${missingOrders.length} orden${missingOrders.length > 1 ? 'es' : ''} con conteo pendiente`,
      color: APP_CONFIG.palette.orange,
      route: 'LAUNDRY',
    })
  }

  if (
    data.settings.backupReminderEnabled &&
    (data.generalExpenses.length + data.trips.length + data.laundryOrders.length > 0) &&
    (data.settings.lastBackupMs === 0 || nowMs - data.settings.lastBackupMs > 30 * 86_400_000)
  ) {
    alerts.push({
      id: 'backup_monthly',
      title: 'Respaldo mensual recomendado',
      detail: 'Exporta tu copia .json o conecta Supabase E2EE en Ajustes.',
      color: APP_CONFIG.palette.teal,
      route: 'SETTINGS',
    })
  }

  return alerts
}

export function filterEntries(entries: UnifiedEntry[], filter: SearchFilter): UnifiedEntry[] {
  const q = filter.query.trim().toLowerCase()
  const filtered = entries.filter((e) => {
    if (filter.module && e.module !== filter.module) return false
    if (filter.paymentMethod && e.paymentMethod !== filter.paymentMethod) return false
    if (filter.startMs !== null && e.timestamp < filter.startMs) return false
    if (filter.endMs !== null && e.timestamp > filter.endMs) return false
    if (filter.minAmount !== null && e.amount < filter.minAmount) return false
    if (filter.maxAmount !== null && e.amount > filter.maxAmount) return false
    if (
      filter.personOrPile &&
      !e.personOrPile.toLowerCase().includes(filter.personOrPile.toLowerCase())
    ) {
      return false
    }
    if (q) {
      const hay = [
        e.title,
        e.subtitle,
        e.subCategory,
        e.placeOrRoute,
        e.personOrPile,
        WALLET_MODULE_META[e.module].label,
        ...e.tags,
      ]
        .join(' ')
        .toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })

  switch (filter.sort) {
    case 'FECHA_ASC':
      return [...filtered].sort((a, b) => a.timestamp - b.timestamp)
    case 'MONTO_DESC':
      return [...filtered].sort((a, b) => b.amount - a.amount)
    case 'MONTO_ASC':
      return [...filtered].sort((a, b) => a.amount - b.amount)
    default:
      return [...filtered].sort((a, b) => b.timestamp - a.timestamp)
  }
}

export function buildAnalytics(data: WalletData, range: TimeRange, nowMs = Date.now()): {
  walletSpend: number
  kooxSpend: number
  incomeTotal: number
  trend: ChartPoint[]
  donut: BarSlice[]
  paymentSplit: BarSlice[]
} {
  const start = rangeStartMs(range, nowMs)
  const entries = buildUnifiedEntries(data).filter((e) => e.timestamp >= start)
  let walletSpend = 0
  let kooxSpend = 0
  let incomeTotal = 0
  const modMap = new Map<string, { val: number; color: string }>()
  const pmMap = new Map<string, number>()
  const dayMap = new Map<string, { label: string; value: number; ts: number }>()

  for (const e of entries) {
    if (e.isIncome) {
      incomeTotal += e.amount
      continue
    }
    if (e.paymentMethod === 'KOOX') {
      if (e.module !== 'TRANSPORTE' || e.subCategory !== 'Ajuste') {
        kooxSpend += e.amount
      }
      continue
    }
    if (!e.countsAsExpense) continue
    walletSpend += e.amount

    const modMeta = WALLET_MODULE_META[e.module]
    const prevMod = modMap.get(modMeta.label) ?? { val: 0, color: modMeta.color }
    prevMod.val += e.amount
    modMap.set(modMeta.label, prevMod)

    if (e.paymentMethod) {
      const label = PAYMENT_METHOD_LABELS[e.paymentMethod]
      pmMap.set(label, (pmMap.get(label) ?? 0) + e.amount)
    }

    const d = new Date(e.timestamp)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    const prevDay = dayMap.get(key) ?? {
      label: `${d.getDate()}/${d.getMonth() + 1}`,
      value: 0,
      ts: new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(),
    }
    prevDay.value += e.amount
    dayMap.set(key, prevDay)
  }

  const trend = Array.from(dayMap.values())
    .sort((a, b) => a.ts - b.ts)
    .map((p) => ({ label: p.label, value: p.value, timestamp: p.ts }))

  const donut: BarSlice[] = Array.from(modMap.entries())
    .map(([label, { val, color }]) => ({ label, value: val, color }))
    .sort((a, b) => b.value - a.value)

  const pmColors = ['#5362FF', '#4ADE80', '#38BDF8', '#FB923C', '#A87CFF']
  const paymentSplit: BarSlice[] = Array.from(pmMap.entries())
    .map(([label, value], idx) => ({ label, value, color: pmColors[idx % pmColors.length] }))
    .sort((a, b) => b.value - a.value)

  return { walletSpend, kooxSpend, incomeTotal, trend, donut, paymentSplit }
}

export function buildMonthlyHeatmap(
  data: WalletData,
  year: number,
  monthIndex: number
): { day: number; amount: number; count: number }[] {
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
  const buckets = Array.from({ length: daysInMonth }, (_, idx) => ({
    day: idx + 1,
    amount: 0,
    count: 0,
  }))
  const entries = buildUnifiedEntries(data)
  for (const e of entries) {
    if (e.isIncome || !e.countsAsExpense || e.paymentMethod === 'KOOX') continue
    const d = new Date(e.timestamp)
    if (d.getFullYear() === year && d.getMonth() === monthIndex) {
      const b = buckets[d.getDate() - 1]
      b.amount += e.amount
      b.count++
    }
  }
  return buckets
}
