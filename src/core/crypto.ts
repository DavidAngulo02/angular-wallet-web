import type { EncryptedEnvelope } from '../types/wallet'
import { APP_CONFIG } from './config'

export interface EncryptedBlob {
  ciphertext: string
  iv: string
}

export interface PassphraseStrength {
  score: 0 | 1 | 2 | 3 | 4
  label: string
}

const encoder = new TextEncoder()
const decoder = new TextDecoder()

function randomBytes(length: number): Uint8Array<ArrayBuffer> {
  const buffer = new ArrayBuffer(length)
  const bytes = new Uint8Array(buffer)
  crypto.getRandomValues(bytes)
  return bytes
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = ''
  const chunkSize = 0x8000
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize))
  }
  return btoa(binary)
}

export function base64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(b64)
  const buffer = new ArrayBuffer(binary.length)
  const bytes = new Uint8Array(buffer)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

async function generateDek(): Promise<CryptoKey> {
  return crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt'])
}

async function deriveKek(
  secret: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number
): Promise<CryptoKey> {
  const baseKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  )
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  )
}

async function wrapDek(dek: CryptoKey, kek: CryptoKey): Promise<EncryptedBlob> {
  const rawDek = new Uint8Array(await crypto.subtle.exportKey('raw', dek))
  const iv = randomBytes(APP_CONFIG.crypto.ivBytes)
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, kek, rawDek)
  )
  rawDek.fill(0)
  return { ciphertext: bytesToBase64(ciphertext), iv: bytesToBase64(iv) }
}

async function unwrapDek(wrappedB64: string, ivB64: string, kek: CryptoKey): Promise<CryptoKey> {
  const wrapped = base64ToBytes(wrappedB64)
  const iv = base64ToBytes(ivB64)
  const rawBuffer = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, kek, wrapped)
  const dek = await crypto.subtle.importKey(
    'raw',
    rawBuffer,
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  )
  new Uint8Array(rawBuffer).fill(0)
  return dek
}

export class CryptoEngine {
  isAvailable(): boolean {
    return typeof window !== 'undefined' && Boolean(window.crypto?.subtle)
  }

  generateRecoveryKey(): string {
    const bytes = randomBytes(APP_CONFIG.crypto.recoveryKeyLength)
    const alphabet = APP_CONFIG.crypto.recoveryAlphabet
    let raw = ''
    for (let i = 0; i < bytes.length; i++) {
      raw += alphabet[bytes[i] % alphabet.length]
    }
    return raw.match(/.{1,4}/g)!.join('-')
  }

  normalizeRecoveryKey(input: string): string {
    return input.toUpperCase().replace(/[^A-Z0-9]/g, '')
  }

  evaluatePassphraseStrength(passphrase: string): PassphraseStrength {
    if (!passphrase) return { score: 0, label: 'Sin definir' }
    let score = 0
    if (passphrase.length >= 8) score++
    if (passphrase.length >= 12) score++
    if (/[A-Z]/.test(passphrase) && /[a-z]/.test(passphrase)) score++
    if (/\d/.test(passphrase) || /[^A-Za-z0-9]/.test(passphrase)) score++
    const labels = ['Muy débil', 'Débil', 'Aceptable', 'Fuerte', 'Muy fuerte']
    return { score: score as 0 | 1 | 2 | 3 | 4, label: labels[score] }
  }

  async createEnvelope(
    masterPassphrase: string,
    iterations = APP_CONFIG.crypto.kdfIterations
  ): Promise<{ envelope: EncryptedEnvelope; dek: CryptoKey; recoveryKey: string }> {
    const dek = await generateDek()
    const kdfSalt = randomBytes(APP_CONFIG.crypto.saltBytes)
    const recoverySalt = randomBytes(APP_CONFIG.crypto.saltBytes)
    const recoveryKey = this.generateRecoveryKey()

    const kek = await deriveKek(masterPassphrase, kdfSalt, iterations)
    const recoveryKek = await deriveKek(this.normalizeRecoveryKey(recoveryKey), recoverySalt, iterations)

    const wrappedMain = await wrapDek(dek, kek)
    const wrappedRecovery = await wrapDek(dek, recoveryKek)

    return {
      envelope: {
        crypto_version: APP_CONFIG.crypto.version,
        kdf_salt: bytesToBase64(kdfSalt),
        kdf_iterations: iterations,
        wrapped_dek: wrappedMain.ciphertext,
        wrapped_dek_iv: wrappedMain.iv,
        recovery_salt: bytesToBase64(recoverySalt),
        recovery_wrapped_dek: wrappedRecovery.ciphertext,
        recovery_wrapped_dek_iv: wrappedRecovery.iv,
        updated_at: new Date().toISOString(),
      },
      dek,
      recoveryKey,
    }
  }

  async unlockWithPassphrase(envelope: EncryptedEnvelope, masterPassphrase: string): Promise<CryptoKey> {
    const salt = base64ToBytes(envelope.kdf_salt)
    const kek = await deriveKek(masterPassphrase, salt, envelope.kdf_iterations)
    try {
      return await unwrapDek(envelope.wrapped_dek, envelope.wrapped_dek_iv, kek)
    } catch {
      throw new Error('Frase maestra incorrecta. La bóveda no pudo descifrarse.')
    }
  }

  async unlockWithRecoveryKey(envelope: EncryptedEnvelope, recoveryKeyInput: string): Promise<CryptoKey> {
    const normalized = this.normalizeRecoveryKey(recoveryKeyInput)
    if (normalized.length < 20) {
      throw new Error('La llave de recuperación debe tener 24 caracteres.')
    }
    const salt = base64ToBytes(envelope.recovery_salt)
    const recoveryKek = await deriveKek(normalized, salt, envelope.kdf_iterations)
    try {
      return await unwrapDek(envelope.recovery_wrapped_dek, envelope.recovery_wrapped_dek_iv, recoveryKek)
    } catch {
      throw new Error('Llave de recuperación inválida. Verifica los caracteres.')
    }
  }

  async rewrapPassphrase(envelope: EncryptedEnvelope, dek: CryptoKey, newPassphrase: string): Promise<EncryptedEnvelope> {
    const newSalt = randomBytes(APP_CONFIG.crypto.saltBytes)
    const newKek = await deriveKek(newPassphrase, newSalt, APP_CONFIG.crypto.kdfIterations)
    const wrappedMain = await wrapDek(dek, newKek)
    return {
      ...envelope,
      kdf_salt: bytesToBase64(newSalt),
      kdf_iterations: APP_CONFIG.crypto.kdfIterations,
      wrapped_dek: wrappedMain.ciphertext,
      wrapped_dek_iv: wrappedMain.iv,
      updated_at: new Date().toISOString(),
    }
  }

  async encryptJson<T>(dek: CryptoKey, payload: T): Promise<EncryptedBlob> {
    const iv = randomBytes(APP_CONFIG.crypto.ivBytes)
    const plaintext = encoder.encode(JSON.stringify(payload))
    const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, dek, plaintext))
    return { ciphertext: bytesToBase64(ciphertext), iv: bytesToBase64(iv) }
  }

  async decryptJson<T>(dek: CryptoKey, blob: EncryptedBlob): Promise<T> {
    const ciphertext = base64ToBytes(blob.ciphertext)
    const iv = base64ToBytes(blob.iv)
    const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, dek, ciphertext)
    return JSON.parse(decoder.decode(plaintext)) as T
  }

  async encryptBytes(dek: CryptoKey, data: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>> {
    const iv = randomBytes(APP_CONFIG.crypto.ivBytes)
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, dek, data))
    const outBuffer = new ArrayBuffer(iv.length + ct.length)
    const out = new Uint8Array(outBuffer)
    out.set(iv, 0)
    out.set(ct, iv.length)
    return out
  }

  async decryptBytes(dek: CryptoKey, packed: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>> {
    const iv = packed.slice(0, APP_CONFIG.crypto.ivBytes)
    const ct = packed.slice(APP_CONFIG.crypto.ivBytes)
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, dek, ct)
    return new Uint8Array(plain)
  }

  async getVaultFingerprint(envelope: EncryptedEnvelope): Promise<string> {
    const digest = await crypto.subtle.digest(
      'SHA-256',
      encoder.encode(`${envelope.kdf_salt}:${envelope.wrapped_dek}`)
    )
    return Array.from(new Uint8Array(digest).slice(0, 8))
      .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
      .join(':')
  }

  async cloneNonExtractable(dek: CryptoKey): Promise<CryptoKey> {
    const raw = await crypto.subtle.exportKey('raw', dek)
    try {
      return await crypto.subtle.importKey(
        'raw',
        raw,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt']
      )
    } finally {
      new Uint8Array(raw).fill(0)
    }
  }

  // Device PIN hashing compatible with Android APK PBKDF2-SHA256
  generatePinSalt(): string {
    return bytesToBase64(randomBytes(16))
  }

  async hashPin(pin: string, salt: string): Promise<string> {
    const baseKey = await crypto.subtle.importKey('raw', encoder.encode(pin), { name: 'PBKDF2' }, false, ['deriveBits'])
    const bits = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: encoder.encode(salt),
        iterations: APP_CONFIG.crypto.pinIterations,
        hash: 'SHA-256',
      },
      baseKey,
      256
    )
    return `pbkdf2$${bytesToBase64(new Uint8Array(bits))}`
  }

  async verifyPin(pin: string, salt: string, storedHash: string): Promise<boolean> {
    if (!storedHash || !salt) return false
    const expected = storedHash.startsWith('pbkdf2$') ? storedHash : ''
    if (expected) {
      const candidate = await this.hashPin(pin, salt)
      return constantTimeEqual(candidate, expected)
    }
    // Legacy SHA-256 fallback (if imported from older Android backup)
    const digest = await crypto.subtle.digest('SHA-256', encoder.encode(`${salt}:${pin}`))
    const legacyB64 = bytesToBase64(new Uint8Array(digest))
    return constantTimeEqual(legacyB64, storedHash)
  }
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return diff === 0
}

export const cryptoEngine = new CryptoEngine()
