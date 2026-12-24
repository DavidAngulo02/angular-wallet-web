import { useState } from 'react'
import {
  Cloud,
  CloudOff,
  Download,
  KeyRound,
  Lock,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react'
import type { WalletController } from '../hooks/useWallet'
import {
  exportApkCompatibleJson,
  exportCsvReport,
  exportIcsReminders,
  importApkCompatibleJson,
  openPrintableReport,
  triggerFileDownload,
} from '../core/apkImportExport'
import { formatDateTime, parseMoneyInput } from '../core/format'
import { isSupabaseConfigured } from '../core/supabase'
import { ConfirmDeleteDialog, GlassCard, ScreenHeader, SheetModal } from '../components/ui'

export function SettingsView({
  wallet,
  onBack,
}: {
  wallet: WalletController
  onBack: () => void
}) {
  const { data, syncStatus } = wallet
  const s = data.settings

  const [name, setName] = useState(s.userName)
  const [card, setCard] = useState(String(s.cardBalance || ''))
  const [cash, setCash] = useState(String(s.cashBalance || ''))
  const [koox, setKoox] = useState(String(s.kooxBalance || ''))
  const [budget, setBudget] = useState(String(s.monthlyBudget || ''))
  const [kooxFare, setKooxFare] = useState(String(s.kooxGeneralFare || '12'))
  const [pinModal, setPinModal] = useState(false)
  const [newPin, setNewPin] = useState('')
  const [wipeOpen, setWipeOpen] = useState(false)

  // Supabase Auth & E2EE Vault state
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSignUp, setIsSignUp] = useState(false)
  const [passphrase, setPassphrase] = useState('')
  const [useRecovery, setUseRecovery] = useState(false)
  const [recoveryShown, setRecoveryShown] = useState<string | null>(null)
  const [authMsg, setAuthMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const saveProfile = () => {
    wallet.updateSettings({
      userName: name.trim(),
      cardBalance: Math.max(0, parseMoneyInput(card) ?? 0),
      cashBalance: Math.max(0, parseMoneyInput(cash) ?? 0),
      kooxBalance: Math.max(0, parseMoneyInput(koox) ?? 0),
      monthlyBudget: Math.max(0, parseMoneyInput(budget) ?? 8500),
      kooxGeneralFare: Math.max(1, parseMoneyInput(kooxFare) ?? 12),
    })
    wallet.showToast('Configuración guardada')
  }

  const handleImportApkJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const txt = await file.text()
      const { data: imported, totalRows } = importApkCompatibleJson(txt)
      wallet.replaceAllData(imported, `Respaldo importado (${totalRows} registros)`)
      setName(imported.settings.userName)
      setCard(String(imported.settings.cardBalance || ''))
      setCash(String(imported.settings.cashBalance || ''))
      setKoox(String(imported.settings.kooxBalance || ''))
      setBudget(String(imported.settings.monthlyBudget || ''))
    } catch (err) {
      wallet.showToast(err instanceof Error ? err.message : 'Archivo JSON inválido')
    } finally {
      e.target.value = ''
    }
  }

  const handleAuthSubmit = async () => {
    setBusy(true)
    setAuthMsg(null)
    try {
      if (isSignUp) {
        const res = await wallet.signUpCloud(email, password)
        setAuthMsg(res.needsConfirm ? 'Revisa tu correo para confirmar la cuenta.' : 'Cuenta creada y conectada.')
      } else {
        await wallet.signInCloud(email, password)
        setAuthMsg('Sesión iniciada.')
      }
    } catch (err) {
      setAuthMsg(err instanceof Error ? err.message : 'Error de autenticación')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4 pb-28">
      <ScreenHeader title="Ajustes" subtitle="Perfil, nube E2EE, seguridad y respaldos" onBack={onBack} />

      {/* Profile & 3 Independent Wallets */}
      <GlassCard className="space-y-3">
        <h3 className="text-sm font-bold text-[#f7f8ff]">Perfil y saldos independientes</h3>
        <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Tu nombre (opcional)" className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3.5 py-2.5 text-sm text-white" />
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[11px] text-[#a7b1d6] block mb-1">Tarjeta</label>
            <input type="text" inputMode="decimal" value={card} onChange={(e) => setCard(e.target.value)} className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3 py-2 text-sm text-white tabular-nums" />
          </div>
          <div>
            <label className="text-[11px] text-[#a7b1d6] block mb-1">Efectivo</label>
            <input type="text" inputMode="decimal" value={cash} onChange={(e) => setCash(e.target.value)} className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3 py-2 text-sm text-white tabular-nums" />
          </div>
          <div>
            <label className="text-[11px] text-[#d8c4ff] block mb-1">Ko'ox (aparte)</label>
            <input type="text" inputMode="decimal" value={koox} onChange={(e) => setKoox(e.target.value)} className="w-full rounded-2xl bg-[#0c1128] border border-[#a87cff]/40 px-3 py-2 text-sm text-white tabular-nums" />
          </div>
          <div>
            <label className="text-[11px] text-[#a7b1d6] block mb-1">Tarifa Ko'ox</label>
            <input type="text" inputMode="decimal" value={kooxFare} onChange={(e) => setKooxFare(e.target.value)} className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3 py-2 text-sm text-white tabular-nums" />
          </div>
        </div>
        <div>
          <label className="text-[11px] text-[#a7b1d6] block mb-1">Presupuesto mensual (Tarjeta + Efectivo)</label>
          <input type="text" inputMode="decimal" value={budget} onChange={(e) => setBudget(e.target.value)} className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3 py-2 text-sm text-white tabular-nums" />
        </div>
        <button type="button" onClick={saveProfile} className="w-full py-2.5 rounded-2xl hero-gradient text-xs font-bold text-white">
          Guardar ajustes
        </button>
      </GlassCard>

      {/* Supabase Cloud Sync + Zero-Knowledge E2EE Vault */}
      <GlassCard className="space-y-3 border-[#5362ff]/35">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {syncStatus.vaultUnlocked ? <Cloud className="w-5 h-5 text-[#4ade80]" /> : <CloudOff className="w-5 h-5 text-[#a7b1d6]" />}
            <div>
              <h3 className="text-sm font-bold text-[#f7f8ff]">Nube Supabase Zero-Knowledge E2EE</h3>
              <p className="text-[11px] text-[#a7b1d6]">
                {!isSupabaseConfigured
                  ? 'Modo local activo (sin variables VITE_SUPABASE_*)'
                  : syncStatus.vaultUnlocked
                    ? `Sincronizado · ${syncStatus.userEmail}`
                    : syncStatus.userEmail
                      ? `Conectado · ${syncStatus.userEmail} (bóveda bloqueada)`
                      : 'Sin sesión iniciada'}
              </p>
            </div>
          </div>
        </div>

        {!isSupabaseConfigured ? (
          <p className="text-xs text-[#a7b1d6] leading-relaxed">
            Para activar sincronización E2EE en la nube, ejecuta <code className="text-[#c7d0ff]">supabase/schema.sql</code> en Supabase y agrega <code className="text-[#c7d0ff]">VITE_SUPABASE_URL</code> y <code className="text-[#c7d0ff]">VITE_SUPABASE_ANON_KEY</code> en <code className="text-[#c7d0ff]">.env.local</code> o Vercel.
          </p>
        ) : !syncStatus.userId ? (
          <div className="space-y-2.5">
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Correo electrónico" className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3 py-2 text-sm text-white" />
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Contraseña" className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3 py-2 text-sm text-white" />
            <button type="button" disabled={busy} onClick={handleAuthSubmit} className="w-full py-2.5 rounded-2xl hero-gradient text-xs font-bold text-white disabled:opacity-50">
              {isSignUp ? 'Crear cuenta en Supabase' : 'Iniciar sesión en Supabase'}
            </button>
            <button type="button" onClick={() => setIsSignUp((v) => !v)} className="w-full text-xs text-[#7281ff] hover:underline">
              {isSignUp ? 'Ya tengo cuenta — Iniciar sesión' : '¿Primera vez? Crear cuenta gratis'}
            </button>
            {wallet.localOnlyMode && (
              <button type="button" onClick={wallet.exitLocalOnly} className="w-full text-xs text-[#a7b1d6] hover:text-white">
                Mostrar pantalla de inicio de sesión al abrir
              </button>
            )}
          </div>
        ) : !syncStatus.vaultUnlocked ? (
          <div className="space-y-2.5">
            <p className="text-xs text-[#a7b1d6]">
              {syncStatus.hasCloudVault
                ? 'Desbloquea tu bóveda cifrada con tu frase maestra (o llave de recuperación).'
                : 'Crea tu frase maestra para cifrar tus datos con AES-256-GCM antes de subirlos a Supabase.'}
            </p>
            <input
              type="password"
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              placeholder={useRecovery ? 'Llave de recuperación (24 caracteres)' : 'Frase maestra (mín. 8 caracteres)'}
              className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3 py-2 text-sm text-white"
            />
            {syncStatus.hasCloudVault && (
              <label className="flex items-center gap-2 text-xs text-[#a7b1d6]">
                <input type="checkbox" checked={useRecovery} onChange={(e) => setUseRecovery(e.target.checked)} />
                Usar llave de recuperación
              </label>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true)
                setAuthMsg(null)
                try {
                  if (syncStatus.hasCloudVault) {
                    await wallet.unlockCloudVault(passphrase, useRecovery)
                  } else {
                    const rec = await wallet.createCloudVault(passphrase)
                    setRecoveryShown(rec)
                  }
                  setPassphrase('')
                } catch (err) {
                  setAuthMsg(err instanceof Error ? err.message : 'Error con la bóveda')
                } finally {
                  setBusy(false)
                }
              }}
              className="w-full py-2.5 rounded-2xl hero-gradient text-xs font-bold text-white flex items-center justify-center gap-1.5"
            >
              <KeyRound className="w-4 h-4" />
              {syncStatus.hasCloudVault ? 'Desbloquear bóveda' : 'Crear bóveda cifrada E2EE'}
            </button>
            <button type="button" onClick={() => void wallet.signOutCloud()} className="w-full text-xs text-[#a7b1d6] hover:underline">
              Cerrar sesión
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {syncStatus.lastSyncedMs > 0 && (
              <p className="text-[11px] text-[#4ade80]">Última sincronización: {formatDateTime(syncStatus.lastSyncedMs)}</p>
            )}
            <p className={`text-[11px] ${syncStatus.realtimeConnected ? 'text-[#38bdf8]' : 'text-[#a7b1d6]'}`}>
              {syncStatus.realtimeConnected
                ? 'Canal en vivo activo (Supabase Realtime)'
                : 'Sincronización al volver a la app o manual'}
            </p>
            {syncStatus.deviceTrusted && (
              <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#192249]/70 border border-white/10 px-3 py-2">
                <p className="text-[11px] text-[#c7d0ff]">
                  Dispositivo recordado · no pedirá frase maestra
                </p>
                <button
                  type="button"
                  onClick={() => void wallet.forgetThisDevice()}
                  className="text-[11px] font-semibold text-[#fb7185] hover:underline shrink-0"
                >
                  Olvidar
                </button>
              </div>
            )}
            {syncStatus.lastError && <p className="text-[11px] text-[#fb7185]">{syncStatus.lastError}</p>}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void wallet.syncNowCloud()}
                className="flex-1 py-2 rounded-2xl bg-[#5362ff]/25 text-[#c7d0ff] text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncStatus.syncing ? 'animate-spin' : ''}`} />
                Sincronizar ahora
              </button>
              <button type="button" onClick={() => void wallet.signOutCloud()} className="px-3 py-2 rounded-2xl bg-white/5 text-[#a7b1d6] text-xs">
                Salir
              </button>
            </div>
          </div>
        )}
        {authMsg && <p className="text-xs text-[#fde047]">{authMsg}</p>}
      </GlassCard>

      {/* PIN Security */}
      <GlassCard className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          {s.securityEnabled ? <ShieldCheck className="w-5 h-5 text-[#4ade80]" /> : <Lock className="w-5 h-5 text-[#a7b1d6]" />}
          <div>
            <p className="text-sm font-semibold text-[#f7f8ff]">Bloqueo por PIN (PBKDF2)</p>
            <p className="text-[11px] text-[#a7b1d6]">{s.securityEnabled ? 'Activo en este navegador' : 'Desactivado'}</p>
          </div>
        </div>
        {s.securityEnabled ? (
          <button type="button" onClick={() => wallet.disablePin()} className="px-3 py-1.5 rounded-xl bg-white/10 text-xs text-white">
            Desactivar
          </button>
        ) : (
          <button type="button" onClick={() => setPinModal(true)} className="px-3 py-1.5 rounded-xl bg-[#5362ff] text-xs font-semibold text-white">
            Activar
          </button>
        )}
      </GlassCard>

      {/* Backup / Restore / Export (APK compatible!) */}
      <GlassCard className="space-y-2.5">
        <h3 className="text-sm font-bold text-[#f7f8ff]">Respaldos y compatibilidad con APK Android</h3>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              const json = exportApkCompatibleJson(data)
              triggerFileDownload(json, 'angular-wallet-respaldo.json', 'application/json')
              wallet.updateSettings({ lastBackupMs: Date.now() })
              wallet.showToast('Respaldo .json exportado')
            }}
            className="py-2.5 rounded-2xl bg-[#192249] border border-white/10 text-xs font-semibold text-white flex items-center justify-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-[#7281ff]" /> Exportar JSON
          </button>
          <label className="py-2.5 rounded-2xl bg-[#192249] border border-white/10 text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5 text-[#4ade80]" /> Importar APK
            <input type="file" accept=".json,application/json" className="hidden" onChange={handleImportApkJson} />
          </label>
          <button
            type="button"
            onClick={() => triggerFileDownload(exportCsvReport(data), 'angular-wallet.csv', 'text/csv;charset=utf-8')}
            className="py-2.5 rounded-2xl bg-[#10152f] border border-white/10 text-xs text-[#a7b1d6]"
          >
            Exportar CSV
          </button>
          <button
            type="button"
            onClick={() => openPrintableReport(data)}
            className="py-2.5 rounded-2xl bg-[#10152f] border border-white/10 text-xs text-[#a7b1d6]"
          >
            Reporte PDF
          </button>
          <button
            type="button"
            onClick={() => triggerFileDownload(exportIcsReminders(data), 'angular-wallet-recordatorios.ics', 'text/calendar;charset=utf-8')}
            className="col-span-2 py-2.5 rounded-2xl bg-[#10152f] border border-white/10 text-xs text-[#a7b1d6]"
          >
            Descargar calendario de recordatorios (.ics)
          </button>
        </div>
      </GlassCard>

      {/* Danger Zone */}
      <GlassCard className="border-[#fb7185]/30 flex items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-[#fb7185]">Borrar todos los datos</p>
          <p className="text-[11px] text-[#a7b1d6]">Deja la cartera completamente en blanco ($0).</p>
        </div>
        <button type="button" onClick={() => setWipeOpen(true)} className="px-3 py-2 rounded-xl bg-[#fb7185]/20 text-[#fb7185] text-xs font-semibold flex items-center gap-1">
          <Trash2 className="w-3.5 h-3.5" /> Borrar
        </button>
      </GlassCard>

      <SheetModal open={pinModal} title="Configurar PIN de acceso" onClose={() => setPinModal(false)}>
        <div className="space-y-3">
          <input type="password" inputMode="numeric" maxLength={6} value={newPin} onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))} placeholder="4 a 6 dígitos" className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3.5 py-2.5 text-sm text-white text-center tracking-widest" />
          <button
            type="button"
            onClick={async () => {
              if (newPin.length < 4) return
              await wallet.setPin(newPin)
              setNewPin('')
              setPinModal(false)
            }}
            className="w-full py-3 rounded-2xl hero-gradient text-sm font-bold text-white"
          >
            Activar PIN
          </button>
        </div>
      </SheetModal>

      <SheetModal open={Boolean(recoveryShown)} title="Guarda tu llave de recuperación" onClose={() => setRecoveryShown(null)}>
        <div className="space-y-3">
          <p className="text-xs text-[#a7b1d6]">Si olvidas tu frase maestra, esta llave de 24 caracteres es la única forma de recuperar tu bóveda cifrada E2EE:</p>
          <div className="rounded-2xl bg-[#0c1128] border border-[#4ade80]/40 p-3 text-center font-mono text-sm font-bold text-[#4ade80] tracking-wider break-all">
            {recoveryShown}
          </div>
          <button type="button" onClick={() => setRecoveryShown(null)} className="w-full py-3 rounded-2xl hero-gradient text-sm font-bold text-white">
            Ya la guardé
          </button>
        </div>
      </SheetModal>

      <ConfirmDeleteDialog
        open={wipeOpen}
        title="¿Borrar absolutamente todo?"
        description="Se eliminarán los datos locales y tickets adjuntos de este navegador."
        onCancel={() => setWipeOpen(false)}
        onConfirm={async () => {
          await wallet.wipeAllData()
          setWipeOpen(false)
          setName('')
          setCard('')
          setCash('')
          setKoox('')
        }}
      />
    </div>
  )
}
