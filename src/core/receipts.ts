import { cryptoEngine } from './crypto'
import { supabaseClient } from './supabase'

const DB_NAME = 'awp_receipts_db'
const STORE_NAME = 'receipts'
const MAX_DIMENSION = 1024
const JPEG_QUALITY = 0.78

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME)
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

/**
 * Compresses any picked receipt image client-side to JPEG (max 1024px)
 * so it stays fast and lightweight on mobile devices and Free Tier storage.
 */
export async function compressReceiptImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height))
  const w = Math.max(1, Math.round(bitmap.width * scale))
  const h = Math.max(1, Math.round(bitmap.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('No se pudo inicializar el compresor de imagen.')
  ctx.drawImage(bitmap, 0, 0, w, h)
  bitmap.close()

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob)
        else reject(new Error('No se pudo comprimir el ticket.'))
      },
      'image/jpeg',
      JPEG_QUALITY
    )
  })
}

export async function saveReceiptLocal(
  file: File,
  cloudOpts?: { userId: string; dek: CryptoKey }
): Promise<string> {
  const compressed = await compressReceiptImage(file)
  const receiptId = `rcpt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    tx.objectStore(STORE_NAME).put(compressed, receiptId)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
  db.close()

  // Optional encrypted upload to Supabase Storage bucket "encrypted_receipts"
  if (cloudOpts && supabaseClient) {
    try {
      const ab = await compressed.arrayBuffer()
      const plain = new Uint8Array(ab)
      const encrypted = await cryptoEngine.encryptBytes(cloudOpts.dek, plain)
      await supabaseClient.storage
        .from('encrypted_receipts')
        .upload(`${cloudOpts.userId}/${receiptId}.bin`, new Blob([encrypted], { type: 'application/octet-stream' }), {
          upsert: true,
        })
    } catch {
      // Keep local receipt even if cloud storage upload fails offline
    }
  }
  return receiptId
}

export async function loadReceiptObjectUrl(
  receiptId: string,
  cloudOpts?: { userId: string; dek: CryptoKey }
): Promise<string | null> {
  if (!receiptId || !receiptId.startsWith('rcpt_')) return null
  try {
    const db = await openDb()
    const blob = await new Promise<Blob | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly')
      const req = tx.objectStore(STORE_NAME).get(receiptId)
      req.onsuccess = () => resolve(req.result as Blob | undefined)
      req.onerror = () => reject(req.error)
    })
    db.close()
    if (blob) return URL.createObjectURL(blob)

    if (cloudOpts && supabaseClient) {
      const { data, error } = await supabaseClient.storage
        .from('encrypted_receipts')
        .download(`${cloudOpts.userId}/${receiptId}.bin`)
      if (!error && data) {
        const packed = new Uint8Array(await data.arrayBuffer())
        const plain = await cryptoEngine.decryptBytes(cloudOpts.dek, packed)
        const restored = new Blob([plain], { type: 'image/jpeg' })
        const dbw = await openDb()
        await new Promise<void>((resolve) => {
          const tx = dbw.transaction(STORE_NAME, 'readwrite')
          tx.objectStore(STORE_NAME).put(restored, receiptId)
          tx.oncomplete = () => resolve()
          tx.onerror = () => resolve()
        })
        dbw.close()
        return URL.createObjectURL(restored)
      }
    }
  } catch {
    return null
  }
  return null
}

export async function deleteReceiptLocal(receiptId: string, userId?: string | null): Promise<void> {
  if (!receiptId || !receiptId.startsWith('rcpt_')) return
  try {
    const db = await openDb()
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      tx.objectStore(STORE_NAME).delete(receiptId)
      tx.oncomplete = () => resolve()
      tx.onerror = () => resolve()
    })
    db.close()
    if (userId && supabaseClient) {
      await supabaseClient.storage.from('encrypted_receipts').remove([`${userId}/${receiptId}.bin`])
    }
  } catch {
    // Non-critical cleanup
  }
}

export async function clearAllReceiptsLocal(): Promise<void> {
  try {
    const db = await openDb()
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      tx.objectStore(STORE_NAME).clear()
      tx.oncomplete = () => resolve()
      tx.onerror = () => resolve()
    })
    db.close()
  } catch {
    // Ignore if unavailable
  }
}
