import type { EncryptedEnvelope, EncryptedSnapshotRow, WalletData } from '../types/wallet'
import { APP_CONFIG, createEmptyWalletData, defaultGarments, defaultRoutes, defaultSettings } from './config'
import { cryptoEngine } from './crypto'
import { supabaseClient } from './supabase'

export function normalizeWalletData(raw: Partial<WalletData> | null | undefined): WalletData {
  const empty = createEmptyWalletData()
  if (!raw) return empty
  return {
    settings: { ...defaultSettings(), ...(raw.settings ?? {}) },
    routes: Array.isArray(raw.routes) && raw.routes.length > 0 ? raw.routes : defaultRoutes(),
    trips: Array.isArray(raw.trips) ? raw.trips : [],
    medicines: Array.isArray(raw.medicines) ? raw.medicines : [],
    medicinePurchases: Array.isArray(raw.medicinePurchases) ? raw.medicinePurchases : [],
    generalExpenses: Array.isArray(raw.generalExpenses) ? raw.generalExpenses : [],
    fixedExpenses: Array.isArray(raw.fixedExpenses) ? raw.fixedExpenses : [],
    fixedPayments: Array.isArray(raw.fixedPayments) ? raw.fixedPayments : [],
    laundryPiles: Array.isArray(raw.laundryPiles) ? raw.laundryPiles : [],
    laundryGarments:
      Array.isArray(raw.laundryGarments) && raw.laundryGarments.length > 0
        ? raw.laundryGarments
        : defaultGarments(),
    laundryOrders: Array.isArray(raw.laundryOrders) ? raw.laundryOrders : [],
    contacts: Array.isArray(raw.contacts) ? raw.contacts : [],
    transfers: Array.isArray(raw.transfers) ? raw.transfers : [],
    incomes: Array.isArray(raw.incomes) ? raw.incomes : [],
    scheduledPayments: Array.isArray(raw.scheduledPayments) ? raw.scheduledPayments : [],
    savingsGoals: Array.isArray(raw.savingsGoals) ? raw.savingsGoals : [],
    savingsContributions: Array.isArray(raw.savingsContributions) ? raw.savingsContributions : [],
    quickTemplates: Array.isArray(raw.quickTemplates) ? raw.quickTemplates : [],
    basketItems: Array.isArray(raw.basketItems) ? raw.basketItems : [],
    basketPurchases: Array.isArray(raw.basketPurchases) ? raw.basketPurchases : [],
    updatedMs: typeof raw.updatedMs === 'number' ? raw.updatedMs : Date.now(),
  }
}

export function loadLocalWalletData(): WalletData {
  try {
    const raw = localStorage.getItem(APP_CONFIG.storageKeys.localData)
    if (!raw) return createEmptyWalletData()
    return normalizeWalletData(JSON.parse(raw) as Partial<WalletData>)
  } catch {
    return createEmptyWalletData()
  }
}

export function saveLocalWalletData(data: WalletData): void {
  try {
    localStorage.setItem(APP_CONFIG.storageKeys.localData, JSON.stringify(data))
  } catch {
    // Ignore storage quota errors
  }
}

export function clearLocalWalletData(): void {
  localStorage.removeItem(APP_CONFIG.storageKeys.localData)
  localStorage.removeItem(APP_CONFIG.storageKeys.pendingCloudSync)
}

export function setPendingCloudSync(pending: boolean): void {
  try {
    if (pending) localStorage.setItem(APP_CONFIG.storageKeys.pendingCloudSync, '1')
    else localStorage.removeItem(APP_CONFIG.storageKeys.pendingCloudSync)
  } catch {
    // Ignore
  }
}

export function hasPendingCloudSync(): boolean {
  return localStorage.getItem(APP_CONFIG.storageKeys.pendingCloudSync) === '1'
}

// -------- Supabase Zero-Knowledge E2EE Cloud Vault --------

export async function fetchCloudEnvelope(userId: string): Promise<EncryptedEnvelope | null> {
  if (!supabaseClient) return null
  const { data, error } = await supabaseClient
    .from('user_vaults')
    .select(
      'crypto_version, kdf_salt, kdf_iterations, wrapped_dek, wrapped_dek_iv, recovery_salt, recovery_wrapped_dek, recovery_wrapped_dek_iv, updated_at'
    )
    .eq('user_id', userId)
    .maybeSingle()
  if (error) throw error
  return data ? (data as EncryptedEnvelope) : null
}

export async function saveCloudEnvelope(userId: string, envelope: EncryptedEnvelope): Promise<void> {
  if (!supabaseClient) throw new Error('Supabase no está configurado.')
  const { error } = await supabaseClient.from('user_vaults').upsert(
    {
      user_id: userId,
      crypto_version: envelope.crypto_version,
      kdf_salt: envelope.kdf_salt,
      kdf_iterations: envelope.kdf_iterations,
      wrapped_dek: envelope.wrapped_dek,
      wrapped_dek_iv: envelope.wrapped_dek_iv,
      recovery_salt: envelope.recovery_salt,
      recovery_wrapped_dek: envelope.recovery_wrapped_dek,
      recovery_wrapped_dek_iv: envelope.recovery_wrapped_dek_iv,
    },
    { onConflict: 'user_id' }
  )
  if (error) throw error
}

export async function fetchCloudSnapshot(userId: string): Promise<EncryptedSnapshotRow | null> {
  if (!supabaseClient) return null
  const { data, error } = await supabaseClient
    .from('encrypted_wallet_snapshots')
    .select('ciphertext, iv, schema_version, revision, client_updated_ms, updated_at')
    .eq('user_id', userId)
    .maybeSingle()
  if (error) throw error
  return data ? (data as EncryptedSnapshotRow) : null
}

export async function pushEncryptedCloudSnapshot(
  userId: string,
  dek: CryptoKey,
  walletData: WalletData,
  revision = 1
): Promise<void> {
  if (!supabaseClient) throw new Error('Supabase no está configurado.')
  const blob = await cryptoEngine.encryptJson(dek, walletData)
  const { error } = await supabaseClient.from('encrypted_wallet_snapshots').upsert(
    {
      user_id: userId,
      ciphertext: blob.ciphertext,
      iv: blob.iv,
      schema_version: APP_CONFIG.schemaVersion,
      revision,
      client_updated_ms: walletData.updatedMs,
    },
    { onConflict: 'user_id' }
  )
  if (error) throw error
  setPendingCloudSync(false)
}

export async function pullAndDecryptCloudSnapshot(
  userId: string,
  dek: CryptoKey
): Promise<{ data: WalletData; revision: number; clientUpdatedMs: number } | null> {
  const row = await fetchCloudSnapshot(userId)
  if (!row) return null
  const decrypted = await cryptoEngine.decryptJson<WalletData>(dek, {
    ciphertext: row.ciphertext,
    iv: row.iv,
  })
  return {
    data: normalizeWalletData(decrypted),
    revision: Number(row.revision) || 1,
    clientUpdatedMs: Number(row.client_updated_ms) || 0,
  }
}
