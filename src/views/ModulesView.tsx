import {
  ArrowLeftRight,
  BellRing,
  Bus,
  Calculator,
  CalendarDays,
  PiggyBank,
  Pill,
  Repeat,
  Settings,
  Shirt,
  ShoppingBasket,
  Tag,
  Zap,
} from 'lucide-react'
import type { WalletController } from '../hooks/useWallet'
import type { AppRoute } from '../types/wallet'
import { formatMoneyCompact } from '../core/format'
import { GlassCard, ScreenHeader } from '../components/ui'

export function ModulesView({
  wallet,
  onNavigate,
  onBack,
}: {
  wallet: WalletController
  onNavigate: (r: AppRoute) => void
  onBack: () => void
}) {
  const { data } = wallet
  const masked = data.settings.privacyMasked

  const items: {
    route: AppRoute
    title: string
    subtitle: string
    color: string
    Icon: typeof Bus
  }[] = [
    {
      route: 'TRANSPORT',
      title: "Ko'ox y transporte",
      subtitle: `${formatMoneyCompact(data.settings.kooxBalance, masked)} aparte`,
      color: '#a87cff',
      Icon: Bus,
    },
    {
      route: 'GENERAL',
      title: 'Gastos generales',
      subtitle: `${data.generalExpenses.length} registros`,
      color: '#fb923c',
      Icon: ShoppingBasket,
    },
    {
      route: 'MEDICINES',
      title: 'Medicinas',
      subtitle: `${data.medicines.length} medicinas`,
      color: '#38bdf8',
      Icon: Pill,
    },
    {
      route: 'LAUNDRY',
      title: 'Lavandería',
      subtitle: `${data.laundryOrders.length} órdenes`,
      color: '#fde047',
      Icon: Shirt,
    },
    {
      route: 'FIXED',
      title: 'Gastos fijos',
      subtitle: `${data.fixedExpenses.length} servicios`,
      color: '#4ade80',
      Icon: Repeat,
    },
    {
      route: 'TRANSFERS',
      title: 'Transferencias',
      subtitle: `${data.transfers.length} movimientos`,
      color: '#7281ff',
      Icon: ArrowLeftRight,
    },
    {
      route: 'REMINDERS',
      title: 'Recordatorios',
      subtitle: `${data.scheduledPayments.filter((p) => p.status === 'PENDIENTE').length} pendientes`,
      color: '#fb7185',
      Icon: BellRing,
    },
    {
      route: 'SAVINGS',
      title: 'Metas de ahorro',
      subtitle: `${data.savingsGoals.length} metas`,
      color: '#2dd4bf',
      Icon: PiggyBank,
    },
    {
      route: 'BASKET',
      title: 'Precios canasta',
      subtitle: `${data.basketItems.length} productos`,
      color: '#fb923c',
      Icon: Tag,
    },
    {
      route: 'CASH_AUDIT',
      title: 'Arqueo efectivo',
      subtitle: 'Conteo billetes/monedas',
      color: '#4ade80',
      Icon: Calculator,
    },
    {
      route: 'ROUTINES',
      title: 'Rutinas 1 toque',
      subtitle: `${data.quickTemplates.length} atajos`,
      color: '#fde047',
      Icon: Zap,
    },
    {
      route: 'ANALYTICS',
      title: 'Gráficas y calendario',
      subtitle: 'Heatmap mensual',
      color: '#38bdf8',
      Icon: CalendarDays,
    },
  ]

  return (
    <div className="space-y-4 pb-28">
      <ScreenHeader
        title="Módulos"
        subtitle="Acceso a todos los apartados"
        onBack={onBack}
        right={
          <button
            type="button"
            onClick={() => onNavigate('SETTINGS')}
            aria-label="Ajustes"
            className="w-10 h-10 rounded-2xl bg-[#151c3d] border border-white/10 flex items-center justify-center text-[#a7b1d6] hover:text-white"
          >
            <Settings className="w-4 h-4" />
          </button>
        }
      />

      <div className="grid grid-cols-2 gap-3">
        {items.map((it) => (
          <GlassCard key={it.route} onClick={() => onNavigate(it.route)} className="flex flex-col gap-3 p-4">
            <div
              className="w-11 h-11 rounded-2xl flex items-center justify-center"
              style={{ backgroundColor: `${it.color}22`, color: it.color }}
            >
              <it.Icon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#f7f8ff] leading-snug">{it.title}</p>
              <p className="text-[11px] text-[#a7b1d6] mt-0.5">{it.subtitle}</p>
            </div>
          </GlassCard>
        ))}
      </div>
    </div>
  )
}
