import { useMemo, useState } from 'react'
import { Minus, Plus, RotateCcw } from 'lucide-react'
import type { WalletController } from '../hooks/useWallet'
import { formatMoney } from '../core/format'
import { GlassCard, ScreenHeader } from '../components/ui'

const DENOMS = [1000, 500, 200, 100, 50, 20, 10, 5, 2, 1]

export function CashAuditView({
  wallet,
  onBack,
}: {
  wallet: WalletController
  onBack: () => void
}) {
  const { data } = wallet
  const [counts, setCounts] = useState<Record<number, number>>({})
  const countedTotal = useMemo(
    () => DENOMS.reduce((acc, d) => acc + d * (counts[d] ?? 0), 0),
    [counts]
  )
  const expected = data.settings.cashBalance
  const diff = +(countedTotal - expected).toFixed(2)
  const hasCount = countedTotal > 0

  return (
    <div className="min-h-[100dvh] flex flex-col pb-[calc(var(--safe-bottom)+1rem)]">
      <ScreenHeader
        title="Arqueo de efectivo"
        subtitle="Conteo físico de billetes y monedas MXN"
        onBack={onBack}
        right={
          hasCount ? (
            <button
              type="button"
              onClick={() => setCounts({})}
              aria-label="Reiniciar conteo de arqueo"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-[#fb7185]/20 text-xs font-semibold text-[#fb7185] transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Limpiar</span>
            </button>
          ) : undefined
        }
      />

      <div className="space-y-2 mt-3 flex-1">
        {DENOMS.map((d) => {
          const qty = counts[d] ?? 0
          const isBill = d >= 20
          return (
            <GlassCard key={d} className="py-2.5 px-3.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#f7f8ff] tabular-nums">${d}</p>
                <p className="text-[11px] text-[#a7b1d6]">{isBill ? 'Billete' : 'Moneda'}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCounts((c) => ({ ...c, [d]: Math.max(0, (c[d] ?? 0) - 1) }))}
                  aria-label={`Restar ${isBill ? 'billete' : 'moneda'} de $${d}`}
                  className="w-11 h-11 rounded-xl bg-[#192249] hover:bg-[#232f62] active:scale-95 flex items-center justify-center text-white transition shrink-0"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-8 text-center text-sm font-bold text-white tabular-nums">{qty}</span>
                <button
                  type="button"
                  onClick={() => setCounts((c) => ({ ...c, [d]: (c[d] ?? 0) + 1 }))}
                  aria-label={`Sumar ${isBill ? 'billete' : 'moneda'} de $${d}`}
                  className="w-11 h-11 rounded-xl bg-[#5362ff] hover:bg-[#6270ff] active:scale-95 flex items-center justify-center text-white transition shrink-0"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <span className="w-20 text-right text-xs font-semibold text-[#a7b1d6] tabular-nums">
                {formatMoney(d * qty)}
              </span>
            </GlassCard>
          )
        })}
      </div>

      <div className="sticky bottom-0 pt-3 mt-3 bg-[#040611]/95 backdrop-blur-md space-y-2.5 pb-[calc(var(--safe-bottom)+0.5rem)]">
        <GlassCard className="py-3 flex items-center justify-between text-xs">
          <div>
            <p className="text-[#a7b1d6]">Contado: <strong className="text-white tabular-nums">{formatMoney(countedTotal)}</strong></p>
            <p className="text-[#a7b1d6]">Registrado: <strong className="text-white tabular-nums">{formatMoney(expected)}</strong></p>
          </div>
          <div className="text-right">
            <p className="text-[11px] text-[#a7b1d6]">Diferencia</p>
            <p className={`text-sm font-bold tabular-nums ${diff === 0 ? 'text-[#4ade80]' : diff > 0 ? 'text-[#38bdf8]' : 'text-[#fb7185]'}`}>
              {diff > 0 ? '+' : ''}{formatMoney(diff)}
            </p>
          </div>
        </GlassCard>
        <button
          type="button"
          onClick={() => {
            wallet.updateSettings({
              cashBalance: countedTotal,
              cashLastAuditMs: Date.now(),
              cashLastDiff: diff,
            })
            wallet.showToast('Saldo de efectivo ajustado al arqueo')
            onBack()
          }}
          className="w-full py-3.5 rounded-2xl hero-gradient text-sm font-bold text-white"
        >
          Aplicar {formatMoney(countedTotal)} a Efectivo
        </button>
      </div>
    </div>
  )
}
