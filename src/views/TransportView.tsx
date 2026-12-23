import { useMemo, useState } from 'react'
import { AlertTriangle, Bus, Plus, RefreshCw, Ticket } from 'lucide-react'
import type { WalletController } from '../hooks/useWallet'
import type { PaymentMethod, TransportTrip } from '../types/wallet'
import { PAYMENT_METHOD_LABELS, TRANSPORT_MODES } from '../core/config'
import { activeKooxFare, formatDateTime, formatMoney, parseMoneyInput } from '../core/format'
import { AnimatedBarBreakdown } from '../components/charts'
import { ConfirmDeleteDialog, GlassCard, ScreenHeader, SheetModal, SwipeableRow } from '../components/ui'

export function TransportView({
  wallet,
  onBack,
}: {
  wallet: WalletController
  onBack: () => void
}) {
  const { data, isFreeTransferActive, freeTransferMinutesLeft, kooxRidesRemaining } = wallet
  const s = data.settings
  const fare = activeKooxFare(s)
  const masked = s.privacyMasked

  const [routeId, setRouteId] = useState<number>(data.routes[0]?.id ?? 1)
  const [rechargeOpen, setRechargeOpen] = useState(false)
  const [rechargeAmt, setRechargeAmt] = useState('100')
  const [rechargePlace, setRechargePlace] = useState('Dunosusa')
  const [rechargeFund, setRechargeFund] = useState<PaymentMethod>('KOOX')
  const [adjustOpen, setAdjustOpen] = useState(false)
  const [adjustVal, setAdjustVal] = useState(String(s.kooxBalance || ''))
  const [lowGuard, setLowGuard] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<number | null>(null)
  const [editTrip, setEditTrip] = useState<TransportTrip | null>(null)
  const [editNote, setEditNote] = useState('')
  const [editAmt, setEditAmt] = useState('')

  const byRoute = useMemo(() => {
    const map = new Map<string, { val: number; color: string; trips: number }>()
    for (const t of data.trips) {
      if (t.type !== 'RIDE') continue
      const cur = map.get(t.routeName) ?? { val: 0, color: TRANSPORT_MODES[t.mode].color, trips: 0 }
      cur.val += t.amount
      cur.trips++
      map.set(t.routeName, cur)
    }
    return Array.from(map.entries())
      .map(([label, v]) => ({ label, value: v.val, color: v.color, subtitle: `${v.trips} viaje(s)` }))
      .sort((a, b) => b.value - a.value)
  }, [data.trips])

  const rideNow = (free: boolean, force = false) => {
    const route = data.routes.find((r) => r.id === routeId) ?? data.routes[0]
    const isKoox = !route || route.mode.startsWith('KOOX')
    const cost = free ? 0 : isKoox ? fare : route.defaultFare
    const method: PaymentMethod = isKoox ? 'KOOX' : 'EFECTIVO'
    if (isKoox && !free && s.kooxBalance < cost && !force) {
      setLowGuard(true)
      return
    }
    wallet.addTransportTrip({
      mode: route?.mode ?? 'KOOX_TRONCAL',
      routeId: route?.id ?? null,
      routeName: route?.name ?? 'Eje Principal Troncal',
      amount: cost,
      isFreeTransfer: free,
      isPreferential: s.kooxUsePreferential,
      paymentMethod: method,
    })
    setLowGuard(false)
  }

  return (
    <div className="space-y-4 pb-28">
      <ScreenHeader
        title="Ko'ox y transporte"
        subtitle="Tarjeta independiente de Tarjeta y Efectivo"
        onBack={onBack}
      />

      {/* Ko'ox Hero */}
      <div className="rounded-[28px] p-5 bg-gradient-to-br from-[#6b4ce6] via-[#5362ff] to-[#363d9e] border border-white/15 shadow-2xl">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs text-white/80">Saldo Tarjeta Ko'ox (aparte)</p>
            <p className="text-3xl font-bold text-white tabular-nums mt-1">
              {formatMoney(s.kooxBalance, masked)}
            </p>
            <p className="text-xs text-white/80 mt-1">
              ~{kooxRidesRemaining} viajes · Tarifa {formatMoney(fare)} ({s.kooxUsePreferential ? 'Preferencial' : 'General'})
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setAdjustVal(String(s.kooxBalance || ''))
              setAdjustOpen(true)
            }}
            className="px-3 py-1.5 rounded-2xl bg-white/15 text-xs font-semibold text-white hover:bg-white/25"
          >
            Ajustar
          </button>
        </div>
        {isFreeTransferActive && (
          <div className="mt-3 rounded-2xl bg-[#4ade80]/20 border border-[#4ade80]/40 px-3 py-2 flex items-center gap-2 text-xs text-[#dcfce7]">
            <RefreshCw className="w-4 h-4 shrink-0" />
            <span>Transbordo gratis disponible durante <strong>{freeTransferMinutesLeft} min</strong></span>
          </div>
        )}
        <div className="grid grid-cols-3 gap-2 mt-4">
          <button
            type="button"
            onClick={() => rideNow(false)}
            className="py-2.5 rounded-2xl bg-white text-[#3e4ce0] text-xs font-bold active:scale-95 transition flex items-center justify-center gap-1"
          >
            <Bus className="w-3.5 h-3.5" /> Viaje
          </button>
          <button
            type="button"
            onClick={() => rideNow(true)}
            className="py-2.5 rounded-2xl bg-black/25 text-white text-xs font-semibold active:scale-95 transition"
          >
            Transbordo $0
          </button>
          <button
            type="button"
            onClick={() => setRechargeOpen(true)}
            className="py-2.5 rounded-2xl bg-black/25 text-white text-xs font-semibold active:scale-95 transition flex items-center justify-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Recargar
          </button>
        </div>
      </div>

      {/* Route Picker */}
      <GlassCard className="space-y-2.5">
        <label className="text-xs font-semibold text-[#a7b1d6] block">Ruta / transporte</label>
        <select
          value={routeId}
          onChange={(e) => setRouteId(Number(e.target.value))}
          className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3 py-2.5 text-sm text-white outline-none"
        >
          {data.routes.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name} · {TRANSPORT_MODES[r.mode].label}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-xs text-[#a7b1d6]">
          <input
            type="checkbox"
            checked={s.kooxUsePreferential}
            onChange={(e) => wallet.updateSettings({ kooxUsePreferential: e.target.checked })}
            className="accent-[#a87cff]"
          />
          Usar tarifa preferencial ({formatMoney(s.kooxPreferentialFare)})
        </label>
      </GlassCard>

      {/* Breakdown by route */}
      <GlassCard>
        <h3 className="text-sm font-bold text-[#f7f8ff] mb-3">Desglose por camión / ruta</h3>
        <AnimatedBarBreakdown slices={byRoute} masked={masked} />
      </GlassCard>

      {/* History */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#a7b1d6] px-1">
          Historial ({data.trips.length}) · ← eliminar · → repetir
        </h3>
        {data.trips.map((t) => (
          <SwipeableRow
            key={t.id}
            onDelete={() => wallet.deleteTransportTrip(t.id)}
            secondaryLabel="Repetir"
            onSecondaryAction={() => {
              if (t.type === 'RECHARGE') {
                wallet.addKooxRecharge({
                  amount: t.amount,
                  place: t.rechargePlace || 'Recarga',
                  fundFrom: t.paymentMethod,
                  note: t.note,
                })
              } else {
                wallet.addTransportTrip({
                  mode: t.mode,
                  routeId: t.routeId,
                  routeName: t.routeName,
                  amount: t.amount,
                  isFreeTransfer: t.isFreeTransfer,
                  isPreferential: t.isPreferential,
                  paymentMethod: t.paymentMethod,
                  note: t.note,
                })
              }
            }}
          >
            <GlassCard className="py-3 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditTrip(t)
                  setEditAmt(String(t.amount))
                  setEditNote(t.note)
                }}
                className="flex items-center gap-3 min-w-0 flex-1 text-left"
              >
                <Ticket className="w-4 h-4 shrink-0" style={{ color: TRANSPORT_MODES[t.mode].color }} />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#f7f8ff] truncate">{t.routeName}</p>
                  <p className="text-[11px] text-[#a7b1d6] truncate">
                    {formatDateTime(t.timestamp)} · {t.isFreeTransfer ? 'Transbordo gratis' : t.type === 'RECHARGE' ? t.rechargePlace : PAYMENT_METHOD_LABELS[t.paymentMethod]}
                  </p>
                </div>
              </button>
              <span className={`text-sm font-semibold tabular-nums shrink-0 pr-1 ${t.type === 'RECHARGE' ? 'text-[#4ade80]' : 'text-[#f7f8ff]'}`}>
                {t.type === 'RECHARGE' ? '+' : '-'}{formatMoney(t.amount, masked)}
              </span>
            </GlassCard>
          </SwipeableRow>
        ))}
      </div>

      {/* Low balance guard */}
      <SheetModal open={lowGuard} title="Saldo Ko'ox insuficiente" onClose={() => setLowGuard(false)}>
        <div className="space-y-3">
          <div className="flex gap-2.5 text-xs text-[#a7b1d6]">
            <AlertTriangle className="w-5 h-5 text-[#fb7185] shrink-0" />
            <p>Tu saldo Ko'ox es {formatMoney(s.kooxBalance)} y el viaje cuesta {formatMoney(fare)}.</p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setLowGuard(false)
                setRechargeOpen(true)
              }}
              className="flex-1 py-2.5 rounded-2xl hero-gradient text-xs font-bold text-white"
            >
              Recargar
            </button>
            <button
              type="button"
              onClick={() => rideNow(false, true)}
              className="flex-1 py-2.5 rounded-2xl bg-[#192249] text-xs font-semibold text-white"
            >
              Registrar igual
            </button>
          </div>
        </div>
      </SheetModal>

      {/* Recharge modal */}
      <SheetModal open={rechargeOpen} title="Recargar Tarjeta Ko'ox" onClose={() => setRechargeOpen(false)}>
        <div className="space-y-3">
          <input
            type="text"
            inputMode="decimal"
            value={rechargeAmt}
            onChange={(e) => setRechargeAmt(e.target.value)}
            placeholder="Monto"
            className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3.5 py-2.5 text-sm text-white tabular-nums"
          />
          <input
            type="text"
            value={rechargePlace}
            onChange={(e) => setRechargePlace(e.target.value)}
            placeholder="Lugar (Dunosusa, OXXO, Willys...)"
            className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3.5 py-2.5 text-sm text-white"
          />
          <div className="flex flex-wrap gap-1.5">
            {([['KOOX', 'Aparte'], ['EFECTIVO', 'Efectivo'], ['DEBITO', 'Tarjeta']] as [PaymentMethod, string][]).map(([pm, lbl]) => (
              <button
                key={pm}
                type="button"
                onClick={() => setRechargeFund(pm)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium ${rechargeFund === pm ? 'bg-[#a87cff] text-[#040611]' : 'bg-[#192249] text-[#a7b1d6]'}`}
              >
                {lbl}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              const val = parseMoneyInput(rechargeAmt) ?? 0
              if (val <= 0) return
              wallet.addKooxRecharge({ amount: val, place: rechargePlace.trim() || 'Dunosusa', fundFrom: rechargeFund })
              setRechargeOpen(false)
            }}
            className="w-full py-3 rounded-2xl hero-gradient text-sm font-bold text-white"
          >
            Aplicar recarga
          </button>
        </div>
      </SheetModal>

      {/* Adjust balance */}
      <SheetModal open={adjustOpen} title="Ajustar saldo Ko'ox" onClose={() => setAdjustOpen(false)}>
        <div className="space-y-3">
          <input
            type="text"
            inputMode="decimal"
            value={adjustVal}
            onChange={(e) => setAdjustVal(e.target.value)}
            className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3.5 py-2.5 text-sm text-white tabular-nums"
          />
          <button
            type="button"
            onClick={() => {
              const val = parseMoneyInput(adjustVal) ?? 0
              wallet.updateSettings({ kooxBalance: Math.max(0, val) })
              setAdjustOpen(false)
              wallet.showToast("Saldo Ko'ox ajustado")
            }}
            className="w-full py-3 rounded-2xl hero-gradient text-sm font-bold text-white"
          >
            Guardar
          </button>
        </div>
      </SheetModal>

      {/* Edit trip */}
      <SheetModal open={Boolean(editTrip)} title="Editar movimiento" onClose={() => setEditTrip(null)}>
        {editTrip && (
          <div className="space-y-3">
            <input
              type="text"
              inputMode="decimal"
              value={editAmt}
              onChange={(e) => setEditAmt(e.target.value)}
              className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3.5 py-2.5 text-sm text-white tabular-nums"
            />
            <input
              type="text"
              value={editNote}
              onChange={(e) => setEditNote(e.target.value)}
              placeholder="Nota"
              className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3.5 py-2.5 text-sm text-white"
            />
            <button
              type="button"
              onClick={() => {
                wallet.updateTransportTrip({
                  ...editTrip,
                  amount: Math.max(0, parseMoneyInput(editAmt) ?? editTrip.amount),
                  note: editNote.trim(),
                })
                setEditTrip(null)
              }}
              className="w-full py-3 rounded-2xl hero-gradient text-sm font-bold text-white"
            >
              Actualizar
            </button>
          </div>
        )}
      </SheetModal>

      <ConfirmDeleteDialog
        open={deleteTarget !== null}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget !== null) wallet.deleteTransportTrip(deleteTarget)
          setDeleteTarget(null)
        }}
      />
    </div>
  )
}
