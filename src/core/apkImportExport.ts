import type {
  GeneralCategory,
  LaundryOrder,
  LaundryOrderItem,
  LaundryPricingMode,
  LaundryStatus,
  PaymentMethod,
  PaymentRecurrence,
  ScheduledPaymentStatus,
  TemplateKind,
  TransferKind,
  TransferRecord,
  TransferSettlement,
  TransportEntryType,
  TransportMode,
  WalletData,
} from '../types/wallet'
import { APP_CONFIG, defaultGarments, defaultRoutes, defaultSettings } from './config'
import { buildUnifiedEntries, computeMonthSpend } from './analytics'
import { cssHexToAndroidLong, formatDateTime, formatMoney, hexLongToCss } from './format'

type Row = Record<string, unknown>

function str(r: Row, key: string, fallback = ''): string {
  const v = r[key]
  return v === null || v === undefined ? fallback : String(v)
}

function num(r: Row, key: string, fallback = 0): number {
  const v = Number(r[key])
  return Number.isFinite(v) ? v : fallback
}

function bool(r: Row, key: string, fallback = false): boolean {
  const v = r[key]
  if (v === undefined || v === null) return fallback
  return v === true || v === 1 || v === '1' || v === 'true'
}

/**
 * Exports WalletData in the EXACT 22-table JSON format produced by the Android APK
 * (WalletRepository.exportFullBackupJson), so backups are 100% bidirectional.
 */
export function exportApkCompatibleJson(data: WalletData): string {
  const s = data.settings
  const settingsRows: Row[] = Object.entries({
    user_name: s.userName,
    card_balance: s.cardBalance,
    cash_balance: s.cashBalance,
    monthly_budget: s.monthlyBudget,
    koox_balance: s.kooxBalance,
    koox_general_fare: s.kooxGeneralFare,
    koox_preferential_fare: s.kooxPreferentialFare,
    koox_use_preferential: s.kooxUsePreferential ? '1' : '0',
    koox_low_threshold: s.kooxLowThreshold,
    koox_last_paid_ride_ms: s.kooxLastPaidRideMs,
    privacy_masked: s.privacyMasked ? '1' : '0',
    security_enabled: s.securityEnabled ? '1' : '0',
    security_pin_hash: s.securityPinHash,
    security_pin_salt: s.securityPinSalt,
    onboarding_completed: s.onboardingCompleted ? '1' : '0',
    reminders_enabled: s.remindersEnabled ? '1' : '0',
    reminder_days_before: s.reminderDaysBefore,
    include_loans_in_totals: s.includeLoansInTotals ? '1' : '0',
    weekly_summary_enabled: s.weeklySummaryEnabled ? '1' : '0',
    weekly_summary_hour: s.weeklySummaryHour,
    cash_opening_balance: s.cashOpeningBalance,
    cash_opening_ms: s.cashOpeningMs,
    cash_last_audit_ms: s.cashLastAuditMs,
    cash_last_diff: s.cashLastDiff,
    budget_tiendita: s.budgetTiendita,
    budget_oxxo: s.budgetOxxo,
    budget_super: s.budgetSuper,
    budget_cenas: s.budgetCenas,
    budget_transport: s.budgetTransport,
    budget_medicine: s.budgetMedicine,
    budget_laundry: s.budgetLaundry,
    budget_fixed: s.budgetFixed,
    budget_transfers: s.budgetTransfers,
    onboarding_checklist_dismissed: s.onboardingChecklistDismissed ? '1' : '0',
    backup_reminder_enabled: s.backupReminderEnabled ? '1' : '0',
    last_backup_ms: Date.now(),
    pin_failed_attempts: 0,
    pin_lockout_until_ms: 0,
  }).map(([key, value]) => ({ key, value: String(value) }))

  const orderItems: Row[] = []
  data.laundryOrders.forEach((o) => {
    o.items.forEach((it) => {
      orderItems.push({
        id: it.id,
        order_id: o.id,
        pile_id: it.pileId,
        pile_name: it.pileName,
        garment_id: it.garmentId,
        garment_name: it.garmentName,
        unit_mode: it.unitMode,
        qty_sent: it.qtySent,
        qty_returned: it.qtyReturned,
      })
    })
  })

  const settlements: Row[] = []
  data.transfers.forEach((t) => {
    t.settlements.forEach((st) => {
      settlements.push({
        id: st.id,
        transfer_id: t.id,
        timestamp: st.timestamp,
        amount: st.amount,
        note: st.note,
      })
    })
  })

  return JSON.stringify(
    {
      app: 'Angular Wallet Personal',
      schema_version: APP_CONFIG.schemaVersion,
      exported_at: Date.now(),
      data: {
        settings: settingsRows,
        transport_routes: data.routes.map((r) => ({
          id: r.id,
          name: r.name,
          mode: r.mode,
          default_fare: r.defaultFare,
          active: r.active ? 1 : 0,
        })),
        transport_trips: data.trips.map((t) => ({
          id: t.id,
          timestamp: t.timestamp,
          type: t.type,
          mode: t.mode,
          route_id: t.routeId,
          route_name: t.routeName,
          amount: t.amount,
          is_free_transfer: t.isFreeTransfer ? 1 : 0,
          is_preferential: t.isPreferential ? 1 : 0,
          recharge_place: t.rechargePlace,
          payment_method: t.paymentMethod,
          note: t.note,
          balance_after: t.balanceAfter,
        })),
        medicines: data.medicines.map((m) => ({
          id: m.id,
          name: m.name,
          presentation: m.presentation,
          unit_label: m.unitLabel,
          units_per_pack: m.unitsPerPack,
          cycle_days: m.cycleDays,
          last_purchase_ms: m.lastPurchaseMs,
          note: m.note,
        })),
        medicine_purchases: data.medicinePurchases.map((p) => ({
          id: p.id,
          medicine_id: p.medicineId,
          timestamp: p.timestamp,
          pharmacy: p.pharmacy,
          presentation: p.presentation,
          units_per_pack: p.unitsPerPack,
          unit_label: p.unitLabel,
          quantity: p.quantity,
          total_price: p.totalPrice,
          unit_price: p.unitPrice,
          payment_method: p.paymentMethod,
          receipt_path: p.receiptPath,
          note: p.note,
        })),
        general_expenses: data.generalExpenses.map((g) => ({
          id: g.id,
          timestamp: g.timestamp,
          category: g.category,
          merchant: g.merchant,
          amount: g.amount,
          payment_method: g.paymentMethod,
          tags: g.tags.join(','),
          receipt_path: g.receiptPath,
          note: g.note,
        })),
        fixed_expenses: data.fixedExpenses.map((f) => ({
          id: f.id,
          name: f.name,
          default_amount: f.defaultAmount,
          is_variable: f.isVariable ? 1 : 0,
          due_day: f.dueDay,
          category_label: f.categoryLabel,
          active: f.active ? 1 : 0,
          reminder_enabled: f.reminderEnabled ? 1 : 0,
          note: f.note,
        })),
        fixed_payments: data.fixedPayments.map((fp) => ({
          id: fp.id,
          fixed_id: fp.fixedId,
          year_month: fp.yearMonth,
          timestamp: fp.timestamp,
          amount: fp.amount,
          payment_method: fp.paymentMethod,
          receipt_path: fp.receiptPath,
          note: fp.note,
        })),
        laundry_piles: data.laundryPiles.map((p) => ({
          id: p.id,
          name: p.name,
          color_hex: cssHexToAndroidLong(p.colorHex),
          sort_order: p.sortOrder,
        })),
        laundry_garments: data.laundryGarments.map((g) => ({
          id: g.id,
          name: g.name,
          unit_mode: g.unitMode,
          default_unit_price: g.defaultUnitPrice,
          sort_order: g.sortOrder,
        })),
        laundry_orders: data.laundryOrders.map((o) => ({
          id: o.id,
          timestamp: o.timestamp,
          status: o.status,
          pricing_mode: o.pricingMode,
          weight_kg: o.weightKg,
          rate: o.rate,
          total_cost: o.totalCost,
          payment_method: o.paymentMethod,
          receipt_path: o.receiptPath,
          note: o.note,
          pickup_timestamp: o.pickupTimestamp,
        })),
        laundry_order_items: orderItems,
        contacts: data.contacts.map((c) => ({
          id: c.id,
          name: c.name,
          initials: c.initials,
          color_hex: cssHexToAndroidLong(c.colorHex),
          phone_or_alias: c.phoneOrAlias,
          photo_path: c.photoPath,
          note: c.note,
          created_ms: c.createdMs,
        })),
        transfers: data.transfers.map((t) => ({
          id: t.id,
          contact_id: t.contactId,
          contact_name: t.contactName,
          timestamp: t.timestamp,
          kind: t.kind,
          shared_category: t.sharedCategory,
          amount: t.amount,
          fee: t.fee,
          payment_method: t.paymentMethod,
          status: t.status,
          receipt_path: t.receiptPath,
          note: t.note,
        })),
        transfer_settlements: settlements,
        incomes: data.incomes.map((i) => ({
          id: i.id,
          timestamp: i.timestamp,
          source: i.source,
          amount: i.amount,
          payment_method: i.paymentMethod,
          note: i.note,
        })),
        scheduled_payments: data.scheduledPayments.map((sp) => ({
          id: sp.id,
          title: sp.title,
          description: sp.description,
          amount: sp.amount,
          payee: sp.payee,
          due_timestamp: sp.dueTimestamp,
          recurrence: sp.recurrence,
          persistent: sp.persistent ? 1 : 0,
          status: sp.status,
          notif_active: sp.notifActive ? 1 : 0,
          snooze_until_ms: sp.snoozeUntilMs,
          created_ms: sp.createdMs,
        })),
        savings_goals: data.savingsGoals.map((g) => ({
          id: g.id,
          name: g.name,
          target_amount: g.targetAmount,
          saved_amount: g.savedAmount,
          color_hex: cssHexToAndroidLong(g.colorHex),
          monthly_plan: g.monthlyPlan,
          deadline_ms: g.deadlineMs,
          note: g.note,
          created_ms: g.createdMs,
        })),
        savings_contributions: data.savingsContributions.map((c) => ({
          id: c.id,
          goal_id: c.goalId,
          timestamp: c.timestamp,
          amount: c.amount,
          note: c.note,
        })),
        quick_templates: data.quickTemplates.map((q) => ({
          id: q.id,
          name: q.name,
          kind: q.kind,
          payload_json: q.payloadJson,
          color_hex: cssHexToAndroidLong(q.colorHex),
          created_ms: q.createdMs,
        })),
        basket_items: data.basketItems.map((b) => ({
          id: b.id,
          name: b.name,
          unit_label: b.unitLabel,
          last_purchase_ms: b.lastPurchaseMs,
          note: b.note,
        })),
        basket_purchases: data.basketPurchases.map((bp) => ({
          id: bp.id,
          item_id: bp.itemId,
          timestamp: bp.timestamp,
          store: bp.store,
          quantity: bp.quantity,
          total_price: bp.totalPrice,
          unit_price: bp.unitPrice,
          unit_label: bp.unitLabel,
          payment_method: bp.paymentMethod,
          note: bp.note,
        })),
      },
    },
    null,
    2
  )
}

export function importApkCompatibleJson(jsonText: string): { data: WalletData; totalRows: number } {
  const parsed = JSON.parse(jsonText) as Record<string, unknown>
  if (parsed.app !== 'Angular Wallet Personal') {
    throw new Error('El archivo no pertenece a Angular Wallet Personal.')
  }
  const schemaVer = Number(parsed.schema_version ?? 0)
  if (schemaVer < 1 || schemaVer > APP_CONFIG.schemaVersion) {
    throw new Error(`Versión de respaldo incompatible (${schemaVer}).`)
  }
  const raw = (parsed.data ?? {}) as Record<string, Row[]>
  const rows = (name: string): Row[] => (Array.isArray(raw[name]) ? raw[name] : [])
  let totalRows = 0
  Object.values(raw).forEach((arr) => {
    if (Array.isArray(arr)) totalRows += arr.length
  })

  const sMap = new Map<string, string>()
  rows('settings').forEach((r) => sMap.set(str(r, 'key'), str(r, 'value')))
  const sNum = (k: string, d: number) => {
    const v = Number(sMap.get(k))
    return Number.isFinite(v) ? v : d
  }
  const sBool = (k: string, d: boolean) => {
    if (!sMap.has(k)) return d
    return sMap.get(k) === '1' || sMap.get(k) === 'true'
  }
  const base = defaultSettings()
  const settings = {
    ...base,
    userName: sMap.get('user_name') ?? '',
    cardBalance: sNum('card_balance', 0),
    cashBalance: sNum('cash_balance', 0),
    monthlyBudget: sNum('monthly_budget', base.monthlyBudget),
    kooxBalance: sNum('koox_balance', 0),
    kooxGeneralFare: sNum('koox_general_fare', 12),
    kooxPreferentialFare: sNum('koox_preferential_fare', 6),
    kooxUsePreferential: sBool('koox_use_preferential', false),
    kooxLowThreshold: sNum('koox_low_threshold', 24),
    kooxLastPaidRideMs: sNum('koox_last_paid_ride_ms', 0),
    privacyMasked: sBool('privacy_masked', false),
    securityEnabled: false, // Never lock out user silently on import across devices
    securityPinHash: '',
    securityPinSalt: '',
    onboardingCompleted: true,
    remindersEnabled: sBool('reminders_enabled', true),
    reminderDaysBefore: Math.trunc(sNum('reminder_days_before', 3)),
    includeLoansInTotals: sBool('include_loans_in_totals', false),
    weeklySummaryEnabled: sBool('weekly_summary_enabled', true),
    weeklySummaryHour: Math.trunc(sNum('weekly_summary_hour', 20)),
    cashOpeningBalance: sNum('cash_opening_balance', 0),
    cashOpeningMs: sNum('cash_opening_ms', 0),
    cashLastAuditMs: sNum('cash_last_audit_ms', 0),
    cashLastDiff: sNum('cash_last_diff', 0),
    budgetTiendita: sNum('budget_tiendita', base.budgetTiendita),
    budgetOxxo: sNum('budget_oxxo', base.budgetOxxo),
    budgetSuper: sNum('budget_super', base.budgetSuper),
    budgetCenas: sNum('budget_cenas', base.budgetCenas),
    budgetTransport: sNum('budget_transport', base.budgetTransport),
    budgetMedicine: sNum('budget_medicine', base.budgetMedicine),
    budgetLaundry: sNum('budget_laundry', base.budgetLaundry),
    budgetFixed: sNum('budget_fixed', base.budgetFixed),
    budgetTransfers: sNum('budget_transfers', base.budgetTransfers),
    onboardingChecklistDismissed: sBool('onboarding_checklist_dismissed', false),
    backupReminderEnabled: sBool('backup_reminder_enabled', true),
    lastBackupMs: Date.now(),
    pinFailedAttempts: 0,
    pinLockoutUntilMs: 0,
  }

  const medicines = rows('medicines').map((r) => ({
    id: num(r, 'id'),
    name: str(r, 'name'),
    presentation: str(r, 'presentation'),
    unitLabel: str(r, 'unit_label', 'tab'),
    unitsPerPack: num(r, 'units_per_pack', 1),
    cycleDays: Math.trunc(num(r, 'cycle_days', 30)),
    lastPurchaseMs: num(r, 'last_purchase_ms', 0),
    note: str(r, 'note'),
  }))
  const medNameMap = new Map(medicines.map((m) => [m.id, m.name]))

  const orderItemsByOrder = new Map<number, LaundryOrderItem[]>()
  rows('laundry_order_items').forEach((r) => {
    const orderId = num(r, 'order_id')
    const arr = orderItemsByOrder.get(orderId) ?? []
    arr.push({
      id: num(r, 'id'),
      orderId,
      pileId: num(r, 'pile_id'),
      pileName: str(r, 'pile_name'),
      garmentId: num(r, 'garment_id'),
      garmentName: str(r, 'garment_name'),
      unitMode: str(r, 'unit_mode', 'PIEZA') === 'PAR' ? 'PAR' : 'PIEZA',
      qtySent: Math.trunc(num(r, 'qty_sent')),
      qtyReturned: Math.trunc(num(r, 'qty_returned')),
    })
    orderItemsByOrder.set(orderId, arr)
  })

  const settlementsByTransfer = new Map<number, TransferSettlement[]>()
  rows('transfer_settlements').forEach((r) => {
    const transferId = num(r, 'transfer_id')
    const arr = settlementsByTransfer.get(transferId) ?? []
    arr.push({
      id: num(r, 'id'),
      transferId,
      timestamp: num(r, 'timestamp'),
      amount: num(r, 'amount'),
      note: str(r, 'note'),
    })
    settlementsByTransfer.set(transferId, arr)
  })

  const basketItems = rows('basket_items').map((r) => ({
    id: num(r, 'id'),
    name: str(r, 'name'),
    unitLabel: str(r, 'unit_label', 'pza'),
    lastPurchaseMs: num(r, 'last_purchase_ms', 0),
    note: str(r, 'note'),
  }))
  const basketNameMap = new Map(basketItems.map((b) => [b.id, b.name]))

  const routes = rows('transport_routes').map((r) => ({
    id: num(r, 'id'),
    name: str(r, 'name'),
    mode: (str(r, 'mode', 'KOOX_TRONCAL') as TransportMode),
    defaultFare: num(r, 'default_fare', 12),
    active: bool(r, 'active', true),
  }))

  const laundryGarments = rows('laundry_garments').map((r) => ({
    id: num(r, 'id'),
    name: str(r, 'name'),
    unitMode: (str(r, 'unit_mode', 'PIEZA') === 'PAR' ? 'PAR' : 'PIEZA') as 'PIEZA' | 'PAR',
    defaultUnitPrice: num(r, 'default_unit_price', 0),
    sortOrder: Math.trunc(num(r, 'sort_order', 0)),
  }))

  const data: WalletData = {
    settings,
    routes: routes.length > 0 ? routes : defaultRoutes(),
    trips: rows('transport_trips').map((r) => ({
      id: num(r, 'id'),
      timestamp: num(r, 'timestamp'),
      type: str(r, 'type', 'RIDE') as TransportEntryType,
      mode: str(r, 'mode', 'KOOX_TRONCAL') as TransportMode,
      routeId: r.route_id === null || r.route_id === undefined ? null : num(r, 'route_id'),
      routeName: str(r, 'route_name'),
      amount: num(r, 'amount'),
      isFreeTransfer: bool(r, 'is_free_transfer', false),
      isPreferential: bool(r, 'is_preferential', false),
      rechargePlace: str(r, 'recharge_place'),
      paymentMethod: str(r, 'payment_method', 'KOOX') as PaymentMethod,
      note: str(r, 'note'),
      balanceAfter: num(r, 'balance_after', 0),
    })),
    medicines,
    medicinePurchases: rows('medicine_purchases').map((r) => ({
      id: num(r, 'id'),
      medicineId: num(r, 'medicine_id'),
      medicineName: medNameMap.get(num(r, 'medicine_id')) ?? 'Medicina',
      timestamp: num(r, 'timestamp'),
      pharmacy: str(r, 'pharmacy'),
      presentation: str(r, 'presentation'),
      unitsPerPack: num(r, 'units_per_pack', 1),
      unitLabel: str(r, 'unit_label', 'tab'),
      quantity: num(r, 'quantity', 1),
      totalPrice: num(r, 'total_price'),
      unitPrice: num(r, 'unit_price'),
      paymentMethod: str(r, 'payment_method', 'EFECTIVO') as PaymentMethod,
      receiptPath: str(r, 'receipt_path'),
      note: str(r, 'note'),
    })),
    generalExpenses: rows('general_expenses').map((r) => ({
      id: num(r, 'id'),
      timestamp: num(r, 'timestamp'),
      category: str(r, 'category', 'TIENDITA') as GeneralCategory,
      merchant: str(r, 'merchant'),
      amount: num(r, 'amount'),
      paymentMethod: str(r, 'payment_method', 'EFECTIVO') as PaymentMethod,
      tags: str(r, 'tags')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      receiptPath: str(r, 'receipt_path'),
      note: str(r, 'note'),
    })),
    fixedExpenses: rows('fixed_expenses').map((r) => ({
      id: num(r, 'id'),
      name: str(r, 'name'),
      defaultAmount: num(r, 'default_amount'),
      isVariable: bool(r, 'is_variable', false),
      dueDay: Math.trunc(num(r, 'due_day', 15)),
      categoryLabel: str(r, 'category_label', 'Servicio'),
      active: bool(r, 'active', true),
      reminderEnabled: bool(r, 'reminder_enabled', true),
      note: str(r, 'note'),
    })),
    fixedPayments: rows('fixed_payments').map((r) => ({
      id: num(r, 'id'),
      fixedId: num(r, 'fixed_id'),
      yearMonth: str(r, 'year_month'),
      timestamp: num(r, 'timestamp'),
      amount: num(r, 'amount'),
      paymentMethod: str(r, 'payment_method', 'DEBITO') as PaymentMethod,
      receiptPath: str(r, 'receipt_path'),
      note: str(r, 'note'),
    })),
    laundryPiles: rows('laundry_piles').map((r) => ({
      id: num(r, 'id'),
      name: str(r, 'name'),
      colorHex: hexLongToCss(r.color_hex, '#5362FF'),
      sortOrder: Math.trunc(num(r, 'sort_order', 0)),
    })),
    laundryGarments: laundryGarments.length > 0 ? laundryGarments : defaultGarments(),
    laundryOrders: rows('laundry_orders').map((r): LaundryOrder => ({
      id: num(r, 'id'),
      timestamp: num(r, 'timestamp'),
      status: str(r, 'status', 'ENVIADA') as LaundryStatus,
      pricingMode: str(r, 'pricing_mode', 'POR_KILO') as LaundryPricingMode,
      weightKg: num(r, 'weight_kg'),
      rate: num(r, 'rate'),
      totalCost: num(r, 'total_cost'),
      paymentMethod: str(r, 'payment_method', 'EFECTIVO') as PaymentMethod,
      receiptPath: str(r, 'receipt_path'),
      note: str(r, 'note'),
      pickupTimestamp: num(r, 'pickup_timestamp'),
      items: orderItemsByOrder.get(num(r, 'id')) ?? [],
    })),
    contacts: rows('contacts').map((r) => ({
      id: num(r, 'id'),
      name: str(r, 'name'),
      initials: str(r, 'initials', '?'),
      colorHex: hexLongToCss(r.color_hex, '#A87CFF'),
      phoneOrAlias: str(r, 'phone_or_alias'),
      photoPath: str(r, 'photo_path'),
      note: str(r, 'note'),
      createdMs: num(r, 'created_ms', Date.now()),
    })),
    transfers: rows('transfers').map((r): TransferRecord => ({
      id: num(r, 'id'),
      contactId: num(r, 'contact_id'),
      contactName: str(r, 'contact_name'),
      timestamp: num(r, 'timestamp'),
      kind: str(r, 'kind', 'GASTO') as TransferKind,
      sharedCategory: str(r, 'shared_category'),
      amount: num(r, 'amount'),
      fee: num(r, 'fee'),
      paymentMethod: str(r, 'payment_method', 'TRANSFERENCIA') as PaymentMethod,
      status: str(r, 'status', 'LIQUIDADO') === 'PENDIENTE' ? 'PENDIENTE' : 'LIQUIDADO',
      receiptPath: str(r, 'receipt_path'),
      note: str(r, 'note'),
      settlements: settlementsByTransfer.get(num(r, 'id')) ?? [],
    })),
    incomes: rows('incomes').map((r) => ({
      id: num(r, 'id'),
      timestamp: num(r, 'timestamp'),
      source: str(r, 'source'),
      amount: num(r, 'amount'),
      paymentMethod: str(r, 'payment_method', 'DEBITO') as PaymentMethod,
      note: str(r, 'note'),
    })),
    scheduledPayments: rows('scheduled_payments').map((r) => ({
      id: num(r, 'id'),
      title: str(r, 'title'),
      description: str(r, 'description'),
      amount: num(r, 'amount'),
      payee: str(r, 'payee'),
      dueTimestamp: num(r, 'due_timestamp'),
      recurrence: str(r, 'recurrence', 'UNICO') as PaymentRecurrence,
      persistent: bool(r, 'persistent', true),
      status: str(r, 'status', 'PENDIENTE') as ScheduledPaymentStatus,
      notifActive: bool(r, 'notif_active', true),
      snoozeUntilMs: num(r, 'snooze_until_ms', 0),
      createdMs: num(r, 'created_ms', Date.now()),
    })),
    savingsGoals: rows('savings_goals').map((r) => ({
      id: num(r, 'id'),
      name: str(r, 'name'),
      targetAmount: num(r, 'target_amount'),
      savedAmount: num(r, 'saved_amount'),
      colorHex: hexLongToCss(r.color_hex, '#4ADE80'),
      monthlyPlan: num(r, 'monthly_plan'),
      deadlineMs: num(r, 'deadline_ms'),
      note: str(r, 'note'),
      createdMs: num(r, 'created_ms', Date.now()),
    })),
    savingsContributions: rows('savings_contributions').map((r) => ({
      id: num(r, 'id'),
      goalId: num(r, 'goal_id'),
      timestamp: num(r, 'timestamp'),
      amount: num(r, 'amount'),
      note: str(r, 'note'),
    })),
    quickTemplates: rows('quick_templates').map((r) => ({
      id: num(r, 'id'),
      name: str(r, 'name'),
      kind: str(r, 'kind', 'GENERAL') as TemplateKind,
      payloadJson: str(r, 'payload_json', '{}'),
      colorHex: hexLongToCss(r.color_hex, '#5362FF'),
      createdMs: num(r, 'created_ms', Date.now()),
    })),
    basketItems,
    basketPurchases: rows('basket_purchases').map((r) => ({
      id: num(r, 'id'),
      itemId: num(r, 'item_id'),
      itemName: basketNameMap.get(num(r, 'item_id')) ?? 'Producto',
      timestamp: num(r, 'timestamp'),
      store: str(r, 'store'),
      quantity: num(r, 'quantity', 1),
      totalPrice: num(r, 'total_price'),
      unitPrice: num(r, 'unit_price'),
      unitLabel: str(r, 'unit_label', 'pza'),
      paymentMethod: str(r, 'payment_method', 'EFECTIVO') as PaymentMethod,
      note: str(r, 'note'),
    })),
    updatedMs: Date.now(),
  }

  return { data, totalRows }
}

export function triggerFileDownload(content: string, filename: string, mime: string): void {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export function exportCsvReport(data: WalletData): string {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`
  const entries = buildUnifiedEntries(data)
  const header = ['Fecha', 'Modulo', 'Subcategoria', 'Concepto', 'Detalle', 'Tipo', 'Metodo', 'Monto'].join(',')
  const rows = entries.map((e) =>
    [
      esc(formatDateTime(e.timestamp)),
      esc(e.module),
      esc(e.subCategory),
      esc(e.title),
      esc(e.subtitle),
      e.isIncome ? 'Ingreso' : 'Gasto',
      esc(e.paymentMethod ?? ''),
      e.amount.toFixed(2),
    ].join(',')
  )
  return [header, ...rows].join('\n')
}

export function exportIcsReminders(data: WalletData): string {
  const stamp = `${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z`
  const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')
  const fmtDate = (ms: number) => {
    const d = new Date(ms)
    return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
  }

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Angular Wallet Personal//Recordatorios//ES',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Angular Wallet — Recordatorios de Pago',
  ]

  for (const sp of data.scheduledPayments) {
    if (sp.status !== 'PENDIENTE') continue
    const end = sp.dueTimestamp + 86_400_000
    const summary = `${sp.title} — ${formatMoney(sp.amount)}`
    const desc = [
      sp.payee ? `Pagar a: ${sp.payee}` : '',
      sp.description || '',
      `Recurrencia: ${sp.recurrence}`,
    ]
      .filter(Boolean)
      .join('\n')

    lines.push(
      'BEGIN:VEVENT',
      `UID:awp-pay-${sp.id}@angular-wallet.local`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${fmtDate(sp.dueTimestamp)}`,
      `DTEND;VALUE=DATE:${fmtDate(end)}`,
      `SUMMARY:${esc(summary)}`,
      `DESCRIPTION:${esc(desc)}`,
      'STATUS:CONFIRMED',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${esc(`Recordatorio de pago: ${summary}`)}`,
      'TRIGGER:-PT1H',
      'END:VALARM',
      'END:VEVENT'
    )
  }

  for (const f of data.fixedExpenses) {
    if (!f.active || !f.reminderEnabled) continue
    const now = new Date()
    const due = new Date(now.getFullYear(), now.getMonth(), Math.min(28, Math.max(1, f.dueDay)))
    if (due.getTime() < now.getTime() - 86_400_000) due.setMonth(due.getMonth() + 1)
    lines.push(
      'BEGIN:VEVENT',
      `UID:awp-fixed-${f.id}-${due.getMonth() + 1}@angular-wallet.local`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${fmtDate(due.getTime())}`,
      `DTEND;VALUE=DATE:${fmtDate(due.getTime() + 86_400_000)}`,
      `SUMMARY:${esc(`Gasto fijo: ${f.name} — ${formatMoney(f.defaultAmount)}`)}`,
      'RRULE:FREQ=MONTHLY',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${esc(`Vence ${f.name}`)}`,
      `TRIGGER:-P${Math.max(1, data.settings.reminderDaysBefore)}D`,
      'END:VALARM',
      'END:VEVENT'
    )
  }

  lines.push('END:VCALENDAR')
  return lines.join('\r\n')
}

export function openPrintableReport(data: WalletData): void {
  const { walletSpend, kooxSpend, monthIncome } = computeMonthSpend(data)
  const entries = buildUnifiedEntries(data).slice(0, 120)
  const title = data.settings.userName
    ? `Angular Wallet Personal · ${data.settings.userName}`
    : 'Angular Wallet Personal'

  const rowsHtml = entries
    .map(
      (e) =>
        `<tr><td>${formatDateTime(e.timestamp)}</td><td>${e.module}</td><td>${e.title}</td><td>${e.paymentMethod ?? ''}</td><td style="text-align:right;color:${e.isIncome ? '#16a34a' : '#0f172a'}">${e.isIncome ? '+' : ''}${formatMoney(e.amount)}</td></tr>`
    )
    .join('')

  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${title}</title>
<style>body{font-family:system-ui,sans-serif;padding:28px;color:#0f172a}h1{margin:0 0 6px}
.kpis{display:flex;gap:16px;margin:18px 0;flex-wrap:wrap}.card{border:1px solid #cbd5e1;border-radius:10px;padding:12px 16px;min-width:150px}
table{width:100%;border-collapse:collapse;font-size:12px}th,td{padding:8px;border-bottom:1px solid #e2e8f0;text-align:left}</style></head>
<body><h1>${title}</h1><p style="color:#64748b;margin:0">Generado: ${formatDateTime(Date.now())}</p>
<div class="kpis">
<div class="card"><small>Tarjeta</small><div><strong>${formatMoney(data.settings.cardBalance)}</strong></div></div>
<div class="card"><small>Efectivo</small><div><strong>${formatMoney(data.settings.cashBalance)}</strong></div></div>
<div class="card"><small>Ko'ox (aparte)</small><div><strong>${formatMoney(data.settings.kooxBalance)}</strong></div></div>
<div class="card"><small>Gasto del mes</small><div><strong>${formatMoney(walletSpend)}</strong></div></div>
<div class="card"><small>Ko'ox del mes</small><div><strong>${formatMoney(kooxSpend)}</strong></div></div>
<div class="card"><small>Ingresos mes</small><div><strong>${formatMoney(monthIncome)}</strong></div></div>
</div><table><thead><tr><th>Fecha</th><th>Módulo</th><th>Concepto</th><th>Método</th><th style="text-align:right">Monto</th></tr></thead><tbody>${rowsHtml}</tbody></table>
<script>window.onload=()=>window.print()</script></body></html>`

  const win = window.open('', '_blank')
  if (win) {
    win.document.write(html)
    win.document.close()
  }
}
