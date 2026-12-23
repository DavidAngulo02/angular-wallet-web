import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowUpRight,
  Bell,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  Eye,
  EyeOff,
  Pill,
  Settings,
  Shirt,
  ShoppingBasket,
  Ticket,
  User,
  Wallet,
  X,
} from 'lucide-react'
import { Bus } from 'lucide-react'
import type { WalletController } from '../hooks/useWallet'
import type { AppRoute, QuickEntryMode } from '../types/wallet'
import { buildUnifiedEntries, computeAlerts, computeMonthSpend } from '../core/analytics'
import {
  activeKooxFare,
  formatMoney,
  formatMoneyCompact,
  formatShortDate,
  parseMoneyInput,
  totalAvailableBalance,
} from '../core/format'
import { AnimatedMoney, GlassCard, ProgressBar, SheetModal } from '../components/ui'

export function HomeView({
  wallet,
  onNavigate,
  onOpenQuickEntry,
}: {
  wallet: WalletController
  onNavigate: (r: AppRoute) => void
  onOpenQuickEntry: (mode?: QuickEntryMode) => void
}) {
  const { data, isFreeTransferActive, freeTransferMinutesLeft, kooxRidesRemaining } = wallet
  const s = data.settings
  const masked = s.privacyMasked
  const [balancesOpen, setBalancesOpen] = useState(false)
  const [cardInput, setCardInput] = useState(String(s.cardBalance || ''))
  const [cashInput, setCashInput] = useState(String(s.cashBalance || ''))
  const [kooxInput, setKooxInput] = useState(String(s.kooxBalance || ''))

  const monthStats = useMemo(() => computeMonthSpend(data), [data])
  const alerts = useMemo(() => computeAlerts(data), [data])
  const recent = useMemo(() => buildUnifiedEntries(data).slice(0, 6), [data])

  const greeting = s.userName.trim() ? `Hola, ${s.userName.trim().split(/\s+/)[0]}` : 'Hola!'
  const available = totalAvailableBalance(s)

  const checklistItems = [
    {
      done: s.cardBalance > 0 || s.cashBalance > 0,
      label: 'Definir saldo de Tarjeta o Efectivo',
      action: () => {
        setCardInput(s.cardBalance ? String(s.cardBalance) : '')
        setCashInput(s.cashBalance ? String(s.cashBalance) : '')
        setKooxInput(s.kooxBalance ? String(s.kooxBalance) : '')
        setBalancesOpen(true)
      },
    },
    {
      done: s.kooxBalance > 0 || data.trips.length > 0,
      label: "Registrar saldo en Tarjeta Ko'ox (aparte)",
      action: () => onNavigate('TRANSPORT'),
    },
    {
      done: data.laundryPiles.length > 0,
      label: 'Crear tus montones de lavandería',
      action: () => onNavigate('LAUNDRY'),
    },
    {
      done: data.generalExpenses.length > 0 || data.medicinePurchases.length > 0,
      label: 'Agregar tu primer gasto o medicina',
      action: () => onOpenQuickEntry('GASTO'),
    },
  ]
  const pendingChecklist = checklistItems.some((c) => !c.done)
  const showChecklist = !s.onboardingChecklistDismissed && pendingChecklist

  const saveBalances = () => {
    const card = parseMoneyInput(cardInput) ?? 0
    const cash = parseMoneyInput(cashInput) ?? 0
    const koox = parseMoneyInput(kooxInput) ?? 0
    wallet.updateSettings({
      cardBalance: Math.max(0, card),
      cashBalance: Math.max(0, cash),
      kooxBalance: Math.max(0, koox),
    })
    setBalancesOpen(false)
    wallet.showToast('Saldos actualizados')
  }

  return (
    <div className="space-y-4 pb-28">
      {/* Top Bar */}
      <header className="pt-[calc(var(--safe-top)+0.75rem)] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-[#192249] border border-white/10 flex items-center justify-center text-[#7281ff] shrink-0">
            <User className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] text-[#a7b1d6] leading-none">Angular Wallet Personal</p>
            <h1 className="text-xl font-bold text-[#f7f8ff] truncate mt-1">{greeting}</h1>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => wallet.updateSettings({ privacyMasked: !s.privacyMasked })}
            aria-label={masked ? 'Mostrar montos' : 'Ocultar montos'}
            className="w-10 h-10 rounded-2xl bg-[#151c3d] border border-white/10 flex items-center justify-center text-[#a7b1d6] hover:text-white"
          >
            {masked ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('REMINDERS')}
            aria-label="Recordatorios"
            className="relative w-10 h-10 rounded-2xl bg-[#151c3d] border border-white/10 flex items-center justify-center text-[#a7b1d6] hover:text-white"
          >
            <Bell className="w-4 h-4" />
            {alerts.length > 0 && (
              <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#fb7185]" />
            )}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('SETTINGS')}
            aria-label="Ajustes"
            className="w-10 h-10 rounded-2xl bg-[#151c3d] border border-white/10 flex items-center justify-center text-[#a7b1d6] hover:text-white"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Hero Available Balance Card (Tarjeta + Efectivo, excludes Ko'ox) */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="hero-gradient rounded-[28px] p-5 relative overflow-hidden"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-white/80">Saldo disponible (Tarjeta + Efectivo)</p>
            <div className="text-3xl sm:text-4xl font-bold tracking-tight text-white mt-1.5">
              <AnimatedMoney value={available} masked={masked} />
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setCardInput(s.cardBalance ? String(s.cardBalance) : '')
              setCashInput(s.cashBalance ? String(s.cashBalance) : '')
              setKooxInput(s.kooxBalance ? String(s.kooxBalance) : '')
              setBalancesOpen(true)
            }}
            className="px-3 py-1.5 rounded-2xl bg-white text-[#3e4ce0] text-xs font-bold shadow-md active:scale-95 transition shrink-0"
          >
            Ajustar
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 mt-4">
          <div className="rounded-2xl bg-black/20 backdrop-blur-sm px-3 py-2 flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-white/85 shrink-0" />
            <div className="min-w-0">
              <p className="text-[10px] text-white/75">Tarjeta</p>
              <p className="text-xs font-semibold text-white tabular-nums truncate">
                {formatMoney(s.cardBalance, masked)}
              </p>
            </div>
          </div>
          <div className="rounded-2xl bg-black/20 backdrop-blur-sm px-3 py-2 flex items-center gap-2">
            <Wallet className="w-4 h-4 text-white/85 shrink-0" />
            <div className="min-w-0">
              <p className="text-[10px] text-white/75">Efectivo</p>
              <p className="text-xs font-semibold text-white tabular-nums truncate">
                {formatMoney(s.cashBalance, masked)}
              </p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Independent Tarjeta Ko'ox Pill */}
      <GlassCard onClick={() => onNavigate('TRANSPORT')} className="flex items-center justify-between gap-3 py-3.5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-[#a87cff]/20 text-[#a87cff] flex items-center justify-center shrink-0">
            <Ticket className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold text-[#f7f8ff] truncate">Tarjeta Ko'ox</p>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#a87cff]/20 text-[#d8c4ff]">
                Aparte
              </span>
            </div>
            <p className="text-xs text-[#a7b1d6] truncate mt-0.5">
              {isFreeTransferActive
                ? `Transbordo gratis activo · ${freeTransferMinutesLeft} min`
                : `~${kooxRidesRemaining} viajes · Tarifa ${formatMoneyCompact(activeKooxFare(s))}`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="text-right">
            <p className="text-sm font-bold text-[#f7f8ff] tabular-nums">
              {formatMoney(s.kooxBalance, masked)}
            </p>
            <p className="text-[10px] text-[#a7b1d6]">
              Mes: {formatMoneyCompact(monthStats.kooxSpend, masked)}
            </p>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              wallet.addTransportTrip({
                mode: 'KOOX_TRONCAL',
                routeName: isFreeTransferActive ? 'Transbordo Ko\'ox' : 'Viaje rápido Ko\'ox',
                amount: activeKooxFare(s),
                isFreeTransfer: isFreeTransferActive,
                isPreferential: s.kooxUsePreferential,
                paymentMethod: 'KOOX',
              })
            }}
            aria-label={isFreeTransferActive ? 'Registrar transbordo gratis Ko\'ox' : 'Registrar viaje Ko\'ox en 1 toque'}
            className="px-2.5 py-2 rounded-xl bg-[#a87cff]/25 hover:bg-[#a87cff]/35 border border-[#a87cff]/40 text-[11px] font-bold text-[#f7f8ff] active:scale-95 transition shrink-0"
          >
            {isFreeTransferActive ? 'Gratis' : '+1'}
          </button>
        </div>
      </GlassCard>

      {/* Unique Quick Actions (no duplicate icons!) */}
      <div className="grid grid-cols-4 gap-2">
        {[
          { label: 'Gasto', Icon: ShoppingBasket, color: '#fb923c', fn: () => onOpenQuickEntry('GASTO') },
          { label: 'Ko\'ox', Icon: Bus, color: '#a87cff', fn: () => onOpenQuickEntry('VIAJE_KOOX') },
          { label: 'Medicina', Icon: Pill, color: '#38bdf8', fn: () => onNavigate('MEDICINES') },
          { label: 'Ropa', Icon: Shirt, color: '#fde047', fn: () => onNavigate('LAUNDRY') },
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={item.fn}
            className="glass-card rounded-2xl py-3 px-1.5 flex flex-col items-center gap-1.5 active:scale-95 transition"
          >
            <item.Icon className="w-5 h-5" style={{ color: item.color }} />
            <span className="text-[11px] font-medium text-[#f7f8ff] truncate max-w-full">
              {item.label}
            </span>
          </button>
        ))}
      </div>

      {/* Onboarding Checklist */}
      {showChecklist && (
        <GlassCard className="border-[#5362ff]/40">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <p className="text-sm font-bold text-[#f7f8ff]">Primeros pasos</p>
            <button
              type="button"
              onClick={() => wallet.updateSettings({ onboardingChecklistDismissed: true })}
              aria-label="Ocultar lista"
              className="text-[#a7b1d6] hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-2">
            {checklistItems.map((c) => (
              <button
                key={c.label}
                type="button"
                onClick={c.action}
                className="w-full flex items-center gap-2.5 text-left py-1.5 px-2 rounded-xl hover:bg-white/5 transition"
              >
                <CheckCircle2
                  className={`w-4 h-4 shrink-0 ${c.done ? 'text-[#4ade80]' : 'text-[#6b769e]'}`}
                />
                <span className={`text-xs flex-1 ${c.done ? 'line-through text-[#6b769e]' : 'text-[#f7f8ff]'}`}>
                  {c.label}
                </span>
                {!c.done && <ChevronRight className="w-3.5 h-3.5 text-[#a7b1d6]" />}
              </button>
            ))}
          </div>
        </GlassCard>
      )}

      {/* Monthly Budget Card */}
      <GlassCard onClick={() => onNavigate('ANALYTICS')}>
        <div className="flex items-center justify-between gap-2 mb-2">
          <div>
            <p className="text-xs text-[#a7b1d6]">Presupuesto mensual (Tarjeta + Efectivo)</p>
            <p className="text-base font-bold text-[#f7f8ff] tabular-nums mt-0.5">
              {formatMoney(monthStats.walletSpend, masked)}{' '}
              <span className="text-xs font-normal text-[#a7b1d6]">
                / {formatMoneyCompact(s.monthlyBudget, masked)}
              </span>
            </p>
          </div>
          <ArrowUpRight className="w-4 h-4 text-[#a7b1d6]" />
        </div>
        <ProgressBar
          value={monthStats.walletSpend}
          max={s.monthlyBudget}
          color={monthStats.walletSpend > s.monthlyBudget ? '#fb7185' : '#5362ff'}
        />
        <div className="flex items-center justify-between text-[11px] text-[#a7b1d6] mt-2">
          <span>
            Sugerido: {formatMoneyCompact(monthStats.dailySuggested, masked)}/día ({monthStats.daysLeft} d)
          </span>
          <span className="text-[#4ade80]">
            Ingresos: {formatMoneyCompact(monthStats.monthIncome, masked)}
          </span>
        </div>
      </GlassCard>

      {/* Active Alerts */}
      {alerts.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#a7b1d6] px-1">
            Alertas activas
          </p>
          {alerts.slice(0, 3).map((a) => (
            <GlassCard
              key={a.id}
              onClick={() => onNavigate(a.route)}
              className="py-3 flex items-center gap-3"
            >
              <AlertTriangle className="w-4 h-4 shrink-0" style={{ color: a.color }} />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[#f7f8ff] truncate">{a.title}</p>
                <p className="text-[11px] text-[#a7b1d6] truncate">{a.detail}</p>
              </div>
              <ChevronRight className="w-4 h-4 text-[#6b769e] shrink-0" />
            </GlassCard>
          ))}
        </div>
      )}

      {/* Recent Movements */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#a7b1d6]">
            Movimientos recientes
          </p>
          {recent.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('SEARCH')}
              className="text-xs text-[#7281ff] hover:underline"
            >
              Ver todos
            </button>
          )}
        </div>
        {recent.length === 0 ? (
          <GlassCard className="py-6 text-center">
            <p className="text-sm font-medium text-[#f7f8ff]">Sin movimientos todavía</p>
            <p className="text-xs text-[#a7b1d6] mt-1">
              Toca el botón central <strong className="text-white">+</strong> para registrar tu primer gasto o ingreso.
            </p>
          </GlassCard>
        ) : (
          <div className="space-y-2">
            {recent.map((e) => (
              <GlassCard key={e.uid} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-2.5 h-8 rounded-full shrink-0"
                    style={{ backgroundColor: e.accentColor }}
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#f7f8ff] truncate">{e.title}</p>
                    <p className="text-[11px] text-[#a7b1d6] truncate">
                      {formatShortDate(e.timestamp)} · {e.subtitle}
                    </p>
                  </div>
                </div>
                <span
                  className={`text-sm font-semibold tabular-nums shrink-0 ${
                    e.isIncome ? 'text-[#4ade80]' : 'text-[#f7f8ff]'
                  }`}
                >
                  {e.isIncome ? '+' : '-'}
                  {formatMoney(e.amount, masked)}
                </span>
              </GlassCard>
            ))}
          </div>
        )}
      </div>

      {/* Edit 3 Independent Balances Sheet */}
      <SheetModal
        open={balancesOpen}
        title="Saldos independientes"
        onClose={() => setBalancesOpen(false)}
      >
        <div className="space-y-3.5">
          <p className="text-xs text-[#a7b1d6]">
            La <strong className="text-[#d8c4ff]">Tarjeta Ko'ox</strong> se lleva aparte y no se suma al saldo de Tarjeta + Efectivo.
          </p>
          <div>
            <label className="text-xs text-[#a7b1d6] block mb-1">Tarjeta (débito / crédito / vales)</label>
            <input
              type="text"
              inputMode="decimal"
              value={cardInput}
              onChange={(e) => setCardInput(e.target.value)}
              placeholder="0.00"
              className="w-full rounded-2xl bg-[#10152f] border border-white/15 px-3.5 py-2.5 text-sm text-white tabular-nums outline-none focus:border-[#7281ff]"
            />
          </div>
          <div>
            <label className="text-xs text-[#a7b1d6] block mb-1">Efectivo</label>
            <input
              type="text"
              inputMode="decimal"
              value={cashInput}
              onChange={(e) => setCashInput(e.target.value)}
              placeholder="0.00"
              className="w-full rounded-2xl bg-[#10152f] border border-white/15 px-3.5 py-2.5 text-sm text-white tabular-nums outline-none focus:border-[#7281ff]"
            />
          </div>
          <div>
            <label className="text-xs text-[#a7b1d6] block mb-1">Tarjeta Ko'ox (aparte)</label>
            <input
              type="text"
              inputMode="decimal"
              value={kooxInput}
              onChange={(e) => setKooxInput(e.target.value)}
              placeholder="0.00"
              className="w-full rounded-2xl bg-[#10152f] border border-[#a87cff]/40 px-3.5 py-2.5 text-sm text-white tabular-nums outline-none focus:border-[#a87cff]"
            />
          </div>
          <button
            type="button"
            onClick={saveBalances}
            className="w-full py-3 rounded-2xl hero-gradient text-sm font-bold text-white"
          >
            Guardar saldos
          </button>
        </div>
      </SheetModal>
    </div>
  )
}
