import { useState } from 'react'
import { PiggyBank, Plus } from 'lucide-react'
import type { WalletController } from '../hooks/useWallet'
import type { PaymentMethod } from '../types/wallet'
import { APP_CONFIG, NON_KOOX_METHODS, PAYMENT_METHOD_LABELS } from '../core/config'
import { formatMoney, parseMoneyInput } from '../core/format'
import { ConfirmDeleteDialog, DeleteIconButton, EmptyState, GlassCard, ProgressBar, ScreenHeader, SheetModal } from '../components/ui'

export function SavingsGoalsView({
  wallet,
  onBack,
}: {
  wallet: WalletController
  onBack: () => void
}) {
  const { data } = wallet
  const masked = data.settings.privacyMasked
  const [newOpen, setNewOpen] = useState(false)
  const [name, setName] = useState('')
  const [target, setTarget] = useState('')
  const [monthly, setMonthly] = useState('')
  const [moveGoalId, setMoveGoalId] = useState<number | null>(null)
  const [moveAmt, setMoveAmt] = useState('')
  const [isWithdraw, setIsWithdraw] = useState(false)
  const [syncBal, setSyncBal] = useState(false)
  const [moveMethod, setMoveMethod] = useState<PaymentMethod>('DEBITO')
  const [deleteId, setDeleteId] = useState<number | null>(null)

  return (
    <div className="space-y-4 pb-28">
      <ScreenHeader
        title="Metas de ahorro"
        subtitle="Progreso visual con abonos o retiros"
        onBack={onBack}
        right={
          <button type="button" onClick={() => setNewOpen(true)} className="w-10 h-10 rounded-2xl hero-gradient flex items-center justify-center text-white" aria-label="Nueva meta">
            <Plus className="w-5 h-5" />
          </button>
        }
      />

      {data.savingsGoals.length === 0 ? (
        <EmptyState
          icon={<PiggyBank className="w-6 h-6" />}
          title="Sin metas de ahorro"
          description="Crea objetivos como fondo de emergencia, viaje o compra importante."
          action={
            <button type="button" onClick={() => setNewOpen(true)} className="px-4 py-2 rounded-2xl hero-gradient text-xs font-bold text-white">
              + Nueva meta
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {data.savingsGoals.map((g) => {
            const pct = g.targetAmount > 0 ? Math.min(100, Math.round((g.savedAmount / g.targetAmount) * 100)) : 0
            return (
              <GlassCard key={g.id} className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[#f7f8ff]">{g.name}</p>
                    <p className="text-xs text-[#a7b1d6] tabular-nums">
                      {formatMoney(g.savedAmount, masked)} / {formatMoney(g.targetAmount, masked)} ({pct}%)
                    </p>
                  </div>
                  <DeleteIconButton onClick={() => setDeleteId(g.id)} />
                </div>
                <ProgressBar value={g.savedAmount} max={g.targetAmount} color={g.colorHex} />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMoveGoalId(g.id)
                      setIsWithdraw(false)
                      setMoveAmt('')
                    }}
                    className="flex-1 py-1.5 rounded-xl bg-[#4ade80]/20 text-[#4ade80] text-xs font-semibold"
                  >
                    + Abonar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMoveGoalId(g.id)
                      setIsWithdraw(true)
                      setMoveAmt('')
                    }}
                    className="flex-1 py-1.5 rounded-xl bg-[#192249] text-[#a7b1d6] text-xs font-semibold"
                  >
                    Retirar
                  </button>
                </div>
              </GlassCard>
            )
          })}
        </div>
      )}

      <SheetModal open={newOpen} title="Nueva meta de ahorro" onClose={() => setNewOpen(false)}>
        <div className="space-y-3">
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nombre de la meta" className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3.5 py-2.5 text-sm text-white" />
          <div className="grid grid-cols-2 gap-2">
            <input type="text" inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="Meta $" className="rounded-2xl bg-[#0c1128] border border-white/15 px-3 py-2.5 text-sm text-white tabular-nums" />
            <input type="text" inputMode="decimal" value={monthly} onChange={(e) => setMonthly(e.target.value)} placeholder="Plan $/mes" className="rounded-2xl bg-[#0c1128] border border-white/15 px-3 py-2.5 text-sm text-white tabular-nums" />
          </div>
          <button
            type="button"
            onClick={() => {
              const t = parseMoneyInput(target) ?? 0
              if (!name.trim() || t <= 0) return
              wallet.addSavingsGoal({
                name: name.trim(),
                targetAmount: t,
                monthlyPlan: Math.max(0, parseMoneyInput(monthly) ?? 0),
                colorHex: APP_CONFIG.avatarPalette[data.savingsGoals.length % APP_CONFIG.avatarPalette.length],
                deadlineMs: 0,
                note: '',
              })
              setName('')
              setTarget('')
              setMonthly('')
              setNewOpen(false)
            }}
            className="w-full py-3 rounded-2xl hero-gradient text-sm font-bold text-white"
          >
            Crear meta
          </button>
        </div>
      </SheetModal>

      <SheetModal open={moveGoalId !== null} title={isWithdraw ? 'Retirar de meta' : 'Abonar a meta'} onClose={() => setMoveGoalId(null)}>
        <div className="space-y-3">
          <input type="text" inputMode="decimal" value={moveAmt} onChange={(e) => setMoveAmt(e.target.value)} placeholder="Monto $" className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3.5 py-2.5 text-sm text-white tabular-nums" />
          <label className="flex items-center gap-2 text-xs text-[#f7f8ff]">
            <input type="checkbox" checked={syncBal} onChange={(e) => setSyncBal(e.target.checked)} className="accent-[#5362ff]" />
            Actualizar saldo disponible (Tarjeta / Efectivo)
          </label>
          {syncBal && (
            <div className="flex flex-wrap gap-1.5">
              {NON_KOOX_METHODS.map((pm) => (
                <button key={pm} type="button" onClick={() => setMoveMethod(pm)} className={`px-2.5 py-1 rounded-xl text-xs ${moveMethod === pm ? 'bg-[#5362ff] text-white' : 'bg-[#192249] text-[#a7b1d6]'}`}>
                  {PAYMENT_METHOD_LABELS[pm]}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              const val = parseMoneyInput(moveAmt) ?? 0
              if (moveGoalId === null || val <= 0) return
              wallet.contributeSavingsGoal(moveGoalId, isWithdraw ? -val : val, isWithdraw ? 'Retiro' : 'Abono', syncBal ? moveMethod : null)
              setMoveGoalId(null)
            }}
            className="w-full py-3 rounded-2xl hero-gradient text-sm font-bold text-white"
          >
            Confirmar
          </button>
        </div>
      </SheetModal>

      <ConfirmDeleteDialog
        open={deleteId !== null}
        onCancel={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId !== null) wallet.deleteSavingsGoal(deleteId)
          setDeleteId(null)
        }}
      />
    </div>
  )
}
