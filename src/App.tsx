import { useCallback, useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { BellRing, ShieldCheck, Wallet } from 'lucide-react'
import { useWallet } from './hooks/useWallet'
import type { AppRoute, QuickEntryMode } from './types/wallet'
import { formatMoney, parseMoneyInput } from './core/format'
import { getDueScheduledPayments } from './core/notifications'
import { isSupabaseConfigured } from './core/supabase'
import { AuthGate } from './components/AuthGate'
import { FloatingDock, PinLockOverlay, UndoToast } from './components/ui'
import { HomeView } from './views/HomeView'
import { ModulesView } from './views/ModulesView'
import { QuickEntrySheet } from './views/QuickEntrySheet'
import { TransportView } from './views/TransportView'
import { GeneralExpensesView } from './views/GeneralExpensesView'
import { MedicinesView } from './views/MedicinesView'
import { LaundryView } from './views/LaundryView'
import { FixedExpensesView } from './views/FixedExpensesView'
import { TransfersView } from './views/TransfersView'
import { SavingsGoalsView } from './views/SavingsGoalsView'
import { BasketPricesView } from './views/BasketPricesView'
import { PaymentRemindersView } from './views/PaymentRemindersView'
import { CashAuditView } from './views/CashAuditView'
import { RoutinesView } from './views/RoutinesView'
import { AnalyticsView } from './views/AnalyticsView'
import { SearchView } from './views/SearchView'
import { SettingsView } from './views/SettingsView'

const ACTION_PARAM_MAP: Record<string, QuickEntryMode> = {
  gasto: 'GASTO',
  koox: 'VIAJE_KOOX',
  recarga: 'RECARGA_KOOX',
  ingreso: 'INGRESO',
}

export function App() {
  const wallet = useWallet()
  const [route, setRoute] = useState<AppRoute>('HOME')
  const [stack, setStack] = useState<AppRoute[]>([])
  const [quickOpen, setQuickOpen] = useState(false)
  const [quickMode, setQuickMode] = useState<QuickEntryMode>('GASTO')
  const [isCreatingLaundry, setIsCreatingLaundry] = useState(false)

  // Clean empty onboarding state
  const [obName, setObName] = useState('')
  const [obCard, setObCard] = useState('')
  const [obCash, setObCash] = useState('')
  const [obKoox, setObKoox] = useState('')

  const navigate = useCallback((next: AppRoute) => {
    setRoute((cur) => {
      if (cur === next) return cur
      setStack((prev) => [...prev.slice(-12), cur])
      return next
    })
  }, [])

  const goBack = useCallback(() => {
    setStack((prev) => {
      if (prev.length === 0) {
        setRoute('HOME')
        return prev
      }
      const next = prev[prev.length - 1]
      setRoute(next)
      return prev.slice(0, -1)
    })
  }, [])

  const openQuick = useCallback((mode: QuickEntryMode = 'GASTO') => {
    setQuickMode(mode)
    setQuickOpen(true)
  }, [])

  const canHandleShortcut =
    wallet.unlocked &&
    wallet.data.settings.onboardingCompleted &&
    (!isSupabaseConfigured || wallet.localOnlyMode || wallet.syncStatus.vaultUnlocked)

  useEffect(() => {
    if (!canHandleShortcut) return
    const params = new URLSearchParams(window.location.search)
    const raw = params.get('action')?.toLowerCase() ?? ''
    const mode = ACTION_PARAM_MAP[raw]
    if (!mode) return
    openQuick(mode)
    params.delete('action')
    const query = params.toString()
    const cleanUrl = `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`
    window.history.replaceState(null, '', cleanUrl)
  }, [canHandleShortcut, openQuick])

  const duePayments = useMemo(
    () => getDueScheduledPayments(wallet.data.scheduledPayments, wallet.nowMs),
    [wallet.data.scheduledPayments, wallet.nowMs]
  )

  if (!wallet.unlocked) {
    return <PinLockOverlay onVerify={wallet.verifyUnlockPin} />
  }

  // Login & Zero-Knowledge E2EE Cloud Vault Gate (same flow as Calendar Finance)
  if (isSupabaseConfigured && !wallet.localOnlyMode) {
    if (!wallet.authReady) {
      return (
        <div className="aurora-bg min-h-[100dvh] flex flex-col items-center justify-center gap-3">
          <div className="w-10 h-10 rounded-2xl hero-gradient animate-pulse" />
          <p className="text-xs text-[#a7b1d6]">Cargando sesión...</p>
        </div>
      )
    }
    if (wallet.passwordRecovery) {
      return (
        <AuthGate
          mode="reset_password"
          email={wallet.syncStatus.userEmail}
          onResetPassword={wallet.updateAccountPassword}
        />
      )
    }
    if (!wallet.syncStatus.userId) {
      return (
        <AuthGate
          mode="needs_auth"
          onSignIn={wallet.signInCloud}
          onSignUp={wallet.signUpCloud}
          onForgotPassword={wallet.requestPasswordReset}
          onContinueLocal={wallet.continueLocalOnly}
        />
      )
    }
    if (wallet.recoveryKeyToReveal) {
      return (
        <AuthGate
          mode="recovery_reveal"
          email={wallet.syncStatus.userEmail}
          recoveryKey={wallet.recoveryKeyToReveal}
          onConfirmRecoverySaved={wallet.confirmRecoverySaved}
        />
      )
    }
    if (!wallet.syncStatus.hasCloudVault) {
      return (
        <AuthGate
          mode="needs_vault_setup"
          email={wallet.syncStatus.userEmail}
          onSetupVault={async (pass) => {
            await wallet.createCloudVault(pass)
          }}
          onSignOut={wallet.signOutCloud}
        />
      )
    }
    if (!wallet.syncStatus.vaultUnlocked) {
      return (
        <AuthGate
          mode="locked"
          email={wallet.syncStatus.userEmail}
          onUnlockVault={(pass) => wallet.unlockCloudVault(pass, false)}
          onUnlockWithRecovery={(key) => wallet.unlockCloudVault(key, true)}
          onSignOut={wallet.signOutCloud}
        />
      )
    }
  }

  if (!wallet.data.settings.onboardingCompleted) {
    return (
      <div className="aurora-bg min-h-[100dvh] flex flex-col items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 1, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="glass-card-elevated rounded-[32px] p-6 w-full max-w-sm space-y-5"
        >
          <div className="flex flex-col items-center text-center gap-3">
            <div className="w-16 h-16 rounded-3xl hero-gradient flex items-center justify-center">
              <Wallet className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#f7f8ff] tracking-tight">
                Angular Wallet Personal
              </h1>
              <p className="text-xs text-[#a7b1d6] mt-1">
                Control de gastos, Tarjeta Ko'ox, medicinas, lavandería y recordatorios. Listo para PWA y Supabase E2EE.
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            <input
              type="text"
              value={obName}
              onChange={(e) => setObName(e.target.value)}
              placeholder="Tu nombre (opcional)"
              className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-[#6b769e] outline-none focus:border-[#7281ff]"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                inputMode="decimal"
                value={obCard}
                onChange={(e) => setObCard(e.target.value)}
                placeholder="Tarjeta ($0)"
                className="rounded-2xl bg-[#0c1128] border border-white/15 px-3 py-2.5 text-sm text-white tabular-nums outline-none"
              />
              <input
                type="text"
                inputMode="decimal"
                value={obCash}
                onChange={(e) => setObCash(e.target.value)}
                placeholder="Efectivo ($0)"
                className="rounded-2xl bg-[#0c1128] border border-white/15 px-3 py-2.5 text-sm text-white tabular-nums outline-none"
              />
            </div>
            <input
              type="text"
              inputMode="decimal"
              value={obKoox}
              onChange={(e) => setObKoox(e.target.value)}
              placeholder="Tarjeta Ko'ox aparte ($0)"
              className="w-full rounded-2xl bg-[#0c1128] border border-[#a87cff]/40 px-3.5 py-2.5 text-sm text-white tabular-nums outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() =>
              wallet.completeOnboarding({
                userName: obName,
                cardBalance: parseMoneyInput(obCard) ?? 0,
                cashBalance: parseMoneyInput(obCash) ?? 0,
                kooxBalance: parseMoneyInput(obKoox) ?? 0,
              })
            }
            className="w-full py-3.5 rounded-2xl hero-gradient text-sm font-bold text-white"
          >
            Empezar en limpio
          </button>

          <p className="text-[11px] text-[#6b769e] text-center flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#4ade80]" />
            Sin datos de prueba precargados. Privacidad local o E2EE.
          </p>
        </motion.div>
      </div>
    )
  }

  const hideDock = quickOpen || route === 'CASH_AUDIT' || (route === 'LAUNDRY' && isCreatingLaundry)

  return (
    <div className="aurora-bg min-h-[100dvh] w-full flex justify-center">
      <div className="w-full max-w-md min-h-[100dvh] px-4 relative">
        {/* Persistent due payment banner */}
        {duePayments.length > 0 && route !== 'REMINDERS' && !hideDock && (
          <div className="no-print sticky top-[calc(var(--safe-top)+0.4rem)] z-20 pt-2">
            <button
              type="button"
              onClick={() => navigate('REMINDERS')}
              className="w-full rounded-2xl bg-[#fb7185]/20 border border-[#fb7185]/50 backdrop-blur-md px-3.5 py-2 flex items-center gap-2.5 text-left"
            >
              <BellRing className="w-4 h-4 text-[#fb7185] shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-[#ffe4e6] truncate">
                  Pago pendiente: {duePayments[0].title}
                </p>
                <p className="text-[11px] text-[#fecdd3] truncate">
                  {formatMoney(duePayments[0].amount, wallet.data.settings.privacyMasked)}
                  {duePayments.length > 1 ? ` (+${duePayments.length - 1} más)` : ''} · Toca para atender
                </p>
              </div>
            </button>
          </div>
        )}

        <AnimatePresence mode="wait">
          <motion.main
            key={route}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
          >
            {route === 'HOME' && (
              <HomeView wallet={wallet} onNavigate={navigate} onOpenQuickEntry={openQuick} />
            )}
            {route === 'MODULES' && (
              <ModulesView wallet={wallet} onNavigate={navigate} onBack={goBack} />
            )}
            {route === 'TRANSPORT' && (
              <TransportView wallet={wallet} onBack={goBack} />
            )}
            {route === 'GENERAL' && (
              <GeneralExpensesView wallet={wallet} onBack={goBack} onOpenQuickEntry={() => openQuick('GASTO')} />
            )}
            {route === 'MEDICINES' && (
              <MedicinesView wallet={wallet} onBack={goBack} />
            )}
            {route === 'LAUNDRY' && (
              <LaundryView wallet={wallet} onBack={goBack} onCreatingChange={setIsCreatingLaundry} />
            )}
            {route === 'FIXED' && (
              <FixedExpensesView wallet={wallet} onBack={goBack} />
            )}
            {route === 'TRANSFERS' && (
              <TransfersView wallet={wallet} onBack={goBack} />
            )}
            {route === 'SAVINGS' && (
              <SavingsGoalsView wallet={wallet} onBack={goBack} />
            )}
            {route === 'BASKET' && (
              <BasketPricesView wallet={wallet} onBack={goBack} />
            )}
            {route === 'REMINDERS' && (
              <PaymentRemindersView wallet={wallet} onBack={goBack} />
            )}
            {route === 'CASH_AUDIT' && (
              <CashAuditView wallet={wallet} onBack={goBack} />
            )}
            {route === 'ROUTINES' && (
              <RoutinesView wallet={wallet} onBack={goBack} />
            )}
            {route === 'ANALYTICS' && (
              <AnalyticsView wallet={wallet} onBack={goBack} />
            )}
            {route === 'SEARCH' && (
              <SearchView wallet={wallet} onBack={goBack} />
            )}
            {route === 'SETTINGS' && (
              <SettingsView wallet={wallet} onBack={goBack} />
            )}
          </motion.main>
        </AnimatePresence>

        {!hideDock && (
          <FloatingDock
            route={route}
            onNavigate={navigate}
            onOpenQuickEntry={() => openQuick('GASTO')}
          />
        )}

        <QuickEntrySheet
          open={quickOpen}
          initialMode={quickMode}
          wallet={wallet}
          onClose={() => setQuickOpen(false)}
        />

        <UndoToast
          undo={wallet.undo}
          toast={wallet.toast}
          onUndo={wallet.performUndo}
          onDismiss={wallet.dismissUndo}
        />
      </div>
    </div>
  )
}
