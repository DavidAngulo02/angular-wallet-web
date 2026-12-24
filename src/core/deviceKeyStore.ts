import { cryptoEngine } from './crypto'

const DB_NAME = 'awp_device_vault_v1'
const DB_VERSION = 1
const STORE_NAME = 'keys'

interface TrustedDeviceRecord {
  userId: string
  dek: CryptoKey
  vaultFingerprint: string
  savedAtMs: number
}

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null)
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'userId' })
        }
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
}

export async function saveTrustedDeviceDek(
  userId: string,
  dek: CryptoKey,
  vaultFingerprint: string
): Promise<boolean> {
  const db = await openDb()
  if (!db) return false
  try {
    const safeKey = dek.extractable ? await cryptoEngine.cloneNonExtractable(dek) : dek
    const record: TrustedDeviceRecord = {
      userId,
      dek: safeKey,
      vaultFingerprint,
      savedAtMs: Date.now(),
    }
    return await new Promise<boolean>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      tx.objectStore(STORE_NAME).put(record)
      tx.oncomplete = () => resolve(true)
      tx.onerror = () => resolve(false)
      tx.onabort = () => resolve(false)
    })
  } catch {
    return false
  } finally {
    db.close()
  }
}

export async function loadTrustedDeviceDek(
  userId: string,
  expectedFingerprint: string
): Promise<CryptoKey | null> {
  const db = await openDb()
  if (!db) return null
  try {
    const record = await new Promise<TrustedDeviceRecord | undefined>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly')
      const req = tx.objectStore(STORE_NAME).get(userId)
      req.onsuccess = () => resolve(req.result as TrustedDeviceRecord | undefined)
      req.onerror = () => resolve(undefined)
    })
    if (!record || !record.dek) return null
    if (record.vaultFingerprint !== expectedFingerprint) {
      await clearTrustedDeviceDek(userId)
      return null
    }
    return record.dek
  } catch {
    return null
  } finally {
    db.close()
  }
}

export async function clearTrustedDeviceDek(userId: string): Promise<void> {
  const db = await openDb()
  if (!db) return
  try {
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      tx.objectStore(STORE_NAME).delete(userId)
      tx.oncomplete = () => resolve()
      tx.onerror = () => resolve()
      tx.onabort = () => resolve()
    })
  } catch {
    // Ignore storage errors
  } finally {
    db.close()
  }
}
