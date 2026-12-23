import type {
  GeneralCategory,
  LaundryGarment,
  LaundryPricingMode,
  LaundryStatus,
  PaymentMethod,
  PaymentRecurrence,
  ScheduledPaymentStatus,
  TimeRange,
  TransferKind,
  TransportMode,
  TransportRoute,
  WalletData,
  WalletModule,
  WalletSettings,
} from '../types/wallet'

export const APP_CONFIG = Object.freeze({
  appName: 'Angular Wallet Personal',
  shortName: 'Angular Wallet',
  version: '1.0.0',
  schemaVersion: 4,
  crypto: Object.freeze({
    version: 1,
    kdfIterations: 600_000,
    minKdfIterations: 100_000,
    saltBytes: 32,
    ivBytes: 12,
    recoveryKeyLength: 24,
    recoveryAlphabet: 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789',
    pinIterations: 12_000,
    pinMaxAttempts: 5,
    pinLockoutMs: 30_000,
  }),
  storageKeys: Object.freeze({
    localData: 'awp_wallet_data_v1',
    localMeta: 'awp_wallet_meta_v1',
    localVaultEnvelope: 'awp_local_vault_envelope_v1',
    localEncryptedSnapshot: 'awp_local_vault_snapshot_v1',
    localVaultEnabled: 'awp_local_vault_enabled_v1',
    notifiedPayments: 'awp_notified_payments_v1',
    pendingCloudSync: 'awp_pending_cloud_sync_v1',
  }),
  palette: Object.freeze({
    bgVoid: '#040611',
    bgNavy: '#080C1E',
    electricBlue: '#5362FF',
    electricBlueLight: '#7281FF',
    purple: '#A87CFF',
    green: '#4ADE80',
    coral: '#FB7185',
    yellow: '#FDE047',
    cyan: '#38BDF8',
    orange: '#FB923C',
    teal: '#2DD4BF',
  }),
  avatarPalette: [
    '#5362FF',
    '#A87CFF',
    '#4ADE80',
    '#FB7185',
    '#38BDF8',
    '#FB923C',
    '#2DD4BF',
    '#FDE047',
  ],
})

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  EFECTIVO: 'Efectivo',
  DEBITO: 'Débito',
  CREDITO: 'Crédito',
  VALES: 'Vales',
  TRANSFERENCIA: 'Transferencia',
  KOOX: "Tarjeta Ko'ox",
}

export const CARD_METHODS: PaymentMethod[] = ['DEBITO', 'CREDITO', 'TRANSFERENCIA', 'VALES']
export const NON_KOOX_METHODS: PaymentMethod[] = ['EFECTIVO', 'DEBITO', 'CREDITO', 'TRANSFERENCIA', 'VALES']

export const GENERAL_CATEGORIES: Record<GeneralCategory, { label: string; color: string }> = {
  TIENDITA: { label: 'Tiendita', color: '#FB923C' },
  OXXO: { label: 'OXXO', color: '#FB7185' },
  SUPER: { label: 'Súper', color: '#4ADE80' },
  CENAS: { label: 'Cenas', color: '#FDE047' },
}

export const TRANSPORT_MODES: Record<TransportMode, { label: string; isKoox: boolean; color: string }> = {
  KOOX_TRONCAL: { label: "Ko'ox Troncal", isKoox: true, color: '#7281FF' },
  KOOX_ALIMENTADORA: { label: "Ko'ox Alimentadora", isKoox: true, color: '#A87CFF' },
  COMBI: { label: 'Combi / Colectivo', isKoox: false, color: '#38BDF8' },
  TAXI: { label: 'Taxi', isKoox: false, color: '#FDE047' },
  APP: { label: 'DiDi / inDrive', isKoox: false, color: '#FB923C' },
  OTRO: { label: 'Otro', isKoox: false, color: '#2DD4BF' },
}

export const LAUNDRY_STATUS_META: Record<LaundryStatus, { label: string; color: string }> = {
  ENVIADA: { label: 'Enviada', color: '#FDE047' },
  LISTA: { label: 'Lista', color: '#38BDF8' },
  RECOGIDA: { label: 'Recogida', color: '#4ADE80' },
}

export const LAUNDRY_PRICING_LABELS: Record<LaundryPricingMode, string> = {
  POR_KILO: 'Por kilo',
  POR_PRENDA: 'Por prenda',
  FIJO: 'Total fijo',
}

export const TRANSFER_KIND_META: Record<
  TransferKind,
  { label: string; countsAsExpense: boolean; color: string }
> = {
  GASTO: { label: 'Gasto / Apoyo', countsAsExpense: true, color: '#FB7185' },
  PRESTAMO_DADO: { label: 'Préstamo dado', countsAsExpense: false, color: '#FDE047' },
  PRESTAMO_RECIBIDO: { label: 'Préstamo recibido', countsAsExpense: false, color: '#38BDF8' },
  COMPARTIDO: { label: 'Gasto compartido', countsAsExpense: true, color: '#7281FF' },
}

export const WALLET_MODULE_META: Record<WalletModule, { label: string; color: string }> = {
  GENERAL: { label: 'General', color: '#FB923C' },
  TRANSPORTE: { label: "Ko'ox y Transporte", color: '#A87CFF' },
  MEDICINAS: { label: 'Medicinas', color: '#38BDF8' },
  LAVANDERIA: { label: 'Lavandería', color: '#FDE047' },
  FIJOS: { label: 'Gastos Fijos', color: '#4ADE80' },
  TRANSFERENCIAS: { label: 'Transferencias', color: '#7281FF' },
}

export const TIME_RANGE_OPTIONS: { id: TimeRange; label: string; days: number | null }[] = [
  { id: 'D7', label: '7D', days: 7 },
  { id: 'D30', label: '30D', days: 30 },
  { id: 'MES', label: 'Mes', days: null },
  { id: 'ANIO', label: 'Año', days: 365 },
  { id: 'TODO', label: 'Todo', days: null },
]

export const RECURRENCE_LABELS: Record<PaymentRecurrence, string> = {
  UNICO: 'Único',
  SEMANAL: 'Semanal',
  QUINCENAL: 'Quincenal',
  MENSUAL: 'Mensual',
}

export const SCHEDULED_STATUS_META: Record<
  ScheduledPaymentStatus,
  { label: string; color: string }
> = {
  PENDIENTE: { label: 'Pendiente', color: '#FDE047' },
  PAGADO: { label: 'Pagado', color: '#4ADE80' },
  SILENCIADO: { label: 'Sin recordatorio', color: '#38BDF8' },
}

export function defaultSettings(): WalletSettings {
  return {
    userName: '',
    cardBalance: 0,
    cashBalance: 0,
    monthlyBudget: 8500,
    kooxBalance: 0,
    kooxGeneralFare: 12,
    kooxPreferentialFare: 6,
    kooxUsePreferential: false,
    kooxLowThreshold: 24,
    kooxLastPaidRideMs: 0,
    privacyMasked: false,
    securityEnabled: false,
    securityPinHash: '',
    securityPinSalt: '',
    onboardingCompleted: false,
    remindersEnabled: true,
    reminderDaysBefore: 3,
    includeLoansInTotals: false,
    weeklySummaryEnabled: true,
    weeklySummaryHour: 20,
    cashOpeningBalance: 0,
    cashOpeningMs: 0,
    cashLastAuditMs: 0,
    cashLastDiff: 0,
    budgetTiendita: 800,
    budgetOxxo: 600,
    budgetSuper: 2800,
    budgetCenas: 1200,
    budgetTransport: 600,
    budgetMedicine: 900,
    budgetLaundry: 500,
    budgetFixed: 3000,
    budgetTransfers: 1000,
    onboardingChecklistDismissed: false,
    backupReminderEnabled: true,
    lastBackupMs: 0,
    pinFailedAttempts: 0,
    pinLockoutUntilMs: 0,
  }
}

export function defaultRoutes(): TransportRoute[] {
  return [
    { id: 1, name: 'Eje Principal Troncal', mode: 'KOOX_TRONCAL', defaultFare: 12, active: true },
    { id: 2, name: 'Colonial Campeche', mode: 'KOOX_ALIMENTADORA', defaultFare: 12, active: true },
    { id: 3, name: 'Exhacienda Kalá', mode: 'KOOX_ALIMENTADORA', defaultFare: 12, active: true },
    { id: 4, name: 'Fidel Velázquez', mode: 'KOOX_ALIMENTADORA', defaultFare: 12, active: true },
    { id: 5, name: 'Siglo XXI', mode: 'KOOX_ALIMENTADORA', defaultFare: 12, active: true },
    { id: 6, name: 'Plan Chac', mode: 'KOOX_ALIMENTADORA', defaultFare: 12, active: true },
    { id: 7, name: 'Samulá', mode: 'KOOX_ALIMENTADORA', defaultFare: 12, active: true },
    { id: 8, name: 'Combi / Colectivo', mode: 'COMBI', defaultFare: 10, active: true },
    { id: 9, name: 'Taxi local', mode: 'TAXI', defaultFare: 50, active: true },
    { id: 10, name: 'DiDi / inDrive', mode: 'APP', defaultFare: 65, active: true },
  ]
}

export function defaultGarments(): LaundryGarment[] {
  return [
    { id: 1, name: 'Polos', unitMode: 'PIEZA', defaultUnitPrice: 0, sortOrder: 0 },
    { id: 2, name: 'Playeras', unitMode: 'PIEZA', defaultUnitPrice: 0, sortOrder: 1 },
    { id: 3, name: 'Calcetines', unitMode: 'PAR', defaultUnitPrice: 0, sortOrder: 2 },
    { id: 4, name: 'Pantalones', unitMode: 'PIEZA', defaultUnitPrice: 0, sortOrder: 3 },
    { id: 5, name: 'Camisas', unitMode: 'PIEZA', defaultUnitPrice: 0, sortOrder: 4 },
    { id: 6, name: 'Ropa interior', unitMode: 'PIEZA', defaultUnitPrice: 0, sortOrder: 5 },
    { id: 7, name: 'Shorts', unitMode: 'PIEZA', defaultUnitPrice: 0, sortOrder: 6 },
    { id: 8, name: 'Sábanas / Toallas', unitMode: 'PIEZA', defaultUnitPrice: 0, sortOrder: 7 },
  ]
}

/** Neutral empty fresh state matching the Android APK (no personal/test data). */
export function createEmptyWalletData(): WalletData {
  return {
    settings: defaultSettings(),
    routes: defaultRoutes(),
    trips: [],
    medicines: [],
    medicinePurchases: [],
    generalExpenses: [],
    fixedExpenses: [],
    fixedPayments: [],
    laundryPiles: [],
    laundryGarments: defaultGarments(),
    laundryOrders: [],
    contacts: [],
    transfers: [],
    incomes: [],
    scheduledPayments: [],
    savingsGoals: [],
    savingsContributions: [],
    quickTemplates: [],
    basketItems: [],
    basketPurchases: [],
    updatedMs: Date.now(),
  }
}
