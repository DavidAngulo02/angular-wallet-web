import { useState } from 'react'
import { ArrowLeftRight, Plus, UserPlus } from 'lucide-react'
import type { WalletController } from '../hooks/useWallet'
import type { PaymentMethod, TransferKind } from '../types/wallet'
import { NON_KOOX_METHODS, PAYMENT_METHOD_LABELS, TRANSFER_KIND_META } from '../core/config'
import { formatDate, formatMoney, parseMoneyInput } from '../core/format'
import { ConfirmDeleteDialog, DeleteIconButton, EmptyState, GlassCard, ScreenHeader, SheetModal } from '../components/ui'

export function TransfersView({
  wallet,
  onBack,
}: {
  wallet: WalletController
  onBack: () => void
}) {
  const { data } = wallet
  const masked = data.settings.privacyMasked
  const [contactOpen, setContactOpen] = useState(false)
  const [cName, setCName] = useState('')
  const [cPhone, setCPhone] = useState('')
  const [trOpen, setTrOpen] = useState(false)
  const [contactId, setContactId] = useState<number>(data.contacts[0]?.id ?? 0)
  const [kind, setKind] = useState<TransferKind>('GASTO')
  const [amt, setAmt] = useState('')
  const [fee, setFee] = useState('')
  const [note, setNote] = useState('')
  const [method, setMethod] = useState<PaymentMethod>('TRANSFERENCIA')
  const [settleId, setSettleId] = useState<number | null>(null)
  const [settleAmt, setSettleAmt] = useState('')
  const [syncBalance, setSyncBalance] = useState(true)
  const [settleMethod, setSettleMethod] = useState<PaymentMethod>('TRANSFERENCIA')
  const [deleteId, setDeleteId] = useState<number | null>(null)

  const totalSent = data.transfers
    .filter((t) => t.kind !== 'PRESTAMO_RECIBIDO')
    .reduce((a, b) => a + b.amount + b.fee, 0)

  return (
    <div className="space-y-4 pb-28">
      <ScreenHeader
        title="Transferencias"
        subtitle={`Total enviado: ${formatMoney(totalSent, masked)}`}
        onBack={onBack}
        right={
          <div className="flex gap-1.5">
            <button type="button" onClick={() => setContactOpen(true)} className="w-10 h-10 rounded-2xl bg-[#151c3d] border border-white/10 flex items-center justify-center text-[#f7f8ff]" aria-label="Nuevo contacto">
              <UserPlus className="w-4 h-4" />
            </button>
            <button type="button" onClick={() => setTrOpen(true)} className="w-10 h-10 rounded-2xl hero-gradient flex items-center justify-center text-white" aria-label="Nueva transferencia">
              <Plus className="w-5 h-5" />
            </button>
          </div>
        }
      />

      {data.contacts.length > 0 && (
        <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
          {data.contacts.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setContactId(c.id)
                setTrOpen(true)
              }}
              className="flex flex-col items-center gap-1 shrink-0"
            >
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center text-sm font-bold text-[#040611]"
                style={{ backgroundColor: c.colorHex }}
              >
                {c.initials}
              </div>
              <span className="text-[11px] text-[#a7b1d6] max-w-[60px] truncate">{c.name}</span>
            </button>
          ))}
        </div>
      )}

      {data.transfers.length === 0 ? (
        <EmptyState
          icon={<ArrowLeftRight className="w-6 h-6" />}
          title="Sin transferencias registradas"
          description="Controla apoyos, préstamos dados/recibidos y gastos compartidos."
        />
      ) : (
        <div className="space-y-2.5">
          {data.transfers.map((tr) => {
            const settled = tr.settlements.reduce((a, s) => a + s.amount, 0)
            const pending = Math.max(0, tr.amount - settled)
            const meta = TRANSFER_KIND_META[tr.kind]
            return (
              <GlassCard key={tr.id} className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#f7f8ff] truncate">{tr.contactName}</p>
                    <p className="text-[11px] text-[#a7b1d6]">
                      <span style={{ color: meta.color }}>{meta.label}</span> · {formatDate(tr.timestamp)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-[#f7f8ff] tabular-nums">{formatMoney(tr.amount + tr.fee, masked)}</p>
                    {tr.status === 'PENDIENTE' && (
                      <p className="text-[10px] text-[#fde047]">Pend: {formatMoney(pending, masked)}</p>
                    )}
                  </div>
                  <DeleteIconButton onClick={() => setDeleteId(tr.id)} />
                </div>
                {tr.status === 'PENDIENTE' && pending > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSettleId(tr.id)
                      setSettleAmt(String(pending))
                    }}
                    className="px-3 py-1 rounded-xl bg-[#5362ff]/25 text-xs font-semibold text-[#c7d0ff]"
                  >
                    Registrar abono
                  </button>
                )}
              </GlassCard>
            )
          })}
        </div>
      )}

      <SheetModal open={contactOpen} title="Nuevo contacto" onClose={() => setContactOpen(false)}>
        <div className="space-y-3">
          <input type="text" value={cName} onChange={(e) => setCName(e.target.value)} placeholder="Nombre" className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3.5 py-2.5 text-sm text-white" />
          <input type="text" value={cPhone} onChange={(e) => setCPhone(e.target.value)} placeholder="Alias / CLABE / teléfono (opcional)" className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3.5 py-2.5 text-sm text-white" />
          <button
            type="button"
            onClick={() => {
              if (!cName.trim()) return
              const created = wallet.addContact(cName, cPhone)
              setContactId(created.id)
              setCName('')
              setCPhone('')
              setContactOpen(false)
            }}
            className="w-full py-3 rounded-2xl hero-gradient text-sm font-bold text-white"
          >
            Guardar contacto
          </button>
        </div>
      </SheetModal>

      <SheetModal open={trOpen} title="Nueva transferencia" onClose={() => setTrOpen(false)}>
        {data.contacts.length === 0 ? (
          <div className="space-y-3 text-center">
            <p className="text-xs text-[#a7b1d6]">Primero agrega un contacto para vincular la transferencia.</p>
            <button
              type="button"
              onClick={() => {
                setTrOpen(false)
                setContactOpen(true)
              }}
              className="px-4 py-2 rounded-2xl hero-gradient text-xs font-bold text-white"
            >
              + Agregar contacto
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <select value={contactId || data.contacts[0].id} onChange={(e) => setContactId(Number(e.target.value))} className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3 py-2.5 text-sm text-white">
              {data.contacts.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-1.5">
              {(Object.keys(TRANSFER_KIND_META) as TransferKind[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKind(k)}
                  className={`py-2 px-2 rounded-xl text-[11px] font-semibold border ${kind === k ? 'text-[#040611] border-transparent' : 'bg-[#0c1128] text-[#a7b1d6] border-white/10'}`}
                  style={kind === k ? { backgroundColor: TRANSFER_KIND_META[k].color } : undefined}
                >
                  {TRANSFER_KIND_META[k].label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input type="text" inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value)} placeholder="Monto $" className="rounded-2xl bg-[#0c1128] border border-white/15 px-3 py-2.5 text-sm text-white tabular-nums" />
              <input type="text" inputMode="decimal" value={fee} onChange={(e) => setFee(e.target.value)} placeholder="Comisión $" className="rounded-2xl bg-[#0c1128] border border-white/15 px-3 py-2.5 text-sm text-white tabular-nums" />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {NON_KOOX_METHODS.map((pm) => (
                <button key={pm} type="button" onClick={() => setMethod(pm)} className={`px-2.5 py-1 rounded-xl text-xs ${method === pm ? 'bg-[#5362ff] text-white' : 'bg-[#192249] text-[#a7b1d6]'}`}>
                  {PAYMENT_METHOD_LABELS[pm]}
                </button>
              ))}
            </div>
            <input type="text" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Motivo / nota" className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3 py-2.5 text-sm text-white" />
            <button
              type="button"
              onClick={() => {
                const val = parseMoneyInput(amt) ?? 0
                if (val <= 0) return
                wallet.addTransfer({
                  contactId: contactId || data.contacts[0].id,
                  kind,
                  amount: val,
                  fee: Math.max(0, parseMoneyInput(fee) ?? 0),
                  paymentMethod: method,
                  note: note.trim(),
                })
                setAmt('')
                setFee('')
                setNote('')
                setTrOpen(false)
              }}
              className="w-full py-3 rounded-2xl hero-gradient text-sm font-bold text-white"
            >
              Guardar transferencia
            </button>
          </div>
        )}
      </SheetModal>

      <SheetModal open={settleId !== null} title="Registrar abono" onClose={() => setSettleId(null)}>
        <div className="space-y-3">
          <input type="text" inputMode="decimal" value={settleAmt} onChange={(e) => setSettleAmt(e.target.value)} className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3.5 py-2.5 text-sm text-white tabular-nums" />
          <label className="flex items-center gap-2 text-xs text-[#f7f8ff]">
            <input type="checkbox" checked={syncBalance} onChange={(e) => setSyncBalance(e.target.checked)} className="accent-[#4ade80]" />
            Actualizar saldo disponible (Tarjeta / Efectivo)
          </label>
          {syncBalance && (
            <div className="flex flex-wrap gap-1.5">
              {NON_KOOX_METHODS.map((pm) => (
                <button key={pm} type="button" onClick={() => setSettleMethod(pm)} className={`px-2.5 py-1 rounded-xl text-xs ${settleMethod === pm ? 'bg-[#4ade80] text-[#040611] font-semibold' : 'bg-[#192249] text-[#a7b1d6]'}`}>
                  {PAYMENT_METHOD_LABELS[pm]}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              const val = parseMoneyInput(settleAmt) ?? 0
              if (settleId === null || val <= 0) return
              wallet.addTransferSettlement(settleId, val, 'Abono', syncBalance ? settleMethod : null)
              setSettleId(null)
            }}
            className="w-full py-3 rounded-2xl hero-gradient text-sm font-bold text-white"
          >
            Confirmar abono
          </button>
        </div>
      </SheetModal>

      <ConfirmDeleteDialog
        open={deleteId !== null}
        onCancel={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId !== null) wallet.deleteTransfer(deleteId)
          setDeleteId(null)
        }}
      />
    </div>
  )
}
