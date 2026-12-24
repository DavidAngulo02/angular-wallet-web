import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  APP_CONFIG,
  createEmptyWalletData,
  TRANSFER_KIND_META,
} from '../core/config'
import { cryptoEngine } from '../core/crypto'
import {
  clearTrustedDeviceDek,
  loadTrustedDeviceDek,
  saveTrustedDeviceDek,
} from '../core/deviceKeyStore'
import {
  activeKooxFare,
  initialsFromName,
  isCardMethod,
  nextId,
} from '../core/format'
import {
  clearPaymentNotificationMark,
  computeNextDueMs,
  notifyDuePayments,
} from '../core/notifications'
import { clearAllReceiptsLocal, deleteReceiptLocal } from '../core/receipts'
import {
  clearLocalWalletData,
  fetchCloudEnvelope,
  hasPendingCloudSync,
  loadLocalWalletData,
  normalizeWalletData,
  pullAndDecryptCloudSnapshot,
  pushEncryptedCloudSnapshot,
  saveCloudEnvelope,
  saveLocalWalletData,
  setPendingCloudSync,
} from '../core/repository'
import { isSupabaseConfigured, supabaseClient } from '../core/supabase'
import {
  KOOX_TRANSFER_WINDOW_MS,
  type BasketItem,
  type BasketPurchase,
  type Contact,
  type EncryptedEnvelope,
  type EncryptedSnapshotRow,
  type FixedExpense,
  type GeneralCategory,
  type GeneralExpense,
  type IncomeRecord,
  type LaundryGarment,
  type LaundryOrder,
  type LaundryOrderItem,
  type LaundryPile,
  type LaundryPricingMode,
  type LaundryStatus,
  type Medicine,
  type PaymentMethod,
  type PaymentRecurrence,
  type QuickTemplate,
  type SavingsGoal,
  type ScheduledPayment,
  type SyncStatus,
  type TemplateKind,
  type TransferKind,
  type TransportMode,
  type TransportRoute,
  type TransportTrip,
  type UndoState,
  type WalletData,
  type WalletSettings,
} from '../types/wallet'

function applyBalanceDelta(
  settings: WalletSettings,
  method: PaymentMethod,
  delta: number
): WalletSettings {
  if (method === 'KOOX') {
    return { ...settings, kooxBalance: Math.max(0, +(settings.kooxBalance + delta).toFixed(2)) }
  }
  if (method === 'EFECTIVO') {
    return { ...settings, cashBalance: +(settings.cashBalance + delta).toFixed(2) }
  }
  if (isCardMethod(method)) {
    return { ...settings, cardBalance: +(settings.cardBalance + delta).toFixed(2) }
  }
  return settings
}

function recomputeLastKooxRideMs(trips: TransportTrip[]): number {
  let latest = 0
  for (const t of trips) {
    if (
      t.type === 'RIDE' &&
      !t.isFreeTransfer &&
      (t.mode === 'KOOX_TRONCAL' || t.mode === 'KOOX_ALIMENTADORA') &&
      t.timestamp > latest
    ) {
      latest = t.timestamp
    }
  }
  return latest
}

export function useWallet() {
  const [data, setData] = useState<WalletData>(() => loadLocalWalletData())
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [undo, setUndo] = useState<UndoState | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [unlocked, setUnlocked] = useState(() => {
    const initial = loadLocalWalletData()
    return !initial.settings.securityEnabled || !initial.settings.securityPinHash
  })

  // Cloud E2EE Vault state
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured)
  const [passwordRecovery, setPasswordRecovery] = useState(false)
  const [localOnlyMode, setLocalOnlyMode] = useState(
    () => localStorage.getItem('awp_local_only_v1') === '1'
  )
  const [recoveryKeyToReveal, setRecoveryKeyToReveal] = useState<string | null>(null)
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({
    mode: isSupabaseConfigured ? 'supabase' : 'local',
    connected: isSupabaseConfigured,
    userEmail: null,
    userId: null,
    vaultUnlocked: false,
    hasCloudVault: false,
    syncing: false,
    lastSyncedMs: 0,
    lastError: null,
    pendingPush: hasPendingCloudSync(),
    realtimeConnected: false,
    deviceTrusted: false,
  })
  const [cloudEnvelope, setCloudEnvelope] = useState<EncryptedEnvelope | null>(null)
  const dekRef = useRef<CryptoKey | null>(null)
  const revisionRef = useRef<number>(1)
  const lastPushClientUpdatedMsRef = useRef<number>(0)
  const pullInFlightRef = useRef<boolean>(false)
  const lastForegroundPullMsRef = useRef<number>(0)
  const pushTimerRef = useRef<number | null>(null)
  const undoTimerRef = useRef<number | null>(null)
  const toastTimerRef = useRef<number | null>(null)
  const dataRef = useRef(data)
  dataRef.current = data

  const showToast = useCallback((msg: string) => {
    setToast(msg)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800)
  }, [])

  const scheduleCloudPush = useCallback((nextData: WalletData) => {
    const uid = syncStatus.userId
    const dek = dekRef.current
    if (!supabaseClient || !uid || !dek) return
    setPendingCloudSync(true)
    setSyncStatus((s) => ({ ...s, pendingPush: true }))
    if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current)
    pushTimerRef.current = window.setTimeout(async () => {
      pushTimerRef.current = null
      try {
        setSyncStatus((s) => ({ ...s, syncing: true, lastError: null }))
        const nextRev = revisionRef.current + 1
        lastPushClientUpdatedMsRef.current = nextData.updatedMs
        await pushEncryptedCloudSnapshot(uid, dek, nextData, nextRev)
        revisionRef.current = nextRev
        setSyncStatus((s) => ({
          ...s,
          syncing: false,
          lastSyncedMs: Date.now(),
          pendingPush: false,
          lastError: null,
        }))
      } catch (err) {
        setSyncStatus((s) => ({
          ...s,
          syncing: false,
          lastError: err instanceof Error ? err.message : 'Error al sincronizar en Supabase',
        }))
      }
    }, 900)
  }, [syncStatus.userId])

  const commit = useCallback(
    (updater: (prev: WalletData) => WalletData, undoMessage?: string) => {
      const prev = dataRef.current
      const nextRaw = updater(prev)
      const next: WalletData = { ...nextRaw, updatedMs: Date.now() }
      dataRef.current = next
      setData(next)
      saveLocalWalletData(next)
      scheduleCloudPush(next)

      if (undoMessage) {
        if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current)
        setUndo({
          id: `${Date.now()}`,
          message: undoMessage,
          snapshot: prev,
          expiresAt: Date.now() + 7000,
        })
        undoTimerRef.current = window.setTimeout(() => setUndo(null), 7000)
      }
      return next
    },
    [scheduleCloudPush]
  )

  const performUndo = useCallback(() => {
    if (!undo) return
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current)
    const restored: WalletData = { ...undo.snapshot, updatedMs: Date.now() }
    dataRef.current = restored
    setData(restored)
    saveLocalWalletData(restored)
    scheduleCloudPush(restored)
    setUndo(null)
    showToast('Cambio deshecho')
  }, [undo, scheduleCloudPush, showToast])

  const dismissUndo = useCallback(() => {
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current)
    setUndo(null)
  }, [])

  // Live 90-minute Ko'ox free transfer countdown only while active
  const isFreeTransferActive = useMemo(() => {
    const last = data.settings.kooxLastPaidRideMs
    const elapsed = nowMs - last
    return last > 0 && elapsed >= -5_000 && elapsed < KOOX_TRANSFER_WINDOW_MS
  }, [data.settings.kooxLastPaidRideMs, nowMs])

  const freeTransferMinutesLeft = useMemo(() => {
    if (!isFreeTransferActive) return 0
    const elapsed = Math.max(0, nowMs - data.settings.kooxLastPaidRideMs)
    const left = KOOX_TRANSFER_WINDOW_MS - elapsed
    return Math.max(1, Math.ceil(left / 60_000))
  }, [isFreeTransferActive, nowMs, data.settings.kooxLastPaidRideMs])

  const kooxRidesRemaining = useMemo(() => {
    const fare = activeKooxFare(data.settings)
    if (fare <= 0) return 0
    return Math.max(0, Math.floor(data.settings.kooxBalance / fare))
  }, [data.settings])

  useEffect(() => {
    if (!isFreeTransferActive) return
    const id = window.setInterval(() => setNowMs(Date.now()), 20_000)
    return () => window.clearInterval(id)
  }, [isFreeTransferActive])

  // Check due payment browser notifications on load / payment change
  useEffect(() => {
    if (data.settings.remindersEnabled) {
      void notifyDuePayments(data.scheduledPayments, data.settings.privacyMasked)
    }
  }, [data.scheduledPayments, data.settings.remindersEnabled, data.settings.privacyMasked])

  // Track Supabase Auth session
  useEffect(() => {
    if (!supabaseClient) {
      setAuthReady(true)
      return
    }
    let active = true
    const syncSession = async () => {
      try {
        const { data: sessionData } = await supabaseClient!.auth.getSession()
        if (!active) return
        const user = sessionData.session?.user
        if (!user) {
          dekRef.current = null
          setCloudEnvelope(null)
          setSyncStatus((s) => ({
            ...s,
            userEmail: null,
            userId: null,
            vaultUnlocked: false,
            hasCloudVault: false,
            realtimeConnected: false,
            deviceTrusted: false,
          }))
          return
        }
        const env = await fetchCloudEnvelope(user.id)
        if (!active) return
        setCloudEnvelope(env)

        let autoUnlocked = Boolean(dekRef.current)
        let deviceTrusted = false
        let pulledMs = 0

        if (env && !dekRef.current) {
          const fp = await cryptoEngine.getVaultFingerprint(env)
          const savedDek = await loadTrustedDeviceDek(user.id, fp)
          if (!active) return
          if (savedDek) {
            try {
              const pulled = await pullAndDecryptCloudSnapshot(user.id, savedDek)
              if (!active) return
              dekRef.current = savedDek
              autoUnlocked = true
              deviceTrusted = true
              pulledMs = Date.now()
              if (pulled) {
                revisionRef.current = pulled.revision
                const local = dataRef.current
                const localHasEntries =
                  local.generalExpenses.length + local.trips.length + local.laundryOrders.length + local.medicinePurchases.length > 0
                if (!localHasEntries || pulled.clientUpdatedMs >= local.updatedMs) {
                  dataRef.current = pulled.data
                  setData(pulled.data)
                  saveLocalWalletData(pulled.data)
                } else {
                  lastPushClientUpdatedMsRef.current = local.updatedMs
                  await pushEncryptedCloudSnapshot(user.id, savedDek, local, pulled.revision + 1)
                  revisionRef.current = pulled.revision + 1
                }
              }
            } catch {
              await clearTrustedDeviceDek(user.id)
              dekRef.current = null
              autoUnlocked = false
              deviceTrusted = false
            }
          }
        }

        setSyncStatus((s) => ({
          ...s,
          userEmail: user.email ?? null,
          userId: user.id,
          hasCloudVault: Boolean(env),
          vaultUnlocked: autoUnlocked ? true : s.vaultUnlocked,
          deviceTrusted: deviceTrusted || s.deviceTrusted,
          lastSyncedMs: pulledMs || s.lastSyncedMs,
          lastError: null,
        }))
      } catch (err) {
        if (!active) return
        setSyncStatus((s) => ({
          ...s,
          lastError: err instanceof Error ? err.message : 'No se pudo consultar la bóveda',
        }))
      } finally {
        if (active) setAuthReady(true)
      }
    }
    void syncSession()
    const { data: listener } = supabaseClient.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setPasswordRecovery(true)
      }
      void syncSession()
    })
    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [])

  // Apply remote encrypted snapshot safely (ignoring self-echo and protecting pending local edits)
  const applyRemoteSnapshotRow = useCallback(
    async (row: Partial<EncryptedSnapshotRow> | null | undefined, source: 'realtime' | 'foreground') => {
      const uid = syncStatus.userId
      const dek = dekRef.current
      if (!uid || !dek) return
      if (hasPendingCloudSync() || pushTimerRef.current !== null) return
      if (pullInFlightRef.current) return

      const remoteRev = Number(row?.revision) || 0
      const remoteUpdatedMs = Number(row?.client_updated_ms) || 0
      if (remoteUpdatedMs > 0 && remoteUpdatedMs === lastPushClientUpdatedMsRef.current) return
      if (remoteRev > 0 && remoteRev <= revisionRef.current && remoteUpdatedMs <= dataRef.current.updatedMs) {
        return
      }

      pullInFlightRef.current = true
      try {
        let nextData: WalletData | null = null
        let nextRev = remoteRev
        let nextUpdatedMs = remoteUpdatedMs

        if (row?.ciphertext && row?.iv) {
          const decrypted = await cryptoEngine.decryptJson<WalletData>(dek, {
            ciphertext: row.ciphertext,
            iv: row.iv,
          })
          nextData = normalizeWalletData(decrypted)
        } else {
          const pulled = await pullAndDecryptCloudSnapshot(uid, dek)
          if (!pulled) return
          nextData = pulled.data
          nextRev = pulled.revision
          nextUpdatedMs = pulled.clientUpdatedMs
        }

        // Re-check local pending edits after async decryption
        if (hasPendingCloudSync() || pushTimerRef.current !== null) return
        if (nextUpdatedMs > 0 && nextUpdatedMs === lastPushClientUpdatedMsRef.current) return
        if (nextRev <= revisionRef.current && nextUpdatedMs <= dataRef.current.updatedMs) return

        revisionRef.current = Math.max(revisionRef.current, nextRev || 1)
        dataRef.current = nextData
        setData(nextData)
        saveLocalWalletData(nextData)
        setNowMs(Date.now())
        setSyncStatus((s) => ({
          ...s,
          lastSyncedMs: Date.now(),
          lastError: null,
        }))
        if (source === 'realtime') {
          showToast('Datos actualizados en vivo')
        }
      } catch (err) {
        setSyncStatus((s) => ({
          ...s,
          lastError: err instanceof Error ? err.message : 'Error al recibir actualización en vivo',
        }))
      } finally {
        pullInFlightRef.current = false
      }
    },
    [syncStatus.userId, showToast]
  )

  const pullLatestInBackground = useCallback(async () => {
    const uid = syncStatus.userId
    const dek = dekRef.current
    if (!uid || !dek) return
    if (hasPendingCloudSync() || pushTimerRef.current !== null) {
      scheduleCloudPush(dataRef.current)
      return
    }
    const now = Date.now()
    if (now - lastForegroundPullMsRef.current < 1500) return
    lastForegroundPullMsRef.current = now
    if (pullInFlightRef.current) return

    pullInFlightRef.current = true
    try {
      const pulled = await pullAndDecryptCloudSnapshot(uid, dek)
      if (!pulled) return
      if (hasPendingCloudSync() || pushTimerRef.current !== null) return
      if (pulled.clientUpdatedMs > 0 && pulled.clientUpdatedMs === lastPushClientUpdatedMsRef.current) return
      if (pulled.revision > revisionRef.current || pulled.clientUpdatedMs > dataRef.current.updatedMs) {
        revisionRef.current = Math.max(revisionRef.current, pulled.revision)
        dataRef.current = pulled.data
        setData(pulled.data)
        saveLocalWalletData(pulled.data)
        setSyncStatus((s) => ({
          ...s,
          lastSyncedMs: Date.now(),
          lastError: null,
        }))
        showToast('Datos sincronizados')
      }
    } catch {
      // Silent on background pull to avoid noisy errors when waking offline
    } finally {
      pullInFlightRef.current = false
    }
  }, [syncStatus.userId, scheduleCloudPush, showToast])

  // Supabase Realtime subscription + iOS PWA foreground resume pull
  useEffect(() => {
    const uid = syncStatus.userId
    if (!supabaseClient || !uid || !syncStatus.vaultUnlocked) {
      setSyncStatus((s) => (s.realtimeConnected ? { ...s, realtimeConnected: false } : s))
      return
    }

    const client = supabaseClient
    const channel = client
      .channel(`wallet-snapshot:${uid}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'encrypted_wallet_snapshots',
          filter: `user_id=eq.${uid}`,
        },
        (payload) => {
          if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
            void applyRemoteSnapshotRow(payload.new as Partial<EncryptedSnapshotRow>, 'realtime')
          }
        }
      )
      .subscribe((status) => {
        setSyncStatus((s) => ({
          ...s,
          realtimeConnected: status === 'SUBSCRIBED',
        }))
      })

    const onResume = () => {
      if (document.visibilityState === 'hidden') return
      setNowMs(Date.now())
      void pullLatestInBackground()
    }
    const onOnline = () => {
      setNowMs(Date.now())
      if (hasPendingCloudSync() && dekRef.current) {
        scheduleCloudPush(dataRef.current)
      } else {
        void pullLatestInBackground()
      }
    }

    document.addEventListener('visibilitychange', onResume)
    window.addEventListener('pageshow', onResume)
    window.addEventListener('focus', onResume)
    window.addEventListener('online', onOnline)

    return () => {
      document.removeEventListener('visibilitychange', onResume)
      window.removeEventListener('pageshow', onResume)
      window.removeEventListener('focus', onResume)
      window.removeEventListener('online', onOnline)
      void client.removeChannel(channel)
      setSyncStatus((s) => (s.realtimeConnected ? { ...s, realtimeConnected: false } : s))
    }
  }, [syncStatus.userId, syncStatus.vaultUnlocked, applyRemoteSnapshotRow, pullLatestInBackground, scheduleCloudPush])

  // Cloud Auth + Zero-Knowledge E2EE Vault methods
  const signInCloud = useCallback(async (email: string, password: string) => {
    if (!supabaseClient) throw new Error('Configura VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY para usar la nube.')
    const { error } = await supabaseClient.auth.signInWithPassword({ email: email.trim(), password })
    if (error) throw error
  }, [])

  const signUpCloud = useCallback(async (email: string, password: string) => {
    if (!supabaseClient) throw new Error('Configura VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY para usar la nube.')
    const { data: res, error } = await supabaseClient.auth.signUp({
      email: email.trim(),
      password,
      options: { emailRedirectTo: window.location.origin },
    })
    if (error) throw error
    return { needsConfirm: !res.session }
  }, [])

  const signOutCloud = useCallback(async () => {
    dekRef.current = null
    setCloudEnvelope(null)
    setRecoveryKeyToReveal(null)
    setPasswordRecovery(false)
    if (supabaseClient) {
      await supabaseClient.auth.signOut()
    }
    setSyncStatus((s) => ({
      ...s,
      userEmail: null,
      userId: null,
      vaultUnlocked: false,
      hasCloudVault: false,
      realtimeConnected: false,
      deviceTrusted: false,
    }))
    showToast('Sesión de nube cerrada')
  }, [showToast])

  const forgetThisDevice = useCallback(async () => {
    const uid = syncStatus.userId
    if (!uid) return
    await clearTrustedDeviceDek(uid)
    setSyncStatus((s) => ({ ...s, deviceTrusted: false }))
    showToast('Este dispositivo volverá a pedir frase maestra')
  }, [syncStatus.userId, showToast])

  const requestPasswordReset = useCallback(async (email: string) => {
    if (!supabaseClient) throw new Error('Supabase no está configurado.')
    const { error } = await supabaseClient.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: window.location.origin,
    })
    if (error) throw error
  }, [])

  const updateAccountPassword = useCallback(async (newPassword: string) => {
    if (!supabaseClient) throw new Error('Supabase no está configurado.')
    const { error } = await supabaseClient.auth.updateUser({ password: newPassword })
    if (error) throw error
    setPasswordRecovery(false)
  }, [])

  const continueLocalOnly = useCallback(() => {
    localStorage.setItem('awp_local_only_v1', '1')
    setLocalOnlyMode(true)
  }, [])

  const exitLocalOnly = useCallback(() => {
    localStorage.removeItem('awp_local_only_v1')
    setLocalOnlyMode(false)
  }, [])

  const confirmRecoverySaved = useCallback(() => {
    setRecoveryKeyToReveal(null)
  }, [])

  const createCloudVault = useCallback(async (masterPassphrase: string): Promise<string> => {
    const uid = syncStatus.userId
    if (!uid) throw new Error('Inicia sesión en Supabase primero.')
    if (masterPassphrase.trim().length < 8) {
      throw new Error('La frase maestra debe tener al menos 8 caracteres.')
    }
    setSyncStatus((s) => ({ ...s, syncing: true, lastError: null }))
    try {
      const { envelope, dek, recoveryKey } = await cryptoEngine.createEnvelope(masterPassphrase)
      await saveCloudEnvelope(uid, envelope)
      lastPushClientUpdatedMsRef.current = dataRef.current.updatedMs
      await pushEncryptedCloudSnapshot(uid, dek, dataRef.current, 1)
      const fp = await cryptoEngine.getVaultFingerprint(envelope)
      const saved = await saveTrustedDeviceDek(uid, dek, fp)
      dekRef.current = dek
      revisionRef.current = 1
      setCloudEnvelope(envelope)
      setRecoveryKeyToReveal(recoveryKey)
      setSyncStatus((s) => ({
        ...s,
        syncing: false,
        hasCloudVault: true,
        vaultUnlocked: true,
        deviceTrusted: saved,
        lastSyncedMs: Date.now(),
        pendingPush: false,
      }))
      showToast('Bóveda E2EE creada y sincronizada')
      return recoveryKey
    } catch (err) {
      setSyncStatus((s) => ({
        ...s,
        syncing: false,
        lastError: err instanceof Error ? err.message : 'Error al crear bóveda',
      }))
      throw err
    }
  }, [syncStatus.userId, showToast])

  const unlockCloudVault = useCallback(async (secret: string, useRecovery = false) => {
    const uid = syncStatus.userId
    if (!uid || !cloudEnvelope) throw new Error('No se encontró la bóveda en Supabase.')
    setSyncStatus((s) => ({ ...s, syncing: true, lastError: null }))
    try {
      const dek = useRecovery
        ? await cryptoEngine.unlockWithRecoveryKey(cloudEnvelope, secret)
        : await cryptoEngine.unlockWithPassphrase(cloudEnvelope, secret)
      dekRef.current = dek
      const pulled = await pullAndDecryptCloudSnapshot(uid, dek)
      if (pulled) {
        revisionRef.current = pulled.revision
        const local = dataRef.current
        const localHasEntries =
          local.generalExpenses.length + local.trips.length + local.laundryOrders.length + local.medicinePurchases.length > 0
        if (!localHasEntries || pulled.clientUpdatedMs >= local.updatedMs) {
          dataRef.current = pulled.data
          setData(pulled.data)
          saveLocalWalletData(pulled.data)
        } else {
          lastPushClientUpdatedMsRef.current = local.updatedMs
          await pushEncryptedCloudSnapshot(uid, dek, local, pulled.revision + 1)
          revisionRef.current = pulled.revision + 1
        }
      } else {
        lastPushClientUpdatedMsRef.current = dataRef.current.updatedMs
        await pushEncryptedCloudSnapshot(uid, dek, dataRef.current, 1)
        revisionRef.current = 1
      }
      const fp = await cryptoEngine.getVaultFingerprint(cloudEnvelope)
      const saved = await saveTrustedDeviceDek(uid, dek, fp)
      setSyncStatus((s) => ({
        ...s,
        syncing: false,
        vaultUnlocked: true,
        deviceTrusted: saved,
        lastSyncedMs: Date.now(),
        pendingPush: false,
      }))
      showToast('Bóveda E2EE desbloqueada y dispositivo recordado')
    } catch (err) {
      setSyncStatus((s) => ({
        ...s,
        syncing: false,
        lastError: err instanceof Error ? err.message : 'Error al descifrar',
      }))
      throw err
    }
  }, [syncStatus.userId, cloudEnvelope, showToast])

  const syncNowCloud = useCallback(async () => {
    const uid = syncStatus.userId
    const dek = dekRef.current
    if (!uid || !dek) throw new Error('Desbloquea primero tu bóveda E2EE.')
    setSyncStatus((s) => ({ ...s, syncing: true, lastError: null }))
    try {
      const pulled = await pullAndDecryptCloudSnapshot(uid, dek)
      if (pulled && !hasPendingCloudSync() && pulled.clientUpdatedMs > dataRef.current.updatedMs) {
        revisionRef.current = pulled.revision
        dataRef.current = pulled.data
        setData(pulled.data)
        saveLocalWalletData(pulled.data)
        showToast('Datos actualizados desde la nube')
      } else {
        const nextRev = Math.max(revisionRef.current, pulled?.revision ?? 0) + 1
        lastPushClientUpdatedMsRef.current = dataRef.current.updatedMs
        await pushEncryptedCloudSnapshot(uid, dek, dataRef.current, nextRev)
        revisionRef.current = nextRev
        showToast('Copia cifrada subida a Supabase')
      }
      setSyncStatus((s) => ({
        ...s,
        syncing: false,
        lastSyncedMs: Date.now(),
        pendingPush: false,
      }))
    } catch (err) {
      setSyncStatus((s) => ({
        ...s,
        syncing: false,
        lastError: err instanceof Error ? err.message : 'Error de sincronización',
      }))
      throw err
    }
  }, [syncStatus.userId, showToast])

  const getReceiptCloudOpts = useCallback(() => {
    if (syncStatus.userId && dekRef.current) {
      return { userId: syncStatus.userId, dek: dekRef.current }
    }
    return undefined
  }, [syncStatus.userId])

  // -------- Settings & Security --------

  const updateSettings = useCallback(
    (patch: Partial<WalletSettings>) => {
      commit((d) => ({ ...d, settings: { ...d.settings, ...patch } }))
    },
    [commit]
  )

  const completeOnboarding = useCallback(
    (opts: { userName?: string; cardBalance?: number; cashBalance?: number; kooxBalance?: number }) => {
      commit((d) => ({
        ...d,
        settings: {
          ...d.settings,
          userName: (opts.userName ?? '').trim(),
          cardBalance: Math.max(0, opts.cardBalance ?? 0),
          cashBalance: Math.max(0, opts.cashBalance ?? 0),
          kooxBalance: Math.max(0, opts.kooxBalance ?? 0),
          onboardingCompleted: true,
        },
      }))
    },
    [commit]
  )

  const setPin = useCallback(async (pin: string) => {
    const salt = cryptoEngine.generatePinSalt()
    const hash = await cryptoEngine.hashPin(pin, salt)
    commit((d) => ({
      ...d,
      settings: {
        ...d.settings,
        securityEnabled: true,
        securityPinSalt: salt,
        securityPinHash: hash,
        pinFailedAttempts: 0,
        pinLockoutUntilMs: 0,
      },
    }))
    showToast('PIN de acceso activado')
  }, [commit, showToast])

  const disablePin = useCallback(() => {
    commit((d) => ({
      ...d,
      settings: {
        ...d.settings,
        securityEnabled: false,
        securityPinHash: '',
        securityPinSalt: '',
        pinFailedAttempts: 0,
        pinLockoutUntilMs: 0,
      },
    }))
    setUnlocked(true)
    showToast('PIN desactivado')
  }, [commit, showToast])

  const verifyUnlockPin = useCallback(async (pin: string): Promise<{ ok: boolean; lockoutSeconds: number }> => {
    const s = dataRef.current.settings
    const now = Date.now()
    if (s.pinLockoutUntilMs > now) {
      return { ok: false, lockoutSeconds: Math.ceil((s.pinLockoutUntilMs - now) / 1000) }
    }
    const ok = await cryptoEngine.verifyPin(pin, s.securityPinSalt, s.securityPinHash)
    if (ok) {
      commit((d) => ({
        ...d,
        settings: { ...d.settings, pinFailedAttempts: 0, pinLockoutUntilMs: 0 },
      }))
      setUnlocked(true)
      return { ok: true, lockoutSeconds: 0 }
    }
    const attempts = s.pinFailedAttempts + 1
    const lockUntil = attempts >= APP_CONFIG.crypto.pinMaxAttempts ? now + APP_CONFIG.crypto.pinLockoutMs : 0
    commit((d) => ({
      ...d,
      settings: {
        ...d.settings,
        pinFailedAttempts: lockUntil ? 0 : attempts,
        pinLockoutUntilMs: lockUntil,
      },
    }))
    return { ok: false, lockoutSeconds: lockUntil ? Math.ceil(APP_CONFIG.crypto.pinLockoutMs / 1000) : 0 }
  }, [commit])

  // -------- General Expenses & Incomes --------

  const addGeneralExpense = useCallback(
    (input: Omit<GeneralExpense, 'id'>) => {
      commit((d) => ({
        ...d,
        generalExpenses: [{ ...input, id: nextId(d.generalExpenses) }, ...d.generalExpenses],
        settings: applyBalanceDelta(d.settings, input.paymentMethod, -input.amount),
      }), 'Gasto guardado')
    },
    [commit]
  )

  const updateGeneralExpense = useCallback(
    (updated: GeneralExpense) => {
      commit((d) => {
        const old = d.generalExpenses.find((g) => g.id === updated.id)
        if (!old) return d
        let settings = applyBalanceDelta(d.settings, old.paymentMethod, old.amount)
        settings = applyBalanceDelta(settings, updated.paymentMethod, -updated.amount)
        return {
          ...d,
          generalExpenses: d.generalExpenses.map((g) => (g.id === updated.id ? updated : g)),
          settings,
        }
      }, 'Gasto actualizado')
    },
    [commit]
  )

  const deleteGeneralExpense = useCallback(
    (id: number) => {
      const target = dataRef.current.generalExpenses.find((g) => g.id === id)
      commit((d) => {
        const old = d.generalExpenses.find((g) => g.id === id)
        if (!old) return d
        return {
          ...d,
          generalExpenses: d.generalExpenses.filter((g) => g.id !== id),
          settings: applyBalanceDelta(d.settings, old.paymentMethod, old.amount),
        }
      }, 'Gasto eliminado')
      if (target?.receiptPath) void deleteReceiptLocal(target.receiptPath, syncStatus.userId)
    },
    [commit, syncStatus.userId]
  )

  const addIncome = useCallback(
    (input: Omit<IncomeRecord, 'id'>) => {
      commit((d) => ({
        ...d,
        incomes: [{ ...input, id: nextId(d.incomes) }, ...d.incomes],
        settings: applyBalanceDelta(d.settings, input.paymentMethod, input.amount),
      }), 'Ingreso registrado')
    },
    [commit]
  )

  const deleteIncome = useCallback(
    (id: number) => {
      commit((d) => {
        const old = d.incomes.find((i) => i.id === id)
        if (!old) return d
        return {
          ...d,
          incomes: d.incomes.filter((i) => i.id !== id),
          settings: applyBalanceDelta(d.settings, old.paymentMethod, -old.amount),
        }
      }, 'Ingreso eliminado')
    },
    [commit]
  )

  // -------- Transport & Ko'ox --------

  const addTransportTrip = useCallback(
    (input: {
      mode: TransportMode
      routeId?: number | null
      routeName: string
      amount: number
      isFreeTransfer?: boolean
      isPreferential?: boolean
      paymentMethod: PaymentMethod
      note?: string
      timestamp?: number
    }) => {
      const ts = input.timestamp ?? Date.now()
      const charge = input.isFreeTransfer ? 0 : input.amount
      setNowMs(Math.max(Date.now(), ts))
      commit((d) => {
        const settings = applyBalanceDelta(d.settings, input.paymentMethod, -charge)
        const isKooxPaid =
          !input.isFreeTransfer &&
          (input.mode === 'KOOX_TRONCAL' || input.mode === 'KOOX_ALIMENTADORA')
        const trip: TransportTrip = {
          id: nextId(d.trips),
          timestamp: ts,
          type: 'RIDE',
          mode: input.mode,
          routeId: input.routeId ?? null,
          routeName: input.routeName,
          amount: charge,
          isFreeTransfer: Boolean(input.isFreeTransfer),
          isPreferential: Boolean(input.isPreferential),
          rechargePlace: '',
          paymentMethod: input.paymentMethod,
          note: input.note ?? '',
          balanceAfter: settings.kooxBalance,
        }
        return {
          ...d,
          trips: [trip, ...d.trips],
          settings: {
            ...settings,
            kooxLastPaidRideMs: isKooxPaid ? Math.max(settings.kooxLastPaidRideMs, ts) : settings.kooxLastPaidRideMs,
          },
        }
      }, input.isFreeTransfer ? 'Transbordo gratis registrado' : 'Viaje registrado')
    },
    [commit]
  )

  const addKooxRecharge = useCallback(
    (input: {
      amount: number
      place: string
      fundFrom?: PaymentMethod // KOOX means apart (no deduction from Tarjeta/Efectivo)
      note?: string
      timestamp?: number
    }) => {
      const ts = input.timestamp ?? Date.now()
      const fund = input.fundFrom ?? 'KOOX'
      commit((d) => {
        let settings = { ...d.settings, kooxBalance: +(d.settings.kooxBalance + input.amount).toFixed(2) }
        if (fund !== 'KOOX') {
          settings = applyBalanceDelta(settings, fund, -input.amount)
        }
        const trip: TransportTrip = {
          id: nextId(d.trips),
          timestamp: ts,
          type: 'RECHARGE',
          mode: 'KOOX_TRONCAL',
          routeId: null,
          routeName: "Recarga Ko'ox",
          amount: input.amount,
          isFreeTransfer: false,
          isPreferential: false,
          rechargePlace: input.place,
          paymentMethod: fund,
          note: input.note ?? '',
          balanceAfter: settings.kooxBalance,
        }
        return { ...d, trips: [trip, ...d.trips], settings }
      }, "Recarga Ko'ox aplicada")
    },
    [commit]
  )

  const updateTransportTrip = useCallback(
    (updated: TransportTrip) => {
      commit((d) => {
        const old = d.trips.find((t) => t.id === updated.id)
        if (!old) return d
        let settings = d.settings
        if (old.type === 'RIDE' && !old.isFreeTransfer) {
          settings = applyBalanceDelta(settings, old.paymentMethod, old.amount)
        }
        if (updated.type === 'RIDE' && !updated.isFreeTransfer) {
          settings = applyBalanceDelta(settings, updated.paymentMethod, -updated.amount)
        }
        const trips = d.trips.map((t) => (t.id === updated.id ? updated : t))
        return {
          ...d,
          trips,
          settings: { ...settings, kooxLastPaidRideMs: recomputeLastKooxRideMs(trips) },
        }
      }, 'Viaje actualizado')
    },
    [commit]
  )

  const deleteTransportTrip = useCallback(
    (id: number) => {
      commit((d) => {
        const old = d.trips.find((t) => t.id === id)
        if (!old) return d
        let settings = d.settings
        if (old.type === 'RIDE' && !old.isFreeTransfer) {
          settings = applyBalanceDelta(settings, old.paymentMethod, old.amount)
        } else if (old.type === 'RECHARGE') {
          settings = { ...settings, kooxBalance: Math.max(0, +(settings.kooxBalance - old.amount).toFixed(2)) }
          if (old.paymentMethod !== 'KOOX') {
            settings = applyBalanceDelta(settings, old.paymentMethod, old.amount)
          }
        }
        const trips = d.trips.filter((t) => t.id !== id)
        return {
          ...d,
          trips,
          settings: { ...settings, kooxLastPaidRideMs: recomputeLastKooxRideMs(trips) },
        }
      }, 'Movimiento de transporte eliminado')
    },
    [commit]
  )

  const addRoute = useCallback(
    (route: Omit<TransportRoute, 'id'>) => {
      commit((d) => ({ ...d, routes: [...d.routes, { ...route, id: nextId(d.routes) }] }))
    },
    [commit]
  )

  // -------- Medicines --------

  const addMedicine = useCallback(
    (med: Omit<Medicine, 'id' | 'lastPurchaseMs'>) => {
      commit((d) => ({
        ...d,
        medicines: [...d.medicines, { ...med, id: nextId(d.medicines), lastPurchaseMs: 0 }],
      }))
      showToast('Medicina agregada')
    },
    [commit, showToast]
  )

  const deleteMedicine = useCallback(
    (id: number) => {
      commit((d) => {
        const child = d.medicinePurchases.filter((p) => p.medicineId === id)
        let settings = d.settings
        for (const p of child) {
          settings = applyBalanceDelta(settings, p.paymentMethod, p.totalPrice)
        }
        return {
          ...d,
          medicines: d.medicines.filter((m) => m.id !== id),
          medicinePurchases: d.medicinePurchases.filter((p) => p.medicineId !== id),
          settings,
        }
      }, 'Medicina eliminada (compras reembolsadas)')
    },
    [commit]
  )

  const addMedicinePurchase = useCallback(
    (input: {
      medicineId: number
      pharmacy: string
      quantity: number
      totalPrice: number
      paymentMethod: PaymentMethod
      receiptPath?: string
      note?: string
      timestamp?: number
    }) => {
      const ts = input.timestamp ?? Date.now()
      commit((d) => {
        const med = d.medicines.find((m) => m.id === input.medicineId)
        if (!med) return d
        const totalUnits = Math.max(1, input.quantity * Math.max(1, med.unitsPerPack))
        const purchase = {
          id: nextId(d.medicinePurchases),
          medicineId: med.id,
          medicineName: med.name,
          timestamp: ts,
          pharmacy: input.pharmacy,
          presentation: med.presentation,
          unitsPerPack: med.unitsPerPack,
          unitLabel: med.unitLabel,
          quantity: input.quantity,
          totalPrice: input.totalPrice,
          unitPrice: input.totalPrice / totalUnits,
          paymentMethod: input.paymentMethod,
          receiptPath: input.receiptPath ?? '',
          note: input.note ?? '',
        }
        return {
          ...d,
          medicinePurchases: [purchase, ...d.medicinePurchases],
          medicines: d.medicines.map((m) =>
            m.id === med.id ? { ...m, lastPurchaseMs: Math.max(m.lastPurchaseMs, ts) } : m
          ),
          settings: applyBalanceDelta(d.settings, input.paymentMethod, -input.totalPrice),
        }
      })
      showToast('Compra de medicina registrada')
    },
    [commit, showToast]
  )

  const deleteMedicinePurchase = useCallback(
    (id: number) => {
      commit((d) => {
        const old = d.medicinePurchases.find((p) => p.id === id)
        if (!old) return d
        const rest = d.medicinePurchases.filter((p) => p.id !== id)
        const latestMs = rest
          .filter((p) => p.medicineId === old.medicineId)
          .reduce((mx, p) => Math.max(mx, p.timestamp), 0)
        return {
          ...d,
          medicinePurchases: rest,
          medicines: d.medicines.map((m) =>
            m.id === old.medicineId ? { ...m, lastPurchaseMs: latestMs } : m
          ),
          settings: applyBalanceDelta(d.settings, old.paymentMethod, old.totalPrice),
        }
      }, 'Compra de medicina eliminada')
    },
    [commit]
  )

  // -------- Fixed Expenses --------

  const addFixedExpense = useCallback(
    (input: Omit<FixedExpense, 'id'>) => {
      commit((d) => ({ ...d, fixedExpenses: [...d.fixedExpenses, { ...input, id: nextId(d.fixedExpenses) }] }))
      showToast('Gasto fijo agregado')
    },
    [commit, showToast]
  )

  const deleteFixedExpense = useCallback(
    (id: number) => {
      commit((d) => {
        const child = d.fixedPayments.filter((p) => p.fixedId === id)
        let settings = d.settings
        for (const p of child) {
          settings = applyBalanceDelta(settings, p.paymentMethod, p.amount)
        }
        return {
          ...d,
          fixedExpenses: d.fixedExpenses.filter((f) => f.id !== id),
          fixedPayments: d.fixedPayments.filter((p) => p.fixedId !== id),
          settings,
        }
      }, 'Gasto fijo eliminado (pagos reembolsados)')
    },
    [commit]
  )

  const payFixedExpense = useCallback(
    (input: { fixedId: number; yearMonth: string; amount: number; paymentMethod: PaymentMethod; note?: string }) => {
      commit((d) => ({
        ...d,
        fixedPayments: [
          {
            id: nextId(d.fixedPayments),
            fixedId: input.fixedId,
            yearMonth: input.yearMonth,
            timestamp: Date.now(),
            amount: input.amount,
            paymentMethod: input.paymentMethod,
            receiptPath: '',
            note: input.note ?? '',
          },
          ...d.fixedPayments,
        ],
        settings: applyBalanceDelta(d.settings, input.paymentMethod, -input.amount),
      }))
      showToast('Pago de gasto fijo registrado')
    },
    [commit, showToast]
  )

  const deleteFixedPayment = useCallback(
    (id: number) => {
      commit((d) => {
        const old = d.fixedPayments.find((p) => p.id === id)
        if (!old) return d
        return {
          ...d,
          fixedPayments: d.fixedPayments.filter((p) => p.id !== id),
          settings: applyBalanceDelta(d.settings, old.paymentMethod, old.amount),
        }
      }, 'Pago fijo eliminado')
    },
    [commit]
  )

  // -------- Laundry --------

  const addLaundryPile = useCallback(
    (name: string, colorHex: string) => {
      commit((d) => ({
        ...d,
        laundryPiles: [
          ...d.laundryPiles,
          { id: nextId(d.laundryPiles), name: name.trim(), colorHex, sortOrder: d.laundryPiles.length },
        ],
      }))
      showToast('Montón agregado')
    },
    [commit, showToast]
  )

  const deleteLaundryPile = useCallback(
    (id: number) => {
      commit((d) => ({ ...d, laundryPiles: d.laundryPiles.filter((p) => p.id !== id) }), 'Montón eliminado')
    },
    [commit]
  )

  const addLaundryGarment = useCallback(
    (name: string, unitMode: 'PIEZA' | 'PAR', defaultUnitPrice = 0) => {
      commit((d) => ({
        ...d,
        laundryGarments: [
          ...d.laundryGarments,
          {
            id: nextId(d.laundryGarments),
            name: name.trim(),
            unitMode,
            defaultUnitPrice,
            sortOrder: d.laundryGarments.length,
          },
        ],
      }))
      showToast('Prenda agregada')
    },
    [commit, showToast]
  )

  const addLaundryOrder = useCallback(
    (input: {
      pricingMode: LaundryPricingMode
      weightKg: number
      rate: number
      totalCost: number
      paymentMethod: PaymentMethod
      note: string
      receiptPath?: string
      items: Omit<LaundryOrderItem, 'id' | 'orderId'>[]
    }) => {
      commit((d) => {
        const orderId = nextId(d.laundryOrders)
        const order: LaundryOrder = {
          id: orderId,
          timestamp: Date.now(),
          status: 'ENVIADA',
          pricingMode: input.pricingMode,
          weightKg: input.weightKg,
          rate: input.rate,
          totalCost: input.totalCost,
          paymentMethod: input.paymentMethod,
          receiptPath: input.receiptPath ?? '',
          note: input.note,
          pickupTimestamp: 0,
          items: input.items.map((it, idx) => ({ ...it, id: idx + 1, orderId })),
        }
        return {
          ...d,
          laundryOrders: [order, ...d.laundryOrders],
          settings: applyBalanceDelta(d.settings, input.paymentMethod, -input.totalCost),
        }
      })
      showToast('Orden de lavandería guardada')
    },
    [commit, showToast]
  )

  const updateLaundryStatus = useCallback(
    (orderId: number, status: LaundryStatus) => {
      commit((d) => ({
        ...d,
        laundryOrders: d.laundryOrders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status,
                pickupTimestamp: status === 'RECOGIDA' ? o.pickupTimestamp || Date.now() : 0,
                items:
                  status === 'RECOGIDA' && o.items.every((i) => i.qtyReturned === 0)
                    ? o.items.map((i) => ({ ...i, qtyReturned: i.qtySent }))
                    : o.items,
              }
            : o
        ),
      }))
    },
    [commit]
  )

  const updateLaundryItemReturned = useCallback(
    (orderId: number, itemId: number, qtyReturned: number) => {
      commit((d) => ({
        ...d,
        laundryOrders: d.laundryOrders.map((o) =>
          o.id !== orderId
            ? o
            : {
                ...o,
                items: o.items.map((it) =>
                  it.id !== itemId
                    ? it
                    : { ...it, qtyReturned: Math.max(0, Math.min(it.qtySent, Math.trunc(qtyReturned))) }
                ),
              }
        ),
      }))
    },
    [commit]
  )

  const deleteLaundryOrder = useCallback(
    (id: number) => {
      commit((d) => {
        const old = d.laundryOrders.find((o) => o.id === id)
        if (!old) return d
        return {
          ...d,
          laundryOrders: d.laundryOrders.filter((o) => o.id !== id),
          settings: applyBalanceDelta(d.settings, old.paymentMethod, old.totalCost),
        }
      }, 'Orden de lavandería eliminada')
    },
    [commit]
  )

  // -------- Contacts & Transfers --------

  const addContact = useCallback(
    (name: string, phoneOrAlias = '', note = ''): Contact => {
      let created: Contact | null = null
      commit((d) => {
        const id = nextId(d.contacts)
        const color = APP_CONFIG.avatarPalette[(id - 1) % APP_CONFIG.avatarPalette.length]
        created = {
          id,
          name: name.trim(),
          initials: initialsFromName(name),
          colorHex: color,
          phoneOrAlias: phoneOrAlias.trim(),
          photoPath: '',
          note: note.trim(),
          createdMs: Date.now(),
        }
        return { ...d, contacts: [...d.contacts, created] }
      })
      showToast('Contacto agregado')
      return created!
    },
    [commit, showToast]
  )

  const addTransfer = useCallback(
    (input: {
      contactId: number
      kind: TransferKind
      sharedCategory?: string
      amount: number
      fee?: number
      paymentMethod: PaymentMethod
      note?: string
    }) => {
      const fee = input.fee ?? 0
      commit((d) => {
        const contact = d.contacts.find((c) => c.id === input.contactId)
        const isIncoming = input.kind === 'PRESTAMO_RECIBIDO'
        const status =
          input.kind === 'PRESTAMO_DADO' || input.kind === 'PRESTAMO_RECIBIDO' ? 'PENDIENTE' : 'LIQUIDADO'
        const delta = isIncoming ? input.amount - fee : -(input.amount + fee)
        return {
          ...d,
          transfers: [
            {
              id: nextId(d.transfers),
              contactId: input.contactId,
              contactName: contact?.name ?? 'Contacto',
              timestamp: Date.now(),
              kind: input.kind,
              sharedCategory: input.sharedCategory ?? '',
              amount: input.amount,
              fee,
              paymentMethod: input.paymentMethod,
              status,
              receiptPath: '',
              note: input.note ?? '',
              settlements: [],
            },
            ...d.transfers,
          ],
          settings: applyBalanceDelta(d.settings, input.paymentMethod, delta),
        }
      })
      showToast('Transferencia registrada')
    },
    [commit, showToast]
  )

  const addTransferSettlement = useCallback(
    (transferId: number, amount: number, note: string, accountMethod?: PaymentMethod | null) => {
      commit((d) => {
        const tr = d.transfers.find((t) => t.id === transferId)
        if (!tr) return d
        const settlement = {
          id: nextId(tr.settlements),
          transferId,
          timestamp: Date.now(),
          amount,
          note,
        }
        const newTotal = tr.settlements.reduce((a, s) => a + s.amount, 0) + amount
        let settings = d.settings
        if (accountMethod) {
          // If I lent money (PRESTAMO_DADO), receiving a settlement INCREASES my balance.
          const delta = tr.kind === 'PRESTAMO_DADO' ? amount : -amount
          settings = applyBalanceDelta(settings, accountMethod, delta)
        }
        return {
          ...d,
          transfers: d.transfers.map((t) =>
            t.id !== transferId
              ? t
              : {
                  ...t,
                  settlements: [...t.settlements, settlement],
                  status: newTotal >= t.amount - 0.01 ? 'LIQUIDADO' : 'PENDIENTE',
                }
          ),
          settings,
        }
      })
      showToast('Abono registrado')
    },
    [commit, showToast]
  )

  const deleteTransfer = useCallback(
    (id: number) => {
      commit((d) => {
        const old = d.transfers.find((t) => t.id === id)
        if (!old) return d
        const isIncoming = old.kind === 'PRESTAMO_RECIBIDO'
        const revert = isIncoming ? -(old.amount - old.fee) : old.amount + old.fee
        return {
          ...d,
          transfers: d.transfers.filter((t) => t.id !== id),
          settings: applyBalanceDelta(d.settings, old.paymentMethod, revert),
        }
      }, 'Transferencia eliminada')
    },
    [commit]
  )

  // -------- Savings Goals --------

  const addSavingsGoal = useCallback(
    (input: Omit<SavingsGoal, 'id' | 'createdMs' | 'savedAmount'>) => {
      commit((d) => ({
        ...d,
        savingsGoals: [
          ...d.savingsGoals,
          { ...input, id: nextId(d.savingsGoals), savedAmount: 0, createdMs: Date.now() },
        ],
      }))
      showToast('Meta de ahorro creada')
    },
    [commit, showToast]
  )

  const contributeSavingsGoal = useCallback(
    (goalId: number, amount: number, note: string, accountMethod?: PaymentMethod | null) => {
      commit((d) => {
        let settings = d.settings
        if (accountMethod) {
          // Depositing into goal deducts from wallet; withdrawing (negative) returns to wallet.
          settings = applyBalanceDelta(settings, accountMethod, -amount)
        }
        return {
          ...d,
          savingsGoals: d.savingsGoals.map((g) =>
            g.id === goalId ? { ...g, savedAmount: Math.max(0, +(g.savedAmount + amount).toFixed(2)) } : g
          ),
          savingsContributions: [
            { id: nextId(d.savingsContributions), goalId, timestamp: Date.now(), amount, note },
            ...d.savingsContributions,
          ],
          settings,
        }
      })
      showToast(amount >= 0 ? 'Abono aplicado a meta' : 'Retiro registrado')
    },
    [commit, showToast]
  )

  const deleteSavingsGoal = useCallback(
    (id: number) => {
      commit((d) => ({
        ...d,
        savingsGoals: d.savingsGoals.filter((g) => g.id !== id),
        savingsContributions: d.savingsContributions.filter((c) => c.goalId !== id),
      }), 'Meta eliminada')
    },
    [commit]
  )

  // -------- Basket Prices --------

  const addBasketItem = useCallback(
    (name: string, unitLabel: string, note = '') => {
      commit((d) => ({
        ...d,
        basketItems: [
          ...d.basketItems,
          { id: nextId(d.basketItems), name: name.trim(), unitLabel: unitLabel.trim() || 'pza', lastPurchaseMs: 0, note },
        ],
      }))
      showToast('Producto agregado a canasta')
    },
    [commit, showToast]
  )

  const addBasketPurchase = useCallback(
    (input: {
      itemId: number
      store: string
      quantity: number
      totalPrice: number
      paymentMethod: PaymentMethod
      note?: string
    }) => {
      const ts = Date.now()
      commit((d) => {
        const item = d.basketItems.find((b) => b.id === input.itemId)
        if (!item) return d
        const purchase: BasketPurchase = {
          id: nextId(d.basketPurchases),
          itemId: item.id,
          itemName: item.name,
          timestamp: ts,
          store: input.store,
          quantity: input.quantity,
          totalPrice: input.totalPrice,
          unitPrice: input.totalPrice / Math.max(0.01, input.quantity),
          unitLabel: item.unitLabel,
          paymentMethod: input.paymentMethod,
          note: input.note ?? '',
        }
        return {
          ...d,
          basketPurchases: [purchase, ...d.basketPurchases],
          basketItems: d.basketItems.map((b) =>
            b.id === item.id ? { ...b, lastPurchaseMs: Math.max(b.lastPurchaseMs, ts) } : b
          ),
        }
      })
      showToast('Precio registrado')
    },
    [commit, showToast]
  )

  const deleteBasketItem = useCallback(
    (id: number) => {
      commit((d) => ({
        ...d,
        basketItems: d.basketItems.filter((b) => b.id !== id),
        basketPurchases: d.basketPurchases.filter((p) => p.itemId !== id),
      }), 'Producto eliminado')
    },
    [commit]
  )

  // -------- Scheduled Payment Reminders --------

  const addScheduledPayment = useCallback(
    (input: {
      title: string
      description: string
      amount: number
      payee: string
      dueTimestamp: number
      recurrence: PaymentRecurrence
      persistent: boolean
    }) => {
      commit((d) => ({
        ...d,
        scheduledPayments: [
          {
            ...input,
            id: nextId(d.scheduledPayments),
            status: 'PENDIENTE',
            notifActive: true,
            snoozeUntilMs: 0,
            createdMs: Date.now(),
          },
          ...d.scheduledPayments,
        ],
      }))
      showToast('Recordatorio programado')
    },
    [commit, showToast]
  )

  const markPaymentPaid = useCallback(
    (id: number, deductMethod?: PaymentMethod | null) => {
      clearPaymentNotificationMark(id)
      commit((d) => {
        const sp = d.scheduledPayments.find((p) => p.id === id)
        if (!sp) return d
        let settings = d.settings
        if (deductMethod) {
          settings = applyBalanceDelta(settings, deductMethod, -sp.amount)
        }
        let nextList = d.scheduledPayments.map((p) =>
          p.id === id ? { ...p, status: 'PAGADO' as const, notifActive: false, snoozeUntilMs: 0 } : p
        )
        if (sp.recurrence !== 'UNICO') {
          nextList = [
            {
              ...sp,
              id: nextId(nextList),
              dueTimestamp: computeNextDueMs(sp),
              status: 'PENDIENTE',
              notifActive: true,
              snoozeUntilMs: 0,
              createdMs: Date.now(),
            },
            ...nextList,
          ]
        }
        return { ...d, scheduledPayments: nextList, settings }
      })
      showToast('Pago marcado como pagado')
    },
    [commit, showToast]
  )

  const snoozePayment = useCallback(
    (id: number, hours = 1) => {
      clearPaymentNotificationMark(id)
      commit((d) => ({
        ...d,
        scheduledPayments: d.scheduledPayments.map((p) =>
          p.id === id ? { ...p, snoozeUntilMs: Date.now() + hours * 3_600_000 } : p
        ),
      }))
      showToast(`Pospuesto ${hours} h`)
    },
    [commit, showToast]
  )

  const silencePayment = useCallback(
    (id: number) => {
      clearPaymentNotificationMark(id)
      commit((d) => ({
        ...d,
        scheduledPayments: d.scheduledPayments.map((p) =>
          p.id === id ? { ...p, status: 'SILENCIADO', notifActive: false } : p
        ),
      }))
      showToast('Recordatorio silenciado')
    },
    [commit, showToast]
  )

  const deleteScheduledPayment = useCallback(
    (id: number) => {
      clearPaymentNotificationMark(id)
      commit((d) => ({
        ...d,
        scheduledPayments: d.scheduledPayments.filter((p) => p.id !== id),
      }), 'Recordatorio eliminado')
    },
    [commit]
  )

  // -------- Quick Templates / Routines --------

  const addQuickTemplate = useCallback(
    (name: string, kind: TemplateKind, payloadJson: string, colorHex: string) => {
      commit((d) => ({
        ...d,
        quickTemplates: [
          ...d.quickTemplates,
          { id: nextId(d.quickTemplates), name: name.trim(), kind, payloadJson, colorHex, createdMs: Date.now() },
        ],
      }))
      showToast('Rutina guardada')
    },
    [commit, showToast]
  )

  const deleteQuickTemplate = useCallback(
    (id: number) => {
      commit((d) => ({
        ...d,
        quickTemplates: d.quickTemplates.filter((t) => t.id !== id),
      }), 'Rutina eliminada')
    },
    [commit]
  )

  const replaceAllData = useCallback(
    (newData: WalletData, message?: string) => {
      commit(() => newData)
      if (message) showToast(message)
    },
    [commit, showToast]
  )

  const wipeAllData = useCallback(async () => {
    clearLocalWalletData()
    await clearAllReceiptsLocal()
    const fresh = createEmptyWalletData()
    dataRef.current = fresh
    setData(fresh)
    setUnlocked(true)
    scheduleCloudPush(fresh)
    showToast('Todos los datos fueron borrados')
  }, [scheduleCloudPush, showToast])

  return {
    data,
    nowMs,
    undo,
    toast,
    unlocked,
    setUnlocked,
    authReady,
    passwordRecovery,
    localOnlyMode,
    recoveryKeyToReveal,
    continueLocalOnly,
    exitLocalOnly,
    confirmRecoverySaved,
    requestPasswordReset,
    updateAccountPassword,
    syncStatus,
    cloudEnvelope,
    isFreeTransferActive,
    freeTransferMinutesLeft,
    kooxRidesRemaining,
    showToast,
    performUndo,
    dismissUndo,
    updateSettings,
    completeOnboarding,
    setPin,
    disablePin,
    verifyUnlockPin,
    signInCloud,
    signUpCloud,
    signOutCloud,
    forgetThisDevice,
    createCloudVault,
    unlockCloudVault,
    syncNowCloud,
    getReceiptCloudOpts,
    addGeneralExpense,
    updateGeneralExpense,
    deleteGeneralExpense,
    addIncome,
    deleteIncome,
    addTransportTrip,
    addKooxRecharge,
    updateTransportTrip,
    deleteTransportTrip,
    addRoute,
    addMedicine,
    deleteMedicine,
    addMedicinePurchase,
    deleteMedicinePurchase,
    addFixedExpense,
    deleteFixedExpense,
    payFixedExpense,
    deleteFixedPayment,
    addLaundryPile,
    deleteLaundryPile,
    addLaundryGarment,
    addLaundryOrder,
    updateLaundryStatus,
    updateLaundryItemReturned,
    deleteLaundryOrder,
    addContact,
    addTransfer,
    addTransferSettlement,
    deleteTransfer,
    addSavingsGoal,
    contributeSavingsGoal,
    deleteSavingsGoal,
    addBasketItem,
    addBasketPurchase,
    deleteBasketItem,
    addScheduledPayment,
    markPaymentPaid,
    snoozePayment,
    silencePayment,
    deleteScheduledPayment,
    addQuickTemplate,
    deleteQuickTemplate,
    replaceAllData,
    wipeAllData,
    hasCountsAsExpense: (kind: TransferKind) =>
      TRANSFER_KIND_META[kind].countsAsExpense || (data.settings.includeLoansInTotals && kind === 'PRESTAMO_DADO'),
  }
}

export type WalletController = ReturnType<typeof useWallet>
