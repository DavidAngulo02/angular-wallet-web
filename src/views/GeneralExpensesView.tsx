import { useMemo, useState } from 'react'
import { Copy, Plus, ShoppingBasket, Trash2 } from 'lucide-react'
import type { WalletController } from '../hooks/useWallet'
import type { GeneralCategory, GeneralExpense, PaymentMethod } from '../types/wallet'
import { GENERAL_CATEGORIES, NON_KOOX_METHODS, PAYMENT_METHOD_LABELS } from '../core/config'
import { formatDateTime, formatMoney, parseMoneyInput } from '../core/format'
import { AnimatedBarBreakdown } from '../components/charts'
import { EmptyState, GlassCard, ScreenHeader, SheetModal, SwipeableRow } from '../components/ui'

export function GeneralExpensesView({
  wallet,
  onBack,
  onOpenQuickEntry,
}: {
  wallet: WalletController
  onBack: () => void
  onOpenQuickEntry: () => void
}) {
  const { data } = wallet
  const masked = data.settings.privacyMasked
  const [filterCat, setFilterCat] = useState<GeneralCategory | 'ALL'>('ALL')
  const [editing, setEditing] = useState<GeneralExpense | null>(null)
  const [eAmt, setEAmt] = useState('')
  const [eCat, setECat] = useState<GeneralCategory>('TIENDITA')
  const [eMerchant, setEMerchant] = useState('')
  const [eNote, setENote] = useState('')
  const [eMethod, setEMethod] = useState<PaymentMethod>('EFECTIVO')

  const duplicateExpense = (g: GeneralExpense) => {
    wallet.addGeneralExpense({
      timestamp: Date.now(),
      category: g.category,
      merchant: g.merchant,
      amount: g.amount,
      paymentMethod: g.paymentMethod,
      note: g.note,
      tags: g.tags,
      receiptPath: '',
    })
  }

  const breakdown = useMemo(() => {
    const map = new Map<GeneralCategory, number>()
    for (const g of data.generalExpenses) {
      map.set(g.category, (map.get(g.category) ?? 0) + g.amount)
    }
    return (Object.keys(GENERAL_CATEGORIES) as GeneralCategory[]).map((cat) => ({
      label: GENERAL_CATEGORIES[cat].label,
      value: map.get(cat) ?? 0,
      color: GENERAL_CATEGORIES[cat].color,
    }))
  }, [data.generalExpenses])

  const filtered = useMemo(
    () =>
      data.generalExpenses.filter((g) => filterCat === 'ALL' || g.category === filterCat),
    [data.generalExpenses, filterCat]
  )

  return (
    <div className="space-y-4 pb-28">
      <ScreenHeader
        title="Gastos generales"
        subtitle="Desliza: ← eliminar · → duplicar"
        onBack={onBack}
        right={
          <button
            type="button"
            onClick={onOpenQuickEntry}
            aria-label="Nuevo gasto"
            className="w-10 h-10 rounded-2xl hero-gradient flex items-center justify-center text-white"
          >
            <Plus className="w-5 h-5" />
          </button>
        }
      />

      <GlassCard>
        <AnimatedBarBreakdown slices={breakdown} masked={masked} />
      </GlassCard>

      <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setFilterCat('ALL')}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 ${filterCat === 'ALL' ? 'hero-gradient text-white' : 'bg-[#10152f] text-[#a7b1d6] border border-white/10'}`}
        >
          Todos
        </button>
        {(Object.keys(GENERAL_CATEGORIES) as GeneralCategory[]).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilterCat(cat)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 border ${filterCat === cat ? 'text-[#040611] border-transparent' : 'bg-[#10152f] text-[#a7b1d6] border-white/10'}`}
            style={filterCat === cat ? { backgroundColor: GENERAL_CATEGORIES[cat].color } : undefined}
          >
            {GENERAL_CATEGORIES[cat].label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<ShoppingBasket className="w-6 h-6" />}
          title="Sin gastos en esta categoría"
          description="Usa el botón + para registrar tu compra."
        />
      ) : (
        <div className="space-y-2">
          {filtered.map((g) => {
            const cat = GENERAL_CATEGORIES[g.category]
            const showSubtitle = g.merchant && g.merchant.toLowerCase() !== cat.label.toLowerCase()
            return (
              <SwipeableRow
                key={g.id}
                onDelete={() => wallet.deleteGeneralExpense(g.id)}
                onSecondaryAction={() => duplicateExpense(g)}
                secondaryLabel="Repetir"
              >
                <GlassCard className="py-3 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(g)
                      setEAmt(String(g.amount))
                      setECat(g.category)
                      setEMerchant(g.merchant)
                      setENote(g.note)
                      setEMethod(g.paymentMethod)
                    }}
                    className="flex items-center gap-3 min-w-0 flex-1 text-left"
                  >
                    <span className="w-2.5 h-8 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#f7f8ff] truncate">
                        {showSubtitle ? g.merchant : cat.label}
                      </p>
                      <p className="text-[11px] text-[#a7b1d6] truncate">
                        {formatDateTime(g.timestamp)} · {PAYMENT_METHOD_LABELS[g.paymentMethod]}
                        {g.note ? ` · ${g.note}` : ''}
                      </p>
                    </div>
                  </button>
                  <span className="text-sm font-bold text-[#f7f8ff] tabular-nums shrink-0 pr-1">
                    {formatMoney(g.amount, masked)}
                  </span>
                </GlassCard>
              </SwipeableRow>
            )
          })}
        </div>
      )}

      <SheetModal open={Boolean(editing)} title="Editar gasto" onClose={() => setEditing(null)}>
        {editing && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(GENERAL_CATEGORIES) as GeneralCategory[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setECat(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${eCat === cat ? 'text-[#040611] border-transparent' : 'bg-[#192249] text-[#a7b1d6] border-transparent'}`}
                  style={eCat === cat ? { backgroundColor: GENERAL_CATEGORIES[cat].color } : undefined}
                >
                  {GENERAL_CATEGORIES[cat].label}
                </button>
              ))}
            </div>
            <input type="text" inputMode="decimal" value={eAmt} onChange={(e) => setEAmt(e.target.value)} className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3.5 py-2.5 text-sm text-white tabular-nums" />
            <input type="text" value={eMerchant} onChange={(e) => setEMerchant(e.target.value)} placeholder="Comercio" className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3.5 py-2.5 text-sm text-white" />
            <input type="text" value={eNote} onChange={(e) => setENote(e.target.value)} placeholder="Nota" className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3.5 py-2.5 text-sm text-white" />
            <div className="flex flex-wrap gap-1.5">
              {NON_KOOX_METHODS.map((pm) => (
                <button
                  key={pm}
                  type="button"
                  onClick={() => setEMethod(pm)}
                  className={`px-3 py-1.5 rounded-xl text-xs ${eMethod === pm ? 'bg-[#5362ff] text-white' : 'bg-[#192249] text-[#a7b1d6]'}`}
                >
                  {PAYMENT_METHOD_LABELS[pm]}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                wallet.updateGeneralExpense({
                  ...editing,
                  category: eCat,
                  amount: Math.max(0.01, parseMoneyInput(eAmt) ?? editing.amount),
                  merchant: eMerchant.trim(),
                  note: eNote.trim(),
                  paymentMethod: eMethod,
                })
                setEditing(null)
              }}
              className="w-full py-3 rounded-2xl hero-gradient text-sm font-bold text-white"
            >
              Guardar cambios
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  duplicateExpense({
                    ...editing,
                    category: eCat,
                    amount: Math.max(0.01, parseMoneyInput(eAmt) ?? editing.amount),
                    merchant: eMerchant.trim(),
                    note: eNote.trim(),
                    paymentMethod: eMethod,
                  })
                  setEditing(null)
                }}
                className="flex-1 py-2.5 rounded-2xl bg-[#192249] text-xs font-semibold text-[#38bdf8] flex items-center justify-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                Duplicar hoy
              </button>
              <button
                type="button"
                onClick={() => {
                  wallet.deleteGeneralExpense(editing.id)
                  setEditing(null)
                }}
                className="px-4 py-2.5 rounded-2xl bg-[#fb7185]/15 text-xs font-semibold text-[#fb7185] flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Eliminar
              </button>
            </div>
          </div>
        )}
      </SheetModal>
    </div>
  )
}
