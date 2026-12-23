import { useState, type FormEvent } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
  Smartphone,
} from 'lucide-react'
import { cryptoEngine } from '../core/crypto'

export type AuthGateMode =
  | 'needs_auth'
  | 'reset_password'
  | 'needs_vault_setup'
  | 'locked'
  | 'recovery_reveal'

interface AuthGateProps {
  mode: AuthGateMode
  email?: string | null
  recoveryKey?: string | null
  onSignIn?: (email: string, password: string) => Promise<void>
  onSignUp?: (email: string, password: string) => Promise<{ needsConfirm: boolean }>
  onForgotPassword?: (email: string) => Promise<void>
  onResetPassword?: (newPassword: string) => Promise<void>
  onSetupVault?: (passphrase: string) => Promise<void>
  onUnlockVault?: (passphrase: string) => Promise<void>
  onUnlockWithRecovery?: (recoveryKey: string) => Promise<void>
  onConfirmRecoverySaved?: () => void
  onSignOut?: () => Promise<void> | void
  onContinueLocal?: () => void
}

const STRENGTH_COLORS = ['#ef4444', '#fb7185', '#fde047', '#38bdf8', '#4ade80']

export function AuthGate({
  mode,
  email,
  recoveryKey,
  onSignIn,
  onSignUp,
  onForgotPassword,
  onResetPassword,
  onSetupVault,
  onUnlockVault,
  onUnlockWithRecovery,
  onConfirmRecoverySaved,
  onSignOut,
  onContinueLocal,
}: AuthGateProps) {
  const [authTab, setAuthTab] = useState<'login' | 'signup' | 'forgot'>('login')
  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmNewPassword, setConfirmNewPassword] = useState('')
  const [passphrase, setPassphrase] = useState('')
  const [confirmPassphrase, setConfirmPassphrase] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [usingRecovery, setUsingRecovery] = useState(false)
  const [recoveryInput, setRecoveryInput] = useState('')
  const [copied, setCopied] = useState(false)
  const [savedChecked, setSavedChecked] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  const strength = cryptoEngine.evaluatePassphraseStrength(passphrase)

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setInfo('')
    setBusy(true)
    try {
      if (authTab === 'forgot') {
        await onForgotPassword?.(loginEmail)
        setInfo(
          'Te enviamos un enlace para restablecer tu contraseña. Revisa tu correo y spam.'
        )
        return
      }
      if (authTab === 'login') {
        await onSignIn?.(loginEmail, loginPassword)
      } else {
        const res = await onSignUp?.(loginEmail, loginPassword)
        if (res?.needsConfirm) {
          setInfo('Te enviamos un correo de confirmación. Ábrelo para activar tu cuenta.')
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error de autenticación.')
    } finally {
      setBusy(false)
    }
  }

  const handleResetSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setInfo('')
    if (newPassword.length < 6) {
      setError('La nueva contraseña debe tener al menos 6 caracteres.')
      return
    }
    if (newPassword !== confirmNewPassword) {
      setError('Las contraseñas no coinciden.')
      return
    }
    setBusy(true)
    try {
      await onResetPassword?.(newPassword)
      setInfo('Contraseña actualizada correctamente.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar la contraseña.')
    } finally {
      setBusy(false)
    }
  }

  const handleSetupSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (passphrase.length < 8) {
      setError('Usa al menos 8 caracteres para tu frase maestra.')
      return
    }
    if (passphrase !== confirmPassphrase) {
      setError('Las frases maestras no coinciden.')
      return
    }
    setBusy(true)
    try {
      await onSetupVault?.(passphrase)
      setPassphrase('')
      setConfirmPassphrase('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear la bóveda.')
    } finally {
      setBusy(false)
    }
  }

  const handleUnlockSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (usingRecovery) {
        await onUnlockWithRecovery?.(recoveryInput)
      } else {
        await onUnlockVault?.(passphrase)
      }
      setPassphrase('')
      setRecoveryInput('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al descifrar la bóveda.')
    } finally {
      setBusy(false)
    }
  }

  const copyRecovery = async () => {
    if (!recoveryKey) return
    await navigator.clipboard.writeText(recoveryKey)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const downloadRecovery = () => {
    if (!recoveryKey) return
    const text = [
      'Angular Wallet Personal — Llave de Recuperación Zero-Knowledge (E2EE)',
      '======================================================================',
      `Cuenta: ${email ?? 'Nube Supabase'}`,
      `Fecha: ${new Date().toLocaleString('es-MX')}`,
      '',
      `LLAVE: ${recoveryKey}`,
      '',
      'Guarda este archivo en un lugar seguro fuera de línea.',
      'El servidor NO conoce tu frase maestra ni esta llave.',
    ].join('\n')
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'angular-wallet-recovery-key.txt'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="aurora-bg min-h-[100dvh] flex flex-col items-center justify-center px-5 py-8">
      <motion.div
        initial={{ opacity: 1, y: 12, scale: 0.99 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 24 }}
        className="w-full max-w-[400px] rounded-[32px] p-6 sm:p-7 glass-card-elevated"
      >
        {/* Logo superior */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-14 h-14 rounded-2xl hero-gradient flex items-center justify-center mb-3.5">
            {mode === 'recovery_reveal' ? (
              <KeyRound className="w-7 h-7 text-white" strokeWidth={2.2} />
            ) : (
              <ShieldCheck className="w-7 h-7 text-white" strokeWidth={2.2} />
            )}
          </div>
          <h1 className="text-[22px] font-bold tracking-tight text-[#f7f8ff]">
            Angular Wallet Personal
          </h1>
          <p className="text-xs mt-1 text-[#a7b1d6]">
            Gastos, Ko'ox, medicinas y lavandería con cifrado E2EE
          </p>
          <span className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#5362ff]/20 text-[#b7c0ff] border border-[#5362ff]/30">
            <Lock className="w-3 h-3" />
            AES-256-GCM · Supabase Zero-Knowledge
          </span>
        </div>

        {/* 1. LOGIN / REGISTRO / RECUPERACIÓN */}
        {mode === 'needs_auth' && (
          <form onSubmit={handleAuthSubmit} className="space-y-3.5">
            {authTab !== 'forgot' ? (
              <div className="grid grid-cols-2 p-1 rounded-2xl bg-[#0c1128] border border-white/10">
                {(['login', 'signup'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => {
                      setAuthTab(tab)
                      setError('')
                      setInfo('')
                    }}
                    className={`py-2 rounded-xl text-[13px] font-semibold transition cursor-pointer ${
                      authTab === tab
                        ? 'hero-gradient text-white shadow-sm'
                        : 'text-[#a7b1d6] hover:text-white'
                    }`}
                  >
                    {tab === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
                  </button>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl p-3 text-xs leading-relaxed bg-[#0c1128] border border-white/10 text-[#a7b1d6]">
                Ingresa tu correo y te enviaremos un enlace para restablecer tu{' '}
                <strong className="text-white">contraseña de acceso</strong>.
                <br />
                <span className="text-[11px] text-[#6b769e]">
                  Por privacidad E2EE, seguirás necesitando tu frase maestra o llave de recuperación.
                </span>
              </div>
            )}

            <input
              type="email"
              required
              autoComplete="email"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              placeholder="Correo electrónico"
              className="w-full px-4 py-3 rounded-2xl text-sm bg-[#0c1128] border border-white/10 text-white placeholder:text-[#6b769e] outline-none focus:border-[#7281ff]"
            />

            {authTab !== 'forgot' && (
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  autoComplete={authTab === 'login' ? 'current-password' : 'new-password'}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Contraseña de acceso"
                  className="w-full px-4 pr-11 py-3 rounded-2xl text-sm bg-[#0c1128] border border-white/10 text-white placeholder:text-[#6b769e] outline-none focus:border-[#7281ff]"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label="Mostrar u ocultar contraseña"
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#a7b1d6] hover:text-white cursor-pointer"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            )}

            {error && <p className="text-xs text-[#fb7185] font-medium">{error}</p>}
            {info && <p className="text-xs text-[#4ade80] font-medium">{info}</p>}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3.5 rounded-2xl hero-gradient font-bold text-sm text-white flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] transition disabled:opacity-60"
            >
              {busy
                ? 'Enviando...'
                : authTab === 'forgot'
                  ? 'Enviar enlace de recuperación'
                  : authTab === 'login'
                    ? 'Continuar'
                    : 'Crear cuenta segura'}
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="flex flex-col items-center gap-2 pt-1">
              {authTab === 'login' ? (
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('forgot')
                    setError('')
                    setInfo('')
                  }}
                  className="text-xs font-medium text-[#7281ff] hover:underline cursor-pointer"
                >
                  ¿Olvidaste tu contraseña?
                </button>
              ) : authTab === 'forgot' ? (
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('login')
                    setError('')
                    setInfo('')
                  }}
                  className="text-xs font-medium text-[#a7b1d6] hover:text-white cursor-pointer"
                >
                  Volver a iniciar sesión
                </button>
              ) : null}

              {onContinueLocal && (
                <button
                  type="button"
                  onClick={onContinueLocal}
                  className="mt-1 inline-flex items-center gap-1.5 text-xs text-[#a7b1d6] hover:text-white cursor-pointer py-1 px-2 rounded-xl hover:bg-white/5 transition"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  Usar solo en este dispositivo (sin cuenta)
                </button>
              )}
            </div>
          </form>
        )}

        {/* 1B. RESTABLECER CONTRASEÑA */}
        {mode === 'reset_password' && (
          <form onSubmit={handleResetSubmit} className="space-y-3.5">
            <div className="rounded-2xl p-3 text-xs leading-relaxed bg-[#0c1128] border border-white/10 text-[#a7b1d6]">
              Define una nueva <strong className="text-white">contraseña de acceso</strong>
              {email ? ` para ${email}` : ''}. Tu bóveda cifrada E2EE permanece intacta.
            </div>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Nueva contraseña (mín. 6 caracteres)"
                className="w-full px-4 pr-11 py-3 rounded-2xl text-sm bg-[#0c1128] border border-white/10 text-white placeholder:text-[#6b769e] outline-none focus:border-[#7281ff]"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#a7b1d6] hover:text-white cursor-pointer"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <input
              type={showPass ? 'text' : 'password'}
              required
              autoComplete="new-password"
              value={confirmNewPassword}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
              placeholder="Confirmar contraseña"
              className="w-full px-4 py-3 rounded-2xl text-sm bg-[#0c1128] border border-white/10 text-white placeholder:text-[#6b769e] outline-none focus:border-[#7281ff]"
            />
            {error && <p className="text-xs text-[#fb7185] font-medium">{error}</p>}
            {info && <p className="text-xs text-[#4ade80] font-medium">{info}</p>}
            <button
              type="submit"
              disabled={busy}
              className="w-full py-3.5 rounded-2xl hero-gradient font-bold text-sm text-white disabled:opacity-60"
            >
              {busy ? 'Actualizando...' : 'Guardar nueva contraseña'}
            </button>
          </form>
        )}

        {/* 2. CONFIGURAR BÓVEDA E2EE (PRIMERA VEZ) */}
        {mode === 'needs_vault_setup' && (
          <form onSubmit={handleSetupSubmit} className="space-y-3.5">
            <div className="rounded-2xl p-3 text-xs leading-relaxed bg-[#0c1128] border border-white/10 text-[#a7b1d6]">
              Cuenta: <strong className="text-white">{email}</strong>
              <br />
              Crea tu <strong className="text-white">frase maestra</strong> para cifrar tus saldos, gastos y tickets antes de subirlos a Supabase.
            </div>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                required
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
                placeholder="Frase maestra (mín. 8 caracteres)"
                className="w-full px-4 pr-11 py-3 rounded-2xl text-sm bg-[#0c1128] border border-white/10 text-white placeholder:text-[#6b769e] outline-none focus:border-[#7281ff]"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#a7b1d6] hover:text-white cursor-pointer"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <div className="space-y-1">
              <div className="flex gap-1 h-1.5">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="flex-1 rounded-full transition-colors"
                    style={{
                      backgroundColor:
                        strength.score >= i ? STRENGTH_COLORS[strength.score] : 'rgba(255,255,255,0.1)',
                    }}
                  />
                ))}
              </div>
              <p className="text-[11px] text-[#a7b1d6]">Seguridad: {strength.label}</p>
            </div>
            <input
              type={showPass ? 'text' : 'password'}
              required
              value={confirmPassphrase}
              onChange={(e) => setConfirmPassphrase(e.target.value)}
              placeholder="Repite la frase maestra"
              className="w-full px-4 py-3 rounded-2xl text-sm bg-[#0c1128] border border-white/10 text-white placeholder:text-[#6b769e] outline-none focus:border-[#7281ff]"
            />
            {error && <p className="text-xs text-[#fb7185] font-medium">{error}</p>}
            <button
              type="submit"
              disabled={busy}
              className="w-full py-3.5 rounded-2xl hero-gradient font-bold text-sm text-white flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {busy ? 'Cifrando bóveda...' : 'Crear bóveda cifrada'}
              <ArrowRight className="w-4 h-4" />
            </button>
            {onSignOut && (
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="w-full text-xs text-[#a7b1d6] hover:text-white cursor-pointer"
              >
                Cerrar sesión
              </button>
            )}
          </form>
        )}

        {/* 3. MOSTRAR LLAVE DE RECUPERACIÓN */}
        {mode === 'recovery_reveal' && (
          <div className="space-y-4">
            <div className="rounded-2xl p-3 text-xs leading-relaxed bg-[#0c1128] border border-[#4ade80]/30 text-[#a7b1d6]">
              Guarda esta <strong className="text-white">llave de recuperación de 24 caracteres</strong>. Si olvidas tu frase maestra, es la única forma de descifrar tus datos.
            </div>
            <div className="rounded-2xl bg-[#0c1128] border border-[#4ade80]/40 p-3.5 text-center font-mono text-sm font-bold text-[#4ade80] tracking-wider break-all select-all">
              {recoveryKey}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void copyRecovery()}
                className="py-2.5 rounded-2xl bg-[#192249] border border-white/10 text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4 text-[#4ade80]" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copiada' : 'Copiar'}
              </button>
              <button
                type="button"
                onClick={downloadRecovery}
                className="py-2.5 rounded-2xl bg-[#192249] border border-white/10 text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Descargar .txt
              </button>
            </div>
            <label className="flex items-center gap-2 text-xs text-[#f7f8ff] cursor-pointer">
              <input
                type="checkbox"
                checked={savedChecked}
                onChange={(e) => setSavedChecked(e.target.checked)}
                className="accent-[#4ade80] w-4 h-4"
              />
              Ya guardé mi llave de recuperación en un lugar seguro
            </label>
            <button
              type="button"
              disabled={!savedChecked}
              onClick={onConfirmRecoverySaved}
              className="w-full py-3.5 rounded-2xl hero-gradient font-bold text-sm text-white disabled:opacity-40 cursor-pointer"
            >
              Entrar a mi cartera
            </button>
          </div>
        )}

        {/* 4. DESBLOQUEAR BÓVEDA EXISTENTE */}
        {mode === 'locked' && (
          <form onSubmit={handleUnlockSubmit} className="space-y-3.5">
            <div className="rounded-2xl p-3 text-xs leading-relaxed bg-[#0c1128] border border-white/10 text-[#a7b1d6]">
              Sesión activa: <strong className="text-white">{email}</strong>
              <br />
              Ingresa tu {usingRecovery ? 'llave de recuperación' : 'frase maestra'} para descifrar tus datos.
            </div>

            {usingRecovery ? (
              <input
                type="text"
                required
                value={recoveryInput}
                onChange={(e) => setRecoveryInput(e.target.value)}
                placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX"
                className="w-full px-4 py-3 rounded-2xl text-sm font-mono bg-[#0c1128] border border-white/10 text-white placeholder:text-[#6b769e] outline-none focus:border-[#7281ff]"
              />
            ) : (
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  value={passphrase}
                  onChange={(e) => setPassphrase(e.target.value)}
                  placeholder="Frase maestra"
                  className="w-full px-4 pr-11 py-3 rounded-2xl text-sm bg-[#0c1128] border border-white/10 text-white placeholder:text-[#6b769e] outline-none focus:border-[#7281ff]"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#a7b1d6] hover:text-white cursor-pointer"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            )}

            {error && <p className="text-xs text-[#fb7185] font-medium">{error}</p>}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3.5 rounded-2xl hero-gradient font-bold text-sm text-white flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {busy ? 'Descifrando...' : 'Desbloquear cartera'}
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="flex flex-col items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setUsingRecovery((v) => !v)
                  setError('')
                }}
                className="text-xs font-medium text-[#7281ff] hover:underline cursor-pointer"
              >
                {usingRecovery ? 'Usar frase maestra' : 'Usar llave de recuperación'}
              </button>
              {onSignOut && (
                <button
                  type="button"
                  onClick={() => void onSignOut()}
                  className="text-xs text-[#a7b1d6] hover:text-white cursor-pointer"
                >
                  Cerrar sesión
                </button>
              )}
            </div>
          </form>
        )}
      </motion.div>
    </div>
  )
}
