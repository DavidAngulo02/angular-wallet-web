import { useState } from 'react'
import { Bell, BellOff, CalendarPlus, Check, Clock, Plus } from 'lucide-react'
import type { WalletController } from '../hooks/useWallet'
import type { PaymentMethod, PaymentRecurrence } from '../types/wallet'
import { RECURRENCE_LABELS, SCHEDULED_STATUS_META } from '../core/config'
import { exportIcsReminders, triggerFileDownload } from '../core/apkImportExport'
import { formatDateTime, formatMoney, parseMoneyInput, toDateTimeInputValue } from '../core/format'
import { getNotificationPermission, requestNotificationPermission } from '../core/notifications'
import { ConfirmDeleteDialog, DeleteIconButton, EmptyState, GlassCard, ScreenHeader, SheetModal } from '../components/ui'

export function PaymentRemindersView({
  wallet,
  onBack,
}: {
  wallet: WalletController
  onBack: () => void
}) {
  const { data } = wallet
  const masked = data.settings.privacyMasked
  const [newOpen, setNewOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [payee, setPayee] = useState('')
  const [amount, setAmount] = useState('')
  const [desc, setDesc] = useState('')
  const [dueStr, setDueStr] = useState(toDateTimeInputValue(Date.now() + 86_400_000))
  const [recurrence, setRecurrence] = useState<PaymentRecurrence>('UNICO')
  const [persistent, setPersistent] = useState(true)
  const [perm, setPerm] = useState(getNotificationPermission())
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const [payTarget, setPayTarget] = useState<number | null>(null)
  const [payMethod, setPayMethod] = useState<PaymentMethod | 'NONE'>('DEBITO')

  const downloadIcs = () => {
    const ics = exportIcsReminders(data)
    triggerFileDownload(ics, 'angular-wallet-recordatorios.ics', 'text/calendar;charset=utf-8')
    wallet.showToast('Archivo .ics descargado')
  }

  return (
    <div className="space-y-4 pb-28">
      <ScreenHeader
        title="Recordatorios de pago"
        subtitle="Banner persistente + .ics + notificaciones web"
        onBack={onBack}
        right={
          <button type="button" onClick={() => setNewOpen(true)} className="w-10 h-10 rounded-2xl hero-gradient flex items-center justify-center text-white" aria-label="Nuevo recordatorio">
            <Plus className="w-5 h-5" />
          </button>
        }
      />

      {/* Web notification + .ics capabilities card */}
      <GlassCard className="space-y-2.5">
        <p className="text-xs text-[#a7b1d6] leading-relaxed">
          En navegador no existen notificaciones inborrables del sistema como en Android nativo; aquí combinamos <strong className="text-white">banner persistente en la app</strong>, <strong className="text-white">notificaciones del navegador</strong> y <strong className="text-white">exportación .ics</strong> para Google/Apple Calendar.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={async () => {
              const p = await requestNotificationPermission()
              setPerm(p)
              wallet.showToast(p === 'granted' ? 'Notificaciones web activadas' : `Estado: ${p}`)
            }}
            className="px-3 py-1.5 rounded-xl bg-[#5362ff]/25 text-[#c7d0ff] text-xs font-semibold flex items-center gap-1.5"
          >
            <Bell className="w-3.5 h-3.5" />
            {perm === 'granted' ? 'Notificaciones activas' : 'Activar notificaciones web'}
          </button>
          <button
            type="button"
            onClick={downloadIcs}
            className="px-3 py-1.5 rounded-xl bg-[#192249] border border-white/10 text-[#f7f8ff] text-xs font-semibold flex items-center gap-1.5"
          >
            <CalendarPlus className="w-3.5 h-3.5 text-[#4ade80]" />
            Exportar .ics
          </button>
        </div>
      </GlassCard>

      {data.scheduledPayments.length === 0 ? (
        <EmptyState
          icon={<Bell className="w-6 h-6" />}
          title="Sin recordatorios programados"
          description="Programa un pago con título, destinatario, monto y recurrencia."
          action={
            <button type="button" onClick={() => setNewOpen(true)} className="px-4 py-2 rounded-2xl hero-gradient text-xs font-bold text-white">
              + Programar pago
            </button>
          }
        />
      ) : (
        <div className="space-y-2.5">
          {data.scheduledPayments.map((sp) => {
            const meta = SCHEDULED_STATUS_META[sp.status]
            return (
              <GlassCard key={sp.id} className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-bold text-[#f7f8ff]">{sp.title}</p>
                      <span
                        className="text-[10px] px-2 py-0.5 rounded-full font-semibold"
                        style={{ backgroundColor: `${meta.color}25`, color: meta.color }}
                      >
                        {meta.label}
                      </span>
                    </div>
                    <p className="text-xs text-[#a7b1d6] mt-0.5">
                      {sp.payee ? `Pagar a: ${sp.payee} · ` : ''}
                      {formatDateTime(sp.dueTimestamp)} · {RECURRENCE_LABELS[sp.recurrence]}
                    </p>
                    {sp.description && <p className="text-[11px] text-[#6b769e] mt-0.5">{sp.description}</p>}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-sm font-bold text-[#f7f8ff] tabular-nums">{formatMoney(sp.amount, masked)}</span>
                    <DeleteIconButton onClick={() => setDeleteId(sp.id)} />
                  </div>
                </div>
                {sp.status === 'PENDIENTE' && (
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPayTarget(sp.id)}
                      className="px-2.5 py-1 rounded-xl bg-[#4ade80]/20 text-[#4ade80] text-xs font-semibold flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" /> Ya pagué
                    </button>
                    <button
                      type="button"
                      onClick={() => wallet.snoozePayment(sp.id, 1)}
                      className="px-2.5 py-1 rounded-xl bg-[#192249] text-[#f7f8ff] text-xs flex items-center gap-1"
                    >
                      <Clock className="w-3.5 h-3.5" /> Posponer 1h
                    </button>
                    <button
                      type="button"
                      onClick={() => wallet.silencePayment(sp.id)}
                      className="px-2.5 py-1 rounded-xl bg-white/5 text-[#a7b1d6] text-xs flex items-center gap-1"
                    >
                      <BellOff className="w-3.5 h-3.5" /> No recordar
                    </button>
                  </div>
                )}
              </GlassCard>
            )
          })}
        </div>
      )}

      <SheetModal open={newOpen} title="Programar pago" onClose={() => setNewOpen(false)}>
        <div className="space-y-3">
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Título del pago" className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3.5 py-2.5 text-sm text-white" />
          <input type="text" value={payee} onChange={(e) => setPayee(e.target.value)} placeholder="¿A quién se le paga?" className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3.5 py-2.5 text-sm text-white" />
          <input type="text" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Monto $" className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3.5 py-2.5 text-sm text-white tabular-nums" />
          <input type="text" value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Descripción (opcional)" className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3.5 py-2.5 text-sm text-white" />
          <input type="datetime-local" value={dueStr} onChange={(e) => setDueStr(e.target.value)} className="w-full rounded-2xl bg-[#0c1128] border border-white/15 px-3.5 py-2.5 text-sm text-white" />
          <div className="grid grid-cols-4 gap-1.5">
            {(Object.keys(RECURRENCE_LABELS) as PaymentRecurrence[]).map((r) => (
              <button key={r} type="button" onClick={() => setRecurrence(r)} className={`py-1.5 rounded-xl text-[11px] font-medium ${recurrence === r ? 'hero-gradient text-white' : 'bg-[#192249] text-[#a7b1d6]'}`}>
                {RECURRENCE_LABELS[r]}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-xs text-[#f7f8ff]">
            <input type="checkbox" checked={persistent} onChange={(e) => setPersistent(e.target.checked)} className="accent-[#fb7185]" />
            Mantener aviso persistente hasta confirmar o silenciar
          </label>
          <button
            type="button"
            onClick={() => {
              if (!title.trim()) return
              wallet.addScheduledPayment({
                title: title.trim(),
                payee: payee.trim(),
                description: desc.trim(),
                amount: Math.max(0, parseMoneyInput(amount) ?? 0),
                dueTimestamp: new Date(dueStr).getTime() || Date.now(),
                recurrence,
                persistent,
              })
              setTitle('')
              setPayee('')
              setAmount('')
              setDesc('')
              setNewOpen(false)
            }}
            className="w-full py-3 rounded-2xl hero-gradient text-sm font-bold text-white"
          >
            Guardar recordatorio
          </button>
        </div>
      </SheetModal>

      <SheetModal open={payTarget !== null} title="Confirmar pago" onClose={() => setPayTarget(null)}>
        <div className="space-y-3">
          <p className="text-xs text-[#a7b1d6]">¿Descontar este pago de algún saldo?</p>
          <div className="flex flex-wrap gap-1.5">
            {([['DEBITO', 'Tarjeta'], ['EFECTIVO', 'Efectivo'], ['NONE', 'No descontar']] as const).map(([m, lbl]) => (
              <button key={m} type="button" onClick={() => setPayMethod(m)} className={`px-3 py-1.5 rounded-xl text-xs font-medium ${payMethod === m ? 'bg-[#4ade80] text-[#040611]' : 'bg-[#192249] text-[#a7b1d6]'}`}>
                {lbl}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              if (payTarget !== null) {
                wallet.markPaymentPaid(payTarget, payMethod === 'NONE' ? null : payMethod)
              }
              setPayTarget(null)
            }}
            className="w-full py-3 rounded-2xl hero-gradient text-sm font-bold text-white"
          >
            Marcar como pagado
          </button>
        </div>
      </SheetModal>

      <ConfirmDeleteDialog
        open={deleteId !== null}
        onCancel={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId !== null) wallet.deleteScheduledPayment(deleteId)
          setDeleteId(null)
        }}
      />
    </div>
  )
}
