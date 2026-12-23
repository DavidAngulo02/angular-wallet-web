import { useMemo, useState } from 'react'
import { Download, Printer } from 'lucide-react'
import type { WalletController } from '../hooks/useWallet'
import type { TimeRange } from '../types/wallet'
import { TIME_RANGE_OPTIONS } from '../core/config'
import { buildAnalytics, buildMonthlyHeatmap } from '../core/analytics'
import { exportCsvReport, openPrintableReport, triggerFileDownload } from '../core/apkImportExport'
import { formatMoney } from '../core/format'
import {
  AnimatedBarBreakdown,
  AnimatedDonutChart,
  AnimatedLineChart,
  MonthlyHeatmap,
} from '../components/charts'
import { GlassCard, ScreenHeader } from '../components/ui'

export function AnalyticsView({
  wallet,
  onBack,
}: {
  wallet: WalletController
  onBack: () => void
}) {
  const { data } = wallet
  const masked = data.settings.privacyMasked
  const [range, setRange] = useState<TimeRange>('MES')
  const [tab, setTab] = useState<'CHARTS' | 'HEATMAP'>('CHARTS')
  const now = new Date()
  const [heatYear, setHeatYear] = useState(now.getFullYear())
  const [heatMonth, setHeatMonth] = useState(now.getMonth())

  const stats = useMemo(() => buildAnalytics(data, range), [data, range])
  const heatDays = useMemo(() => buildMonthlyHeatmap(data, heatYear, heatMonth), [data, heatYear, heatMonth])
  const monthLabel = new Intl.DateTimeFormat('es-MX', { month: 'long', year: 'numeric' }).format(
    new Date(heatYear, heatMonth, 1)
  )

  return (
    <div className="space-y-4 pb-28">
      <ScreenHeader
        title="Análisis y gráficas"
        subtitle="Tarjeta + Efectivo separado de Ko'ox"
        onBack={onBack}
        right={
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => {
                triggerFileDownload(exportCsvReport(data), 'angular-wallet.csv', 'text/csv;charset=utf-8')
                wallet.showToast('CSV exportado')
              }}
              aria-label="Exportar CSV"
              className="w-9 h-9 rounded-2xl bg-[#151c3d] border border-white/10 flex items-center justify-center text-[#f7f8ff]"
            >
              <Download className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => openPrintableReport(data)}
              aria-label="Reporte PDF imprimible"
              className="w-9 h-9 rounded-2xl bg-[#151c3d] border border-white/10 flex items-center justify-center text-[#f7f8ff]"
            >
              <Printer className="w-4 h-4" />
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-2">
        {([['CHARTS', 'Gráficas'], ['HEATMAP', 'Calendario heatmap']] as const).map(([id, lbl]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`py-2 rounded-2xl text-xs font-semibold ${tab === id ? 'hero-gradient text-white' : 'bg-[#10152f] text-[#a7b1d6] border border-white/10'}`}
          >
            {lbl}
          </button>
        ))}
      </div>

      {tab === 'CHARTS' ? (
        <>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            {TIME_RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRange(opt.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold shrink-0 ${range === opt.id ? 'bg-[#5362ff] text-white' : 'bg-[#10152f] text-[#a7b1d6] border border-white/10'}`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2">
            <GlassCard className="p-3">
              <p className="text-[10px] text-[#a7b1d6]">Gasto cartera</p>
              <p className="text-sm font-bold text-[#f7f8ff] tabular-nums mt-0.5">{formatMoney(stats.walletSpend, masked)}</p>
            </GlassCard>
            <GlassCard className="p-3 border-[#a87cff]/30">
              <p className="text-[10px] text-[#d8c4ff]">Ko'ox aparte</p>
              <p className="text-sm font-bold text-[#f7f8ff] tabular-nums mt-0.5">{formatMoney(stats.kooxSpend, masked)}</p>
            </GlassCard>
            <GlassCard className="p-3">
              <p className="text-[10px] text-[#4ade80]">Ingresos</p>
              <p className="text-sm font-bold text-[#f7f8ff] tabular-nums mt-0.5">{formatMoney(stats.incomeTotal, masked)}</p>
            </GlassCard>
          </div>

          <GlassCard>
            <h3 className="text-xs font-semibold text-[#a7b1d6] mb-2">Tendencia de gasto</h3>
            <AnimatedLineChart points={stats.trend} masked={masked} />
          </GlassCard>

          <GlassCard>
            <h3 className="text-xs font-semibold text-[#a7b1d6] mb-3">Distribución por módulo</h3>
            <AnimatedDonutChart slices={stats.donut} masked={masked} />
          </GlassCard>

          <GlassCard>
            <h3 className="text-xs font-semibold text-[#a7b1d6] mb-3">Por método de pago</h3>
            <AnimatedBarBreakdown slices={stats.paymentSplit} masked={masked} />
          </GlassCard>
        </>
      ) : (
        <GlassCard className="space-y-3">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                if (heatMonth === 0) {
                  setHeatMonth(11)
                  setHeatYear((y) => y - 1)
                } else setHeatMonth((m) => m - 1)
              }}
              className="px-3 py-1 rounded-xl bg-[#192249] text-xs text-white"
            >
              ‹
            </button>
            <span className="text-sm font-bold text-[#f7f8ff] capitalize">{monthLabel}</span>
            <button
              type="button"
              onClick={() => {
                if (heatMonth === 11) {
                  setHeatMonth(0)
                  setHeatYear((y) => y + 1)
                } else setHeatMonth((m) => m + 1)
              }}
              className="px-3 py-1 rounded-xl bg-[#192249] text-xs text-white"
            >
              ›
            </button>
          </div>
          <MonthlyHeatmap year={heatYear} monthIndex={heatMonth} days={heatDays} masked={masked} />
        </GlassCard>
      )}
    </div>
  )
}
