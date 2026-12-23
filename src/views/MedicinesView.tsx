import { useMemo, useState } from 'react'
import { Pill, Plus } from 'lucide-react'
import type { WalletController } from '../hooks/useWallet'
import type { PaymentMethod } from '../types/wallet'
import { NON_KOOX_METHODS, PAYMENT_METHOD_LABELS } from '../core/config'
import { formatDate, formatMoney, parseMoneyInput } from '../core/format'
import { AnimatedLineChart } from '../components/charts'
import { ConfirmDeleteDialog, DeleteIconButton, EmptyState, GlassCard, ScreenHeader, SheetModal } from '../components/ui'

export function MedicinesView({
  wallet,
  onBack,
}: {
  wallet: WalletController
  onBack: () => void
}) {
  const { data } = wallet
  const masked = data.settings.privacyMasked
  const [selectedMedId, setSelectedMedId] = useState<number | null>(null)
  const [newMedOpen, setNewMedOpen] = useState(false)
  const [mName, setMName] = useState('')
  const [mPres, setMPres] = useState('')
  const [mUnits, setMUnits] = useState('30')
  const [mCycle, setMCycle] = useState('30')
  const [buyOpen, setBuyOpen] = useState(false)
  const [bPharmacy, setBPharmacy] = useState('')
  const [bQty, setBQty] = useState('1')
  const [bTotal, setBTotal] = useState('')
  const [bMethod, setBMethod] = useState<PaymentMethod>('EFECTIVO')
  const [deleteMedId, setDeleteMedId] = useState<number | null>(null)
  const [deletePurId, setDeletePurId] = useState<number | null>(null)

  const selectedMed = data.medicines.find((m) => m.id === selectedMedId) ?? null
  const medPurchases = useMemo(
    () =>
      data.medicinePurchases
        .filter((p) => p.medicineId === selectedMedId)
        .sort((a, b) => b.timestamp - a.timestamp),
    [data.medicinePurchases, selectedMedId]
  )

  const pharmacyStats = useMemo(() => {
    const map = new Map<string, { sum: number; count: number }>()
    for (const p of data.medicinePurchases) {
      if (selectedMedId && p.medicineId !== selectedMedId) continue
      const key = p.pharmacy.trim() || 'Sin farmacia'
      const cur = map.get(key) ?? { sum: 0, count: 0 }
      cur.sum += p.totalPrice
      cur.count++
      map.set(key, cur)
    }
    return Array.from(map.entries())
      .map(([name, v]) => ({ name, avg: v.sum / v.count, count: v.count }))
      .sort((a, b) => a.avg - b.avg)
  }, [data.medicinePurchases, selectedMedId])

  if (selectedMed) {
    const chartPoints = [...medPurchases]
      .sort((a, b) => a.timestamp - b.timestamp)
      .map((p) => ({ label: formatDate(p.timestamp), value: p.totalPrice }))
    return (
      <div className="space-y-4 pb-28">
        <ScreenHeader
          title={selectedMed.name}
          subtitle={`${selectedMed.presentation || 'Catálogo'} · Ciclo ${selectedMed.cycleDays} d`}
          onBack={() => setSelectedMedId(null)}
          right={
            <button
              type="button"
              onClick={() => setBuyOpen(true)}
              className="px-3 py-2 rounded-2xl hero-gradient text-xs font-bold text-white"
            >
              + Compra
            </button>
          }
        />

        <GlassCard>
          <h3 className="text-xs font-semibold text-[#a7b1d6] mb-2">Histórico de precio</h3>
          <AnimatedLineChart points={chartPoints} color="#38bdf8" masked={masked} />
        </GlassCard>

        {pharmacyStats.length > 0 && (
          <GlassCard className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] text-[#4ade80] font-semibold">Más económica</p>
              <p className="text-sm font-bold text-[#f7f8ff]">{pharmacyStats[0].name}</p>
              <p className="text-xs text-[#a7b1d6] tabular-nums">{formatMoney(pharmacyStats[0].avg, masked)}</p>
            </div>
            {pharmacyStats.length > 1 && (
              <div className="text-right">
                <p className="text-[11px] text-[#fb7185] font-semibold">Más cara</p>
                <p className="text-sm font-bold text-[#f7f8ff]">{pharmacyStats[pharmacyStats.length - 1].name}</p>
                <p className="text-xs text-[#a7b1d6] tabular-nums">{formatMoney(pharmacyStats[pharmacyStats.length - 1].avg, masked)}</p>
              </div>
            )}
          </GlassCard>
        )}

        <div className="space-y-2">
          {medPurchases.map((p) => (
            <GlassCard key={p.id} className="py-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-medium text-[#f7f8ff] truncate">{p.pharmacy || 'Farmacia'}</p>
                <p className="text-[11px] text-[#a7b1d6]">
                  {formatDate(p.timestamp)} · {PAYMENT_METHOD_LABELS[p.paymentMethod]}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-sm font-bold text-[#f7f8ff] tabular-nums">{formatMoney(p.totalPrice, masked)}</p>
                <p className="text-[10px] text-[#38bdf8] tabular-nums">{formatMoney(p.unitPrice, masked)}/{p.unitLabel}</p>
              </div>
              <DeleteIconButton onClick={() => setDeletePurId(p.id)} />
            </GlassCard>
          ))}
        </div>

        <SheetModal open={buyOpen} title={`Compra: ${selectedMed.name}`} onClose={() => setBuyOpen(false)}>
          <div className="space-y-3">
            <input type="text" value={bPharmacy} onChange={(e) => setBPharmacy(e.target.value)} placeholder="Farmacia (ej: Similares, Ahorro)" className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3.5 py-2.5 text-sm text-white" />
            <div className="grid grid-cols-2 gap-2">
              <input type="text" inputMode="decimal" value={bQty} onChange={(e) => setBQty(e.target.value)} placeholder="Cajas" className="rounded-2xl bg-[#0c1128] border border-white/15 px-3.5 py-2.5 text-sm text-white tabular-nums" />
              <input type="text" inputMode="decimal" value={bTotal} onChange={(e) => setBTotal(e.target.value)} placeholder="Total $" className="rounded-2xl bg-[#0c1128] border border-white/15 px-3.5 py-2.5 text-sm text-white tabular-nums" />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {NON_KOOX_METHODS.map((pm) => (
                <button
                  key={pm}
                  type="button"
                  onClick={() => setBMethod(pm)}
                  className={`px-3 py-1.5 rounded-xl text-xs ${bMethod === pm ? 'bg-[#38bdf8] text-[#040611] font-semibold' : 'bg-[#192249] text-[#a7b1d6]'}`}
                >
                  {PAYMENT_METHOD_LABELS[pm]}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                const total = parseMoneyInput(bTotal) ?? 0
                const qty = Math.max(0.1, parseMoneyInput(bQty) ?? 1)
                if (total <= 0) return
                wallet.addMedicinePurchase({
                  medicineId: selectedMed.id,
                  pharmacy: bPharmacy.trim() || 'Farmacia',
                  quantity: qty,
                  totalPrice: total,
                  paymentMethod: bMethod,
                })
                setBTotal('')
                setBuyOpen(false)
              }}
              className="w-full py-3 rounded-2xl hero-gradient text-sm font-bold text-white"
            >
              Guardar compra
            </button>
          </div>
        </SheetModal>

        <ConfirmDeleteDialog
          open={deletePurId !== null}
          onCancel={() => setDeletePurId(null)}
          onConfirm={() => {
            if (deletePurId !== null) wallet.deleteMedicinePurchase(deletePurId)
            setDeletePurId(null)
          }}
        />
      </div>
    )
  }

  return (
    <div className="space-y-4 pb-28">
      <ScreenHeader
        title="Medicinas y farmacias"
        subtitle="Histórico y comparativa de precios"
        onBack={onBack}
        right={
          <button
            type="button"
            onClick={() => setNewMedOpen(true)}
            aria-label="Nueva medicina"
            className="w-10 h-10 rounded-2xl hero-gradient flex items-center justify-center text-white"
          >
            <Plus className="w-5 h-5" />
          </button>
        }
      />

      {pharmacyStats.length > 0 && (
        <GlassCard className="space-y-1.5">
          <p className="text-xs font-semibold text-[#a7b1d6]">Comparativa general por farmacia</p>
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#4ade80]">Más económica: {pharmacyStats[0].name} ({formatMoney(pharmacyStats[0].avg, masked)})</span>
          </div>
          {pharmacyStats.length > 1 && (
            <div className="text-xs text-[#fb7185]">
              Más cara: {pharmacyStats[pharmacyStats.length - 1].name} ({formatMoney(pharmacyStats[pharmacyStats.length - 1].avg, masked)})
            </div>
          )}
        </GlassCard>
      )}

      {data.medicines.length === 0 ? (
        <EmptyState
          icon={<Pill className="w-6 h-6" />}
          title="Sin medicinas registradas"
          description="Agrega cada medicina para comparar si sube o baja de precio entre farmacias."
          action={
            <button
              type="button"
              onClick={() => setNewMedOpen(true)}
              className="px-4 py-2 rounded-2xl hero-gradient text-xs font-bold text-white"
            >
              + Agregar medicina
            </button>
          }
        />
      ) : (
        <div className="space-y-2">
          {data.medicines.map((m) => {
            const last = data.medicinePurchases
              .filter((p) => p.medicineId === m.id)
              .sort((a, b) => b.timestamp - a.timestamp)[0]
            return (
              <GlassCard key={m.id} className="py-3 flex items-center justify-between gap-2">
                <button type="button" onClick={() => setSelectedMedId(m.id)} className="flex items-center gap-3 min-w-0 flex-1 text-left">
                  <div className="w-10 h-10 rounded-2xl bg-[#38bdf8]/20 text-[#38bdf8] flex items-center justify-center shrink-0">
                    <Pill className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#f7f8ff] truncate">{m.name}</p>
                    <p className="text-[11px] text-[#a7b1d6] truncate">
                      {last ? `${last.pharmacy} · ${formatMoney(last.totalPrice, masked)}` : 'Sin compras aún'}
                    </p>
                  </div>
                </button>
                <DeleteIconButton onClick={() => setDeleteMedId(m.id)} />
              </GlassCard>
            )
          })}
        </div>
      )}

      <SheetModal open={newMedOpen} title="Nueva medicina" onClose={() => setNewMedOpen(false)}>
        <div className="space-y-3">
          <input type="text" value={mName} onChange={(e) => setMName(e.target.value)} placeholder="Nombre" className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3.5 py-2.5 text-sm text-white" />
          <input type="text" value={mPres} onChange={(e) => setMPres(e.target.value)} placeholder="Presentación (ej: 500 mg)" className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3.5 py-2.5 text-sm text-white" />
          <div className="grid grid-cols-2 gap-2">
            <input type="number" value={mUnits} onChange={(e) => setMUnits(e.target.value)} placeholder="Unidades/caja" className="rounded-2xl bg-[#0c1128] border border-white/15 px-3.5 py-2.5 text-sm text-white" />
            <input type="number" value={mCycle} onChange={(e) => setMCycle(e.target.value)} placeholder="Ciclo (días)" className="rounded-2xl bg-[#0c1128] border border-white/15 px-3.5 py-2.5 text-sm text-white" />
          </div>
          <button
            type="button"
            onClick={() => {
              if (!mName.trim()) return
              wallet.addMedicine({
                name: mName.trim(),
                presentation: mPres.trim(),
                unitLabel: 'tab',
                unitsPerPack: Math.max(1, Number(mUnits) || 1),
                cycleDays: Math.max(1, Number(mCycle) || 30),
                note: '',
              })
              setMName('')
              setMPres('')
              setNewMedOpen(false)
            }}
            className="w-full py-3 rounded-2xl hero-gradient text-sm font-bold text-white"
          >
            Guardar medicina
          </button>
        </div>
      </SheetModal>

      <ConfirmDeleteDialog
        open={deleteMedId !== null}
        title="¿Eliminar medicina?"
        description="Se eliminarán sus compras registradas y se reembolsará el monto a tus saldos."
        onCancel={() => setDeleteMedId(null)}
        onConfirm={() => {
          if (deleteMedId !== null) wallet.deleteMedicine(deleteMedId)
          setDeleteMedId(null)
        }}
      />
    </div>
  )
}
