import { useState } from 'react'
import { CheckCircle2, Plus, Repeat } from 'lucide-react'
import type { WalletController } from '../hooks/useWallet'
import type { PaymentMethod } from '../types/wallet'
import { NON_KOOX_METHODS, PAYMENT_METHOD_LABELS } from '../core/config'
import { currentYearMonth, formatDate, formatMoney, parseMoneyInput } from '../core/format'
import { ConfirmDeleteDialog, DeleteIconButton, EmptyState, GlassCard, ScreenHeader, SheetModal } from '../components/ui'

export function FixedExpensesView({
  wallet,
  onBack,
}: {
  wallet: WalletController
  onBack: () => void
}) {
  const { data } = wallet
  const masked = data.settings.privacyMasked
  const ym = currentYearMonth()
  const [newOpen, setNewOpen] = useState(false)
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [dueDay, setDueDay] = useState('15')
  const [categoryLabel, setCategoryLabel] = useState('Servicio')
  const [payFixedId, setPayFixedId] = useState<number | null>(null)
  const [payAmt, setPayAmt] = useState('')
  const [payMethod, setPayMethod] = useState<PaymentMethod>('DEBITO')
  const [deleteId, setDeleteId] = useState<number | null>(null)

  const monthPayments = data.fixedPayments.filter((p) => p.yearMonth === ym)
  const paidSet = new Set(monthPayments.map((p) => p.fixedId))
  const totalFixed = data.fixedExpenses.filter((f) => f.active).reduce((a, b) => a + b.defaultAmount, 0)
  const totalPaid = monthPayments.reduce((a, b) => a + b.amount, 0)

  return (
    <div className="space-y-4 pb-28">
      <ScreenHeader
        title="Gastos fijos"
        subtitle={`Mes ${ym} · ${formatMoney(totalPaid, masked)} / ${formatMoney(totalFixed, masked)}`}
        onBack={onBack}
        right={
          <button type="button" onClick={() => setNewOpen(true)} className="w-10 h-10 rounded-2xl hero-gradient flex items-center justify-center text-white" aria-label="Nuevo gasto fijo">
            <Plus className="w-5 h-5" />
          </button>
        }
      />

      {data.fixedExpenses.length === 0 ? (
        <EmptyState
          icon={<Repeat className="w-6 h-6" />}
          title="Sin gastos fijos"
          description="Agrega luz, agua, internet, renta u otros pagos mensuales."
          action={
            <button type="button" onClick={() => setNewOpen(true)} className="px-4 py-2 rounded-2xl hero-gradient text-xs font-bold text-white">
              + Agregar gasto fijo
            </button>
          }
        />
      ) : (
        <div className="space-y-2.5">
          {data.fixedExpenses.map((f) => {
            const paid = paidSet.has(f.id)
            const lastPay = data.fixedPayments.find((p) => p.fixedId === f.id && p.yearMonth === ym)
            return (
              <GlassCard key={f.id} className="flex items-center justify-between gap-2 py-3.5">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-[#f7f8ff] truncate">{f.name}</p>
                    {paid && <CheckCircle2 className="w-4 h-4 text-[#4ade80] shrink-0" />}
                  </div>
                  <p className="text-[11px] text-[#a7b1d6]">
                    Día {f.dueDay} · {f.categoryLabel} · {formatMoney(f.defaultAmount, masked)}
                    {lastPay ? ` · Pagado ${formatDate(lastPay.timestamp)}` : ''}
                  </p>
                </div>
                {!paid && (
                  <button
                    type="button"
                    onClick={() => {
                      setPayFixedId(f.id)
                      setPayAmt(String(f.defaultAmount))
                    }}
                    className="px-3 py-1.5 rounded-xl bg-[#4ade80]/20 text-[#4ade80] text-xs font-semibold shrink-0"
                  >
                    Pagar
                  </button>
                )}
                <DeleteIconButton onClick={() => setDeleteId(f.id)} />
              </GlassCard>
            )
          })}
        </div>
      )}

      <SheetModal open={newOpen} title="Nuevo gasto fijo" onClose={() => setNewOpen(false)}>
        <div className="space-y-3">
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nombre (ej: Internet, Luz)" className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3.5 py-2.5 text-sm text-white" />
          <div className="grid grid-cols-2 gap-2">
            <input type="text" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Monto $" className="rounded-2xl bg-[#0c1128] border border-white/15 px-3.5 py-2.5 text-sm text-white tabular-nums" />
            <input type="number" min={1} max={31} value={dueDay} onChange={(e) => setDueDay(e.target.value)} placeholder="Día pago" className="rounded-2xl bg-[#0c1128] border border-white/15 px-3.5 py-2.5 text-sm text-white" />
          </div>
          <input type="text" value={categoryLabel} onChange={(e) => setCategoryLabel(e.target.value)} placeholder="Categoría" className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3.5 py-2.5 text-sm text-white" />
          <button
            type="button"
            onClick={() => {
              if (!name.trim()) return
              wallet.addFixedExpense({
                name: name.trim(),
                defaultAmount: Math.max(0, parseMoneyInput(amount) ?? 0),
                isVariable: false,
                dueDay: Math.min(31, Math.max(1, Number(dueDay) || 15)),
                categoryLabel: categoryLabel.trim() || 'Servicio',
                active: true,
                reminderEnabled: true,
                note: '',
              })
              setName('')
              setAmount('')
              setNewOpen(false)
            }}
            className="w-full py-3 rounded-2xl hero-gradient text-sm font-bold text-white"
          >
            Guardar gasto fijo
          </button>
        </div>
      </SheetModal>

      <SheetModal open={payFixedId !== null} title="Registrar pago mensual" onClose={() => setPayFixedId(null)}>
        <div className="space-y-3">
          <input type="text" inputMode="decimal" value={payAmt} onChange={(e) => setPayAmt(e.target.value)} className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3.5 py-2.5 text-sm text-white tabular-nums" />
          <div className="flex flex-wrap gap-1.5">
            {NON_KOOX_METHODS.map((pm) => (
              <button
                key={pm}
                type="button"
                onClick={() => setPayMethod(pm)}
                className={`px-3 py-1.5 rounded-xl text-xs ${payMethod === pm ? 'bg-[#4ade80] text-[#040611] font-semibold' : 'bg-[#192249] text-[#a7b1d6]'}`}
              >
                {PAYMENT_METHOD_LABELS[pm]}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              if (payFixedId === null) return
              wallet.payFixedExpense({
                fixedId: payFixedId,
                yearMonth: ym,
                amount: Math.max(0, parseMoneyInput(payAmt) ?? 0),
                paymentMethod: payMethod,
              })
              setPayFixedId(null)
            }}
            className="w-full py-3 rounded-2xl hero-gradient text-sm font-bold text-white"
          >
            Confirmar pago
          </button>
        </div>
      </SheetModal>

      <ConfirmDeleteDialog
        open={deleteId !== null}
        title="¿Eliminar gasto fijo?"
        description="Se eliminarán sus pagos registrados y se reembolsará el monto a tus saldos."
        onCancel={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId !== null) wallet.deleteFixedExpense(deleteId)
          setDeleteId(null)
        }}
      />
    </div>
  )
}
