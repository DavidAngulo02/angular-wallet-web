import { useState } from 'react'
import { Play, Plus, Zap } from 'lucide-react'
import type { WalletController } from '../hooks/useWallet'
import type { GeneralCategory, PaymentMethod, TemplateKind } from '../types/wallet'
import { APP_CONFIG, GENERAL_CATEGORIES, NON_KOOX_METHODS, PAYMENT_METHOD_LABELS } from '../core/config'
import { activeKooxFare, parseMoneyInput } from '../core/format'
import { ConfirmDeleteDialog, DeleteIconButton, EmptyState, GlassCard, ScreenHeader, SheetModal } from '../components/ui'

export function RoutinesView({
  wallet,
  onBack,
}: {
  wallet: WalletController
  onBack: () => void
}) {
  const { data } = wallet
  const [newOpen, setNewOpen] = useState(false)
  const [name, setName] = useState('')
  const [kind, setKind] = useState<TemplateKind>('GENERAL')
  const [cat, setCat] = useState<GeneralCategory>('TIENDITA')
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState<PaymentMethod>('EFECTIVO')
  const [deleteId, setDeleteId] = useState<number | null>(null)

  const runTemplate = (tplId: number) => {
    const tpl = data.quickTemplates.find((t) => t.id === tplId)
    if (!tpl) return
    try {
      const p = JSON.parse(tpl.payloadJson) as Record<string, unknown>
      if (tpl.kind === 'GENERAL') {
        wallet.addGeneralExpense({
          timestamp: Date.now(),
          category: (String(p.category || 'TIENDITA') as GeneralCategory),
          merchant: String(p.merchant || tpl.name),
          amount: Number(p.amount) || 0,
          paymentMethod: (String(p.paymentMethod || 'EFECTIVO') as PaymentMethod),
          tags: [],
          receiptPath: '',
          note: String(p.note || tpl.name),
        })
      } else if (tpl.kind === 'KOOX_TRIP') {
        const fare = activeKooxFare(data.settings)
        wallet.addTransportTrip({
          mode: 'KOOX_TRONCAL',
          routeName: String(p.routeName || 'Eje Principal Troncal'),
          amount: fare,
          isFreeTransfer: false,
          isPreferential: data.settings.kooxUsePreferential,
          paymentMethod: 'KOOX',
          note: tpl.name,
        })
      }
    } catch {
      wallet.showToast('No se pudo ejecutar la rutina')
    }
  }

  return (
    <div className="space-y-4 pb-28">
      <ScreenHeader
        title="Rutinas 1 toque"
        subtitle="Atajos para gastos o viajes frecuentes"
        onBack={onBack}
        right={
          <button type="button" onClick={() => setNewOpen(true)} className="w-10 h-10 rounded-2xl hero-gradient flex items-center justify-center text-white" aria-label="Nueva rutina">
            <Plus className="w-5 h-5" />
          </button>
        }
      />

      {data.quickTemplates.length === 0 ? (
        <EmptyState
          icon={<Zap className="w-6 h-6" />}
          title="Sin rutinas guardadas"
          description="Crea atajos como 'Ida Ko'ox' o 'Garrafón semanal' para registrarlos en un toque."
          action={
            <button type="button" onClick={() => setNewOpen(true)} className="px-4 py-2 rounded-2xl hero-gradient text-xs font-bold text-white">
              + Nueva rutina
            </button>
          }
        />
      ) : (
        <div className="space-y-2">
          {data.quickTemplates.map((tpl) => (
            <GlassCard key={tpl.id} className="py-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-3 h-8 rounded-full shrink-0" style={{ backgroundColor: tpl.colorHex }} />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#f7f8ff] truncate">{tpl.name}</p>
                  <p className="text-[11px] text-[#a7b1d6]">{tpl.kind === 'KOOX_TRIP' ? "Viaje Ko'ox" : 'Gasto rápido'}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => runTemplate(tpl.id)}
                className="px-3 py-1.5 rounded-xl bg-[#5362ff]/25 text-[#c7d0ff] text-xs font-semibold flex items-center gap-1 shrink-0"
              >
                <Play className="w-3 h-3" /> Ejecutar
              </button>
              <DeleteIconButton onClick={() => setDeleteId(tpl.id)} />
            </GlassCard>
          ))}
        </div>
      )}

      <SheetModal open={newOpen} title="Nueva rutina" onClose={() => setNewOpen(false)}>
        <div className="space-y-3">
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nombre de la rutina" className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3.5 py-2.5 text-sm text-white" />
          <div className="grid grid-cols-2 gap-2">
            {([['GENERAL', 'Gasto rápido'], ['KOOX_TRIP', "Viaje Ko'ox"]] as [TemplateKind, string][]).map(([k, lbl]) => (
              <button key={k} type="button" onClick={() => setKind(k)} className={`py-2 rounded-xl text-xs font-semibold ${kind === k ? 'hero-gradient text-white' : 'bg-[#192249] text-[#a7b1d6]'}`}>
                {lbl}
              </button>
            ))}
          </div>
          {kind === 'GENERAL' && (
            <>
              <div className="grid grid-cols-4 gap-1.5">
                {(Object.keys(GENERAL_CATEGORIES) as GeneralCategory[]).map((c) => (
                  <button key={c} type="button" onClick={() => setCat(c)} className={`py-1.5 rounded-xl text-[11px] font-semibold ${cat === c ? 'bg-[#fb923c] text-[#040611]' : 'bg-[#192249] text-[#a7b1d6]'}`}>
                    {GENERAL_CATEGORIES[c].label}
                  </button>
                ))}
              </div>
              <input type="text" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Monto $" className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3.5 py-2.5 text-sm text-white tabular-nums" />
              <div className="flex flex-wrap gap-1.5">
                {NON_KOOX_METHODS.map((pm) => (
                  <button key={pm} type="button" onClick={() => setMethod(pm)} className={`px-2.5 py-1 rounded-xl text-xs ${method === pm ? 'bg-[#5362ff] text-white' : 'bg-[#192249] text-[#a7b1d6]'}`}>
                    {PAYMENT_METHOD_LABELS[pm]}
                  </button>
                ))}
              </div>
            </>
          )}
          <button
            type="button"
            onClick={() => {
              if (!name.trim()) return
              const payload =
                kind === 'KOOX_TRIP'
                  ? { routeName: 'Eje Principal Troncal' }
                  : { category: cat, merchant: name.trim(), amount: Math.max(0, parseMoneyInput(amount) ?? 0), paymentMethod: method }
              wallet.addQuickTemplate(name, kind, JSON.stringify(payload), APP_CONFIG.avatarPalette[data.quickTemplates.length % APP_CONFIG.avatarPalette.length])
              setName('')
              setAmount('')
              setNewOpen(false)
            }}
            className="w-full py-3 rounded-2xl hero-gradient text-sm font-bold text-white"
          >
            Guardar rutina
          </button>
        </div>
      </SheetModal>

      <ConfirmDeleteDialog
        open={deleteId !== null}
        onCancel={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId !== null) wallet.deleteQuickTemplate(deleteId)
          setDeleteId(null)
        }}
      />
    </div>
  )
}
