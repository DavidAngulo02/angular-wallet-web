import { useEffect, useMemo, useState } from 'react'
import { Minus, Plus, Repeat2, Shirt } from 'lucide-react'
import type { WalletController } from '../hooks/useWallet'
import type { LaundryPricingMode, LaundryStatus, PaymentMethod } from '../types/wallet'
import {
  APP_CONFIG,
  LAUNDRY_PRICING_LABELS,
  LAUNDRY_STATUS_META,
  NON_KOOX_METHODS,
  PAYMENT_METHOD_LABELS,
} from '../core/config'
import { formatDateTime, formatMoney, monthStartMs, parseMoneyInput } from '../core/format'
import { ConfirmDeleteDialog, DeleteIconButton, EmptyState, GlassCard, ScreenHeader, SheetModal } from '../components/ui'

export function LaundryView({
  wallet,
  onBack,
  onCreatingChange,
}: {
  wallet: WalletController
  onBack: () => void
  onCreatingChange: (creating: boolean) => void
}) {
  const { data } = wallet
  const masked = data.settings.privacyMasked
  const [creating, setCreating] = useState(false)
  const [pileModal, setPileModal] = useState(false)
  const [garmentModal, setGarmentModal] = useState(false)
  const [pileName, setPileName] = useState('')
  const [garmentName, setGarmentName] = useState('')
  const [garmentUnit, setGarmentUnit] = useState<'PIEZA' | 'PAR'>('PIEZA')
  const [activePileId, setActivePileId] = useState<number>(data.laundryPiles[0]?.id ?? 0)
  const [draftCounts, setDraftCounts] = useState<Record<string, number>>({})
  const [pricingMode, setPricingMode] = useState<LaundryPricingMode>('POR_KILO')
  const [weightKg, setWeightKg] = useState('')
  const [rate, setRate] = useState('')
  const [totalCost, setTotalCost] = useState('')
  const [method, setMethod] = useState<PaymentMethod>('EFECTIVO')
  const [note, setNote] = useState('')
  const [deleteId, setDeleteId] = useState<number | null>(null)

  useEffect(() => {
    onCreatingChange(creating)
    return () => onCreatingChange(false)
  }, [creating, onCreatingChange])

  useEffect(() => {
    if (!activePileId && data.laundryPiles[0]) setActivePileId(data.laundryPiles[0].id)
  }, [data.laundryPiles, activePileId])

  const spendByPile = useMemo(() => {
    const start = monthStartMs()
    const map = new Map<string, number>()
    for (const o of data.laundryOrders) {
      if (o.timestamp < start) continue
      const totalQty = o.items.reduce((a, i) => a + i.qtySent, 0)
      if (totalQty <= 0) continue
      for (const it of o.items) {
        const share = (it.qtySent / totalQty) * o.totalCost
        map.set(it.pileName, (map.get(it.pileName) ?? 0) + share)
      }
    }
    return Array.from(map.entries())
  }, [data.laundryOrders])

  const repeatLastOrder = () => {
    const last = data.laundryOrders[0]
    if (!last) return
    const next: Record<string, number> = {}
    for (const it of last.items) {
      next[`${it.pileId}:${it.garmentId}`] = it.qtySent
    }
    setDraftCounts(next)
    setPricingMode(last.pricingMode)
    setWeightKg(last.weightKg ? String(last.weightKg) : '')
    setRate(last.rate ? String(last.rate) : '')
    setTotalCost(last.totalCost ? String(last.totalCost) : '')
    setCreating(true)
  }

  const computeCost = () => {
    if (pricingMode === 'POR_KILO') {
      const w = parseMoneyInput(weightKg) ?? 0
      const r = parseMoneyInput(rate) ?? 0
      if (w > 0 && r > 0) return +(w * r).toFixed(2)
    }
    return parseMoneyInput(totalCost) ?? 0
  }

  const saveOrder = () => {
    const items = Object.entries(draftCounts)
      .filter(([, q]) => q > 0)
      .map(([k, q]) => {
        const [pId, gId] = k.split(':').map(Number)
        const pile = data.laundryPiles.find((p) => p.id === pId)
        const garment = data.laundryGarments.find((g) => g.id === gId)
        return {
          pileId: pId,
          pileName: pile?.name ?? 'Montón',
          garmentId: gId,
          garmentName: garment?.name ?? 'Prenda',
          unitMode: garment?.unitMode ?? 'PIEZA',
          qtySent: q,
          qtyReturned: 0,
        }
      })
    if (items.length === 0) {
      wallet.showToast('Agrega al menos 1 prenda a la orden')
      return
    }
    wallet.addLaundryOrder({
      pricingMode,
      weightKg: parseMoneyInput(weightKg) ?? 0,
      rate: parseMoneyInput(rate) ?? 0,
      totalCost: computeCost(),
      paymentMethod: method,
      note: note.trim(),
      items,
    })
    setDraftCounts({})
    setNote('')
    setCreating(false)
  }

  if (creating) {
    return (
      <div className="min-h-[100dvh] flex flex-col pb-[calc(var(--safe-bottom)+1rem)]">
        <ScreenHeader
          title="Nueva orden de lavandería"
          subtitle="Conteo por montones y prendas"
          onBack={() => setCreating(false)}
        />
        <div className="flex flex-wrap gap-2 mt-3">
          <button
            type="button"
            onClick={() => setPileModal(true)}
            className="px-3 py-1.5 rounded-xl bg-[#192249] border border-white/10 text-xs font-semibold text-[#f7f8ff]"
          >
            + Montón
          </button>
          <button
            type="button"
            onClick={() => setGarmentModal(true)}
            className="px-3 py-1.5 rounded-xl bg-[#192249] border border-white/10 text-xs font-semibold text-[#f7f8ff]"
          >
            + Prenda
          </button>
        </div>

        {data.laundryPiles.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              icon={<Shirt className="w-6 h-6" />}
              title="Primero crea tus montones"
              description="Ejemplo: Montón 1 y Montón 2 para separar la ropa."
              action={
                <button
                  type="button"
                  onClick={() => setPileModal(true)}
                  className="px-4 py-2 rounded-2xl hero-gradient text-xs font-bold text-white"
                >
                  + Crear montón
                </button>
              }
            />
          </div>
        ) : (
          <>
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar mt-3">
              {data.laundryPiles.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setActivePileId(p.id)}
                  className={`px-3.5 py-2 rounded-2xl text-xs font-semibold shrink-0 border ${
                    activePileId === p.id ? 'text-[#040611] border-transparent' : 'bg-[#10152f] text-[#a7b1d6] border-white/10'
                  }`}
                  style={activePileId === p.id ? { backgroundColor: p.colorHex } : undefined}
                >
                  {p.name}
                </button>
              ))}
            </div>

            <div className="space-y-2 mt-3 flex-1">
              {data.laundryGarments.map((g) => {
                const key = `${activePileId}:${g.id}`
                const qty = draftCounts[key] ?? 0
                return (
                  <GlassCard key={g.id} className="py-2.5 px-3.5 flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium text-[#f7f8ff]">{g.name}</p>
                      <p className="text-[10px] text-[#a7b1d6]">{g.unitMode === 'PAR' ? 'Par' : 'Pieza'}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setDraftCounts((d) => ({ ...d, [key]: Math.max(0, (d[key] ?? 0) - 1) }))}
                        className="w-8 h-8 rounded-xl bg-[#192249] flex items-center justify-center text-white"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-6 text-center text-sm font-bold tabular-nums text-[#f7f8ff]">{qty}</span>
                      <button
                        type="button"
                        onClick={() => setDraftCounts((d) => ({ ...d, [key]: (d[key] ?? 0) + 1 }))}
                        className="w-8 h-8 rounded-xl bg-[#5362ff] flex items-center justify-center text-white"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </GlassCard>
                )
              })}

              <GlassCard className="space-y-2.5 mt-3">
                <div className="grid grid-cols-3 gap-1.5">
                  {(Object.keys(LAUNDRY_PRICING_LABELS) as LaundryPricingMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPricingMode(m)}
                      className={`py-1.5 rounded-xl text-xs font-medium ${pricingMode === m ? 'hero-gradient text-white' : 'bg-[#0c1128] text-[#a7b1d6]'}`}
                    >
                      {LAUNDRY_PRICING_LABELS[m]}
                    </button>
                  ))}
                </div>
                {pricingMode === 'POR_KILO' ? (
                  <div className="grid grid-cols-2 gap-2">
                    <input type="text" inputMode="decimal" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} placeholder="Kilos" className="rounded-2xl bg-[#0c1128] border border-white/15 px-3 py-2 text-sm text-white tabular-nums" />
                    <input type="text" inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} placeholder="$/kg" className="rounded-2xl bg-[#0c1128] border border-white/15 px-3 py-2 text-sm text-white tabular-nums" />
                  </div>
                ) : (
                  <input type="text" inputMode="decimal" value={totalCost} onChange={(e) => setTotalCost(e.target.value)} placeholder="Costo total $" className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3 py-2 text-sm text-white tabular-nums" />
                )}
                <div className="flex flex-wrap gap-1.5">
                  {NON_KOOX_METHODS.map((pm) => (
                    <button
                      key={pm}
                      type="button"
                      onClick={() => setMethod(pm)}
                      className={`px-2.5 py-1 rounded-xl text-xs ${method === pm ? 'bg-[#fde047] text-[#040611] font-semibold' : 'bg-[#0c1128] text-[#a7b1d6]'}`}
                    >
                      {PAYMENT_METHOD_LABELS[pm]}
                    </button>
                  ))}
                </div>
                <input type="text" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Nota opcional" className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3 py-2 text-sm text-white" />
              </GlassCard>
            </div>

            <div className="sticky bottom-0 pt-3 mt-3 bg-[#040611]/95 backdrop-blur-md pb-[calc(var(--safe-bottom)+0.5rem)]">
              <button
                type="button"
                onClick={saveOrder}
                className="w-full py-3.5 rounded-2xl hero-gradient text-sm font-bold text-white"
              >
                Guardar orden · {formatMoney(computeCost(), masked)}
              </button>
            </div>
          </>
        )}

        <SheetModal open={pileModal} title="Nuevo montón" onClose={() => setPileModal(false)}>
          <div className="space-y-3">
            <input type="text" value={pileName} onChange={(e) => setPileName(e.target.value)} placeholder="Ej: Montón 1, Blanca, Delicada" className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3.5 py-2.5 text-sm text-white" />
            <button
              type="button"
              onClick={() => {
                if (!pileName.trim()) return
                const color = APP_CONFIG.avatarPalette[data.laundryPiles.length % APP_CONFIG.avatarPalette.length]
                wallet.addLaundryPile(pileName, color)
                setPileName('')
                setPileModal(false)
              }}
              className="w-full py-3 rounded-2xl hero-gradient text-sm font-bold text-white"
            >
              Crear montón
            </button>
          </div>
        </SheetModal>

        <SheetModal open={garmentModal} title="Nueva prenda" onClose={() => setGarmentModal(false)}>
          <div className="space-y-3">
            <input type="text" value={garmentName} onChange={(e) => setGarmentName(e.target.value)} placeholder="Ej: Sudaderas, Edredón" className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3.5 py-2.5 text-sm text-white" />
            <div className="grid grid-cols-2 gap-2">
              {(['PIEZA', 'PAR'] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setGarmentUnit(u)}
                  className={`py-2 rounded-xl text-xs font-semibold ${garmentUnit === u ? 'hero-gradient text-white' : 'bg-[#192249] text-[#a7b1d6]'}`}
                >
                  Por {u.toLowerCase()}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                if (!garmentName.trim()) return
                wallet.addLaundryGarment(garmentName, garmentUnit)
                setGarmentName('')
                setGarmentModal(false)
              }}
              className="w-full py-3 rounded-2xl hero-gradient text-sm font-bold text-white"
            >
              Agregar prenda
            </button>
          </div>
        </SheetModal>
      </div>
    )
  }

  return (
    <div className="space-y-4 pb-28">
      <ScreenHeader
        title="Lavandería"
        subtitle="Conteo por montones e histórico"
        onBack={onBack}
        right={
          <button
            type="button"
            onClick={() => setCreating(true)}
            aria-label="Nueva orden"
            className="w-10 h-10 rounded-2xl hero-gradient flex items-center justify-center text-white"
          >
            <Plus className="w-5 h-5" />
          </button>
        }
      />

      <div className="flex gap-2 flex-wrap">
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="px-3.5 py-2 rounded-2xl hero-gradient text-xs font-bold text-white"
        >
          + Nueva orden
        </button>
        {data.laundryOrders.length > 0 && (
          <button
            type="button"
            onClick={repeatLastOrder}
            className="px-3.5 py-2 rounded-2xl bg-[#192249] border border-white/10 text-xs font-semibold text-[#f7f8ff] flex items-center gap-1.5"
          >
            <Repeat2 className="w-3.5 h-3.5" /> Repetir última
          </button>
        )}
      </div>

      {spendByPile.length > 0 && (
        <GlassCard className="space-y-1.5">
          <p className="text-xs font-semibold text-[#a7b1d6]">Gasto del mes por montón</p>
          <div className="flex flex-wrap gap-2">
            {spendByPile.map(([name, val]) => (
              <span key={name} className="px-3 py-1 rounded-xl bg-[#192249] text-xs text-[#f7f8ff] tabular-nums">
                {name}: <strong>{formatMoney(val, masked)}</strong>
              </span>
            ))}
          </div>
        </GlassCard>
      )}

      {data.laundryOrders.length === 0 ? (
        <EmptyState
          icon={<Shirt className="w-6 h-6" />}
          title="Sin órdenes de lavandería"
          description="Crea montones separados y registra el conteo exacto de cada prenda."
        />
      ) : (
        <div className="space-y-3">
          {data.laundryOrders.map((o) => {
            const totalSent = o.items.reduce((a, i) => a + i.qtySent, 0)
            const totalRet = o.items.reduce((a, i) => a + i.qtyReturned, 0)
            return (
              <GlassCard key={o.id} className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[#f7f8ff]">
                      {totalSent} prendas · {formatMoney(o.totalCost, masked)}
                    </p>
                    <p className="text-[11px] text-[#a7b1d6]">{formatDateTime(o.timestamp)}</p>
                  </div>
                  <div className="flex items-center gap-1.5 overflow-x-auto">
                    {(['ENVIADA', 'LISTA', 'RECOGIDA'] as LaundryStatus[]).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => wallet.updateLaundryStatus(o.id, st)}
                        className={`px-2 py-1 rounded-lg text-[10px] font-semibold transition ${
                          o.status === st ? 'text-[#040611]' : 'bg-white/5 text-[#a7b1d6]'
                        }`}
                        style={o.status === st ? { backgroundColor: LAUNDRY_STATUS_META[st].color } : undefined}
                      >
                        {LAUNDRY_STATUS_META[st].label}
                      </button>
                    ))}
                    <DeleteIconButton onClick={() => setDeleteId(o.id)} />
                  </div>
                </div>
                <div className="space-y-1">
                  {o.items.map((it) => (
                    <div key={it.id} className="flex items-center justify-between text-xs gap-2">
                      <span className="text-[#a7b1d6] truncate">
                        <strong className="text-[#f7f8ff]">{it.pileName}:</strong> {it.qtySent} {it.garmentName}
                      </span>
                      {o.status === 'RECOGIDA' && (
                        <div className="flex items-center gap-1 shrink-0">
                          <span className="text-[10px] text-[#a7b1d6]">Recib:</span>
                          <input
                            type="number"
                            min={0}
                            max={it.qtySent}
                            value={it.qtyReturned}
                            onChange={(e) =>
                              wallet.updateLaundryItemReturned(o.id, it.id, Number(e.target.value))
                            }
                            className="w-12 rounded-lg bg-[#0c1128] border border-white/15 px-1.5 py-0.5 text-center text-xs text-white tabular-nums"
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                {o.status === 'RECOGIDA' && totalRet < totalSent && (
                  <p className="text-[11px] text-[#fb923c]">Faltan {totalSent - totalRet} pieza(s) por devolver.</p>
                )}
              </GlassCard>
            )
          })}
        </div>
      )}

      <ConfirmDeleteDialog
        open={deleteId !== null}
        onCancel={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId !== null) wallet.deleteLaundryOrder(deleteId)
          setDeleteId(null)
        }}
      />
    </div>
  )
}
