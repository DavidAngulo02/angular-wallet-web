import { useState } from 'react'
import { Plus, Tag } from 'lucide-react'
import type { WalletController } from '../hooks/useWallet'
import { formatDate, formatMoney, parseMoneyInput } from '../core/format'
import { AnimatedLineChart } from '../components/charts'
import { ConfirmDeleteDialog, DeleteIconButton, EmptyState, GlassCard, ScreenHeader, SheetModal } from '../components/ui'

export function BasketPricesView({
  wallet,
  onBack,
}: {
  wallet: WalletController
  onBack: () => void
}) {
  const { data } = wallet
  const masked = data.settings.privacyMasked
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [newOpen, setNewOpen] = useState(false)
  const [iName, setIName] = useState('')
  const [iUnit, setIUnit] = useState('kg')
  const [buyOpen, setBuyOpen] = useState(false)
  const [store, setStore] = useState('')
  const [qty, setQty] = useState('1')
  const [price, setPrice] = useState('')
  const [deleteId, setDeleteId] = useState<number | null>(null)

  const selected = data.basketItems.find((b) => b.id === selectedId) ?? null
  if (selected) {
    const purchases = data.basketPurchases
      .filter((p) => p.itemId === selected.id)
      .sort((a, b) => a.timestamp - b.timestamp)
    const chartPoints = purchases.map((p) => ({ label: formatDate(p.timestamp), value: p.unitPrice }))
    return (
      <div className="space-y-4 pb-28">
        <ScreenHeader
          title={selected.name}
          subtitle={`Precio por ${selected.unitLabel}`}
          onBack={() => setSelectedId(null)}
          right={
            <button type="button" onClick={() => setBuyOpen(true)} className="px-3 py-2 rounded-2xl hero-gradient text-xs font-bold text-white">
              + Precio
            </button>
          }
        />
        <GlassCard>
          <AnimatedLineChart points={chartPoints} color="#fb923c" masked={masked} />
        </GlassCard>
        <div className="space-y-2">
          {[...purchases].reverse().map((p) => (
            <GlassCard key={p.id} className="py-3 flex items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-[#f7f8ff]">{p.store}</p>
                <p className="text-[11px] text-[#a7b1d6]">{formatDate(p.timestamp)} · {p.quantity} {p.unitLabel}</p>
              </div>
              <p className="text-sm font-bold text-[#fb923c] tabular-nums">{formatMoney(p.unitPrice, masked)}/{p.unitLabel}</p>
            </GlassCard>
          ))}
        </div>
        <SheetModal open={buyOpen} title={`Nuevo precio: ${selected.name}`} onClose={() => setBuyOpen(false)}>
          <div className="space-y-3">
            <input type="text" value={store} onChange={(e) => setStore(e.target.value)} placeholder="Tienda (Súper, Tiendita, OXXO)" className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3.5 py-2.5 text-sm text-white" />
            <div className="grid grid-cols-2 gap-2">
              <input type="text" inputMode="decimal" value={qty} onChange={(e) => setQty(e.target.value)} placeholder="Cantidad" className="rounded-2xl bg-[#0c1128] border border-white/15 px-3 py-2.5 text-sm text-white tabular-nums" />
              <input type="text" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Total $" className="rounded-2xl bg-[#0c1128] border border-white/15 px-3 py-2.5 text-sm text-white tabular-nums" />
            </div>
            <button
              type="button"
              onClick={() => {
                const total = parseMoneyInput(price) ?? 0
                if (total <= 0) return
                wallet.addBasketPurchase({
                  itemId: selected.id,
                  store: store.trim() || 'Tienda',
                  quantity: Math.max(0.01, parseMoneyInput(qty) ?? 1),
                  totalPrice: total,
                  paymentMethod: 'EFECTIVO',
                })
                setPrice('')
                setBuyOpen(false)
              }}
              className="w-full py-3 rounded-2xl hero-gradient text-sm font-bold text-white"
            >
              Guardar precio
            </button>
          </div>
        </SheetModal>
      </div>
    )
  }

  return (
    <div className="space-y-4 pb-28">
      <ScreenHeader
        title="Precios canasta"
        subtitle="Compara si sube o baja cada básico"
        onBack={onBack}
        right={
          <button type="button" onClick={() => setNewOpen(true)} className="w-10 h-10 rounded-2xl hero-gradient flex items-center justify-center text-white" aria-label="Nuevo producto">
            <Plus className="w-5 h-5" />
          </button>
        }
      />

      {data.basketItems.length === 0 ? (
        <EmptyState
          icon={<Tag className="w-6 h-6" />}
          title="Sin productos registrados"
          description="Agrega garrafón, tortilla, huevo, leche o lo que compras seguido."
          action={
            <button type="button" onClick={() => setNewOpen(true)} className="px-4 py-2 rounded-2xl hero-gradient text-xs font-bold text-white">
              + Agregar producto
            </button>
          }
        />
      ) : (
        <div className="space-y-2">
          {data.basketItems.map((b) => {
            const last = data.basketPurchases.filter((p) => p.itemId === b.id).sort((a, c) => c.timestamp - a.timestamp)[0]
            return (
              <GlassCard key={b.id} className="py-3 flex items-center justify-between gap-2">
                <button type="button" onClick={() => setSelectedId(b.id)} className="flex-1 text-left min-w-0">
                  <p className="text-sm font-semibold text-[#f7f8ff] truncate">{b.name}</p>
                  <p className="text-[11px] text-[#a7b1d6]">
                    {last ? `${last.store} · ${formatMoney(last.unitPrice, masked)}/${b.unitLabel}` : `Unidad: ${b.unitLabel}`}
                  </p>
                </button>
                <DeleteIconButton onClick={() => setDeleteId(b.id)} />
              </GlassCard>
            )
          })}
        </div>
      )}

      <SheetModal open={newOpen} title="Nuevo producto" onClose={() => setNewOpen(false)}>
        <div className="space-y-3">
          <input type="text" value={iName} onChange={(e) => setIName(e.target.value)} placeholder="Producto (ej: Garrafón)" className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3.5 py-2.5 text-sm text-white" />
          <input type="text" value={iUnit} onChange={(e) => setIUnit(e.target.value)} placeholder="Unidad (kg, L, pza, garrafón)" className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3.5 py-2.5 text-sm text-white" />
          <button
            type="button"
            onClick={() => {
              if (!iName.trim()) return
              wallet.addBasketItem(iName, iUnit)
              setIName('')
              setNewOpen(false)
            }}
            className="w-full py-3 rounded-2xl hero-gradient text-sm font-bold text-white"
          >
            Guardar
          </button>
        </div>
      </SheetModal>

      <ConfirmDeleteDialog
        open={deleteId !== null}
        onCancel={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId !== null) wallet.deleteBasketItem(deleteId)
          setDeleteId(null)
        }}
      />
    </div>
  )
}
