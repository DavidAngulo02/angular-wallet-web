export const KOOX_TRANSFER_WINDOW_MS = 90 * 60 * 1000

export type PaymentMethod =
  | 'EFECTIVO'
  | 'DEBITO'
  | 'CREDITO'
  | 'VALES'
  | 'TRANSFERENCIA'
  | 'KOOX'

export type GeneralCategory = 'TIENDITA' | 'OXXO' | 'SUPER' | 'CENAS'

export type TransportMode =
  | 'KOOX_TRONCAL'
  | 'KOOX_ALIMENTADORA'
  | 'COMBI'
  | 'TAXI'
  | 'APP'
  | 'OTRO'

export type TransportEntryType = 'RIDE' | 'RECHARGE' | 'ADJUST'

export type LaundryStatus = 'ENVIADA' | 'LISTA' | 'RECOGIDA'

export type LaundryPricingMode = 'POR_KILO' | 'POR_PRENDA' | 'FIJO'

export type TransferKind =
  | 'GASTO'
  | 'PRESTAMO_DADO'
  | 'PRESTAMO_RECIBIDO'
  | 'COMPARTIDO'

export type WalletModule =
  | 'GENERAL'
  | 'TRANSPORTE'
  | 'MEDICINAS'
  | 'LAVANDERIA'
  | 'FIJOS'
  | 'TRANSFERENCIAS'

export type TimeRange = 'D7' | 'D30' | 'MES' | 'ANIO' | 'TODO'

export type SortOption = 'FECHA_DESC' | 'FECHA_ASC' | 'MONTO_DESC' | 'MONTO_ASC'

export type PaymentRecurrence = 'UNICO' | 'SEMANAL' | 'QUINCENAL' | 'MENSUAL'

export type ScheduledPaymentStatus = 'PENDIENTE' | 'PAGADO' | 'SILENCIADO'

export type TemplateKind = 'GENERAL' | 'KOOX_TRIP' | 'LAUNDRY'

export type AppRoute =
  | 'HOME'
  | 'MODULES'
  | 'GENERAL'
  | 'TRANSPORT'
  | 'MEDICINES'
  | 'LAUNDRY'
  | 'FIXED'
  | 'TRANSFERS'
  | 'SAVINGS'
  | 'BASKET'
  | 'REMINDERS'
  | 'CASH_AUDIT'
  | 'ROUTINES'
  | 'ANALYTICS'
  | 'SEARCH'
  | 'SETTINGS'

export interface TransportRoute {
  id: number
  name: string
  mode: TransportMode
  defaultFare: number
  active: boolean
}

export interface TransportTrip {
  id: number
  timestamp: number
  type: TransportEntryType
  mode: TransportMode
  routeId: number | null
  routeName: string
  amount: number
  isFreeTransfer: boolean
  isPreferential: boolean
  rechargePlace: string
  paymentMethod: PaymentMethod
  note: string
  balanceAfter: number
}

export interface Medicine {
  id: number
  name: string
  presentation: string
  unitLabel: string
  unitsPerPack: number
  cycleDays: number
  lastPurchaseMs: number
  note: string
}

export interface MedicinePurchase {
  id: number
  medicineId: number
  medicineName: string
  timestamp: number
  pharmacy: string
  presentation: string
  unitsPerPack: number
  unitLabel: string
  quantity: number
  totalPrice: number
  unitPrice: number
  paymentMethod: PaymentMethod
  receiptPath: string
  note: string
}

export interface GeneralExpense {
  id: number
  timestamp: number
  category: GeneralCategory
  merchant: string
  amount: number
  paymentMethod: PaymentMethod
  tags: string[]
  receiptPath: string
  note: string
}

export interface FixedExpense {
  id: number
  name: string
  defaultAmount: number
  isVariable: boolean
  dueDay: number
  categoryLabel: string
  active: boolean
  reminderEnabled: boolean
  note: string
}

export interface FixedPayment {
  id: number
  fixedId: number
  yearMonth: string
  timestamp: number
  amount: number
  paymentMethod: PaymentMethod
  receiptPath: string
  note: string
}

export interface LaundryPile {
  id: number
  name: string
  colorHex: string
  sortOrder: number
}

export interface LaundryGarment {
  id: number
  name: string
  unitMode: 'PIEZA' | 'PAR'
  defaultUnitPrice: number
  sortOrder: number
}

export interface LaundryOrderItem {
  id: number
  orderId: number
  pileId: number
  pileName: string
  garmentId: number
  garmentName: string
  unitMode: 'PIEZA' | 'PAR'
  qtySent: number
  qtyReturned: number
}

export interface LaundryOrder {
  id: number
  timestamp: number
  status: LaundryStatus
  pricingMode: LaundryPricingMode
  weightKg: number
  rate: number
  totalCost: number
  paymentMethod: PaymentMethod
  receiptPath: string
  note: string
  pickupTimestamp: number
  items: LaundryOrderItem[]
}

export interface Contact {
  id: number
  name: string
  initials: string
  colorHex: string
  phoneOrAlias: string
  photoPath: string
  note: string
  createdMs: number
}

export interface TransferSettlement {
  id: number
  transferId: number
  timestamp: number
  amount: number
  note: string
}

export interface TransferRecord {
  id: number
  contactId: number
  contactName: string
  timestamp: number
  kind: TransferKind
  sharedCategory: string
  amount: number
  fee: number
  paymentMethod: PaymentMethod
  status: 'PENDIENTE' | 'LIQUIDADO'
  receiptPath: string
  note: string
  settlements: TransferSettlement[]
}

export interface IncomeRecord {
  id: number
  timestamp: number
  source: string
  amount: number
  paymentMethod: PaymentMethod
  note: string
}

export interface ScheduledPayment {
  id: number
  title: string
  description: string
  amount: number
  payee: string
  dueTimestamp: number
  recurrence: PaymentRecurrence
  persistent: boolean
  status: ScheduledPaymentStatus
  notifActive: boolean
  snoozeUntilMs: number
  createdMs: number
}

export interface SavingsGoal {
  id: number
  name: string
  targetAmount: number
  savedAmount: number
  colorHex: string
  monthlyPlan: number
  deadlineMs: number
  note: string
  createdMs: number
}

export interface SavingsContribution {
  id: number
  goalId: number
  timestamp: number
  amount: number
  note: string
}

export interface QuickTemplate {
  id: number
  name: string
  kind: TemplateKind
  payloadJson: string
  colorHex: string
  createdMs: number
}

export interface BasketItem {
  id: number
  name: string
  unitLabel: string
  lastPurchaseMs: number
  note: string
}

export interface BasketPurchase {
  id: number
  itemId: number
  itemName: string
  timestamp: number
  store: string
  quantity: number
  totalPrice: number
  unitPrice: number
  unitLabel: string
  paymentMethod: PaymentMethod
  note: string
}

export interface WalletSettings {
  userName: string
  cardBalance: number
  cashBalance: number
  monthlyBudget: number
  kooxBalance: number
  kooxGeneralFare: number
  kooxPreferentialFare: number
  kooxUsePreferential: boolean
  kooxLowThreshold: number
  kooxLastPaidRideMs: number
  privacyMasked: boolean
  securityEnabled: boolean
  securityPinHash: string
  securityPinSalt: string
  onboardingCompleted: boolean
  remindersEnabled: boolean
  reminderDaysBefore: number
  includeLoansInTotals: boolean
  weeklySummaryEnabled: boolean
  weeklySummaryHour: number
  cashOpeningBalance: number
  cashOpeningMs: number
  cashLastAuditMs: number
  cashLastDiff: number
  budgetTiendita: number
  budgetOxxo: number
  budgetSuper: number
  budgetCenas: number
  budgetTransport: number
  budgetMedicine: number
  budgetLaundry: number
  budgetFixed: number
  budgetTransfers: number
  onboardingChecklistDismissed: boolean
  backupReminderEnabled: boolean
  lastBackupMs: number
  pinFailedAttempts: number
  pinLockoutUntilMs: number
}

export interface WalletData {
  settings: WalletSettings
  routes: TransportRoute[]
  trips: TransportTrip[]
  medicines: Medicine[]
  medicinePurchases: MedicinePurchase[]
  generalExpenses: GeneralExpense[]
  fixedExpenses: FixedExpense[]
  fixedPayments: FixedPayment[]
  laundryPiles: LaundryPile[]
  laundryGarments: LaundryGarment[]
  laundryOrders: LaundryOrder[]
  contacts: Contact[]
  transfers: TransferRecord[]
  incomes: IncomeRecord[]
  scheduledPayments: ScheduledPayment[]
  savingsGoals: SavingsGoal[]
  savingsContributions: SavingsContribution[]
  quickTemplates: QuickTemplate[]
  basketItems: BasketItem[]
  basketPurchases: BasketPurchase[]
  updatedMs: number
}

export interface UnifiedEntry {
  uid: string
  sourceId: number
  module: WalletModule
  subCategory: string
  title: string
  subtitle: string
  timestamp: number
  amount: number
  isIncome: boolean
  paymentMethod: PaymentMethod | null
  personOrPile: string
  placeOrRoute: string
  tags: string[]
  countsAsExpense: boolean
  accentColor: string
}

export interface SearchFilter {
  query: string
  module: WalletModule | null
  startMs: number | null
  endMs: number | null
  minAmount: number | null
  maxAmount: number | null
  paymentMethod: PaymentMethod | null
  personOrPile: string | null
  sort: SortOption
}

export interface AlertItem {
  id: string
  title: string
  detail: string
  color: string
  route: AppRoute
}

export interface ChartPoint {
  label: string
  value: number
  secondary?: string
  timestamp?: number
}

export interface BarSlice {
  label: string
  value: number
  color: string
  subtitle?: string
}

export interface EncryptedEnvelope {
  crypto_version: number
  kdf_salt: string
  kdf_iterations: number
  wrapped_dek: string
  wrapped_dek_iv: string
  recovery_salt: string
  recovery_wrapped_dek: string
  recovery_wrapped_dek_iv: string
  updated_at: string
}

export interface EncryptedSnapshotRow {
  ciphertext: string
  iv: string
  schema_version: number
  revision: number
  client_updated_ms: number
  updated_at?: string
}

export interface UndoState {
  id: string
  message: string
  snapshot: WalletData
  expiresAt: number
}

export type QuickEntryMode = 'GASTO' | 'INGRESO' | 'RECARGA_KOOX' | 'VIAJE_KOOX'

export interface SyncStatus {
  mode: 'local' | 'supabase'
  connected: boolean
  userEmail: string | null
  userId: string | null
  vaultUnlocked: boolean
  hasCloudVault: boolean
  syncing: boolean
  lastSyncedMs: number
  lastError: string | null
  pendingPush: boolean
  realtimeConnected: boolean
  deviceTrusted: boolean
}
