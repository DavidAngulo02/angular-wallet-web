import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, Sparkles, X } from 'lucide-react'
import type { WalletController } from '../hooks/useWallet'
import type { GeneralCategory, PaymentMethod, QuickEntryMode } from '../types/wallet'
import { GENERAL_CATEGORIES, NON_KOOX_METHODS, PAYMENT_METHOD_LABELS } from '../core/config'
import { activeKooxFare, formatMoney, parseMoneyInput } from '../core/format'
import { parseSpanishCommand } from '../core/voiceParser'
import { NumericKeypad, ReceiptPicker } from '../components/ui'

export function QuickEntrySheet({
  open,
  initialMode = 'GASTO',
  wallet,
  onClose,
}: {
  open: boolean
  initialMode?: QuickEntryMode
  wallet: WalletController
  onClose: () => void
}) {
  const { data, isFreeTransferActive } = wallet
  const [mode, setMode] = useState<QuickEntryMode>(initialMode)
  const [amountStr, setAmountStr] = useState('')
  const [category, setCategory] = useState<GeneralCategory>('TIENDITA')
  const [method, setMethod] = useState<PaymentMethod>('EFECTIVO')
  const [rechargeSource, setRechargeSource] = useState<PaymentMethod>('KOOX')
  const [merchant, setMerchant] = useState('')
  const [note, setNote] = useState('')
  const [receiptId, setReceiptId] = useState('')
  const [quickCmd, setQuickCmd] = useState('')
  const [selectedRouteId, setSelectedRouteId] = useState<number>(data.routes[0]?.id ?? 1)
  const [freeTransfer, setFreeTransfer] = useState(isFreeTransferActive)
  const [lowKooxWarn, setLowKooxWarn] = useState(false)

  useEffect(() => {
    if (open) {
      setMode(initialMode)
      setFreeTransfer(isFreeTransferActive)
      setLowKooxWarn(false)
    }
  }, [open, initialMode, isFreeTransferActive])

  const fare = activeKooxFare(data.settings)
  const amountVal = parseMoneyInput(amountStr) ?? 0

  const applySpanishCommand = () => {
    const parsed = parseSpanishCommand(quickCmd)
    if (parsed.type === 'general') {
      setMode('GASTO')
      setCategory(parsed.category)
      setAmountStr(String(parsed.amount))
      setNote(parsed.note)
      wallet.showToast(`Interpretado: ${GENERAL_CATEGORIES[parsed.category].label} ${formatMoney(parsed.amount)}`)
    } else if (parsed.type === 'koox_ride') {
      setMode('VIAJE_KOOX')
      setFreeTransfer(parsed.isFreeTransfer)
      setAmountStr(parsed.isFreeTransfer ? '0' : String(fare))
      wallet.showToast(parsed.isFreeTransfer ? 'Listo: Transbordo gratis' : "Listo: Viaje Ko'ox")
    } else if (parsed.type === 'koox_recharge') {
      setMode('RECARGA_KOOX')
      setAmountStr(String(parsed.amount))
      setMerchant(parsed.place)
      wallet.showToast(`Interpretado: Recarga ${formatMoney(parsed.amount)}`)
    } else {
      wallet.showToast('No entendí la frase. Ej: "80 pesos oxxo" o "recarga koox 100"')
    }
    setQuickCmd('')
  }

  const submit = (bypassKooxGuard = false) => {
    if (mode === 'VIAJE_KOOX') {
      const route = data.routes.find((r) => r.id === selectedRouteId) ?? data.routes[0]
      const charge = freeTransfer ? 0 : (route?.mode.startsWith('KOOX') ? fare : route?.defaultFare ?? fare)
      const payMethod: PaymentMethod = route?.mode.startsWith('KOOX') ? 'KOOX' : method
      if (payMethod === 'KOOX' && !freeTransfer && data.settings.kooxBalance < charge && !bypassKooxGuard) {
        setLowKooxWarn(true)
        return
      }
      wallet.addTransportTrip({
        mode: route?.mode ?? 'KOOX_TRONCAL',
        routeId: route?.id ?? null,
        routeName: route?.name ?? 'Eje Principal Troncal',
        amount: charge,
        isFreeTransfer: freeTransfer,
        isPreferential: data.settings.kooxUsePreferential,
        paymentMethod: payMethod,
        note: note.trim(),
      })
      resetAndClose()
      return
    }

    if (amountVal <= 0) {
      wallet.showToast('Ingresa un monto mayor a 0')
      return
    }

    if (mode === 'GASTO') {
      wallet.addGeneralExpense({
        timestamp: Date.now(),
        category,
        merchant: merchant.trim(),
        amount: amountVal,
        paymentMethod: method,
        tags: [],
        receiptPath: receiptId,
        note: note.trim(),
      })
    } else if (mode === 'INGRESO') {
      wallet.addIncome({
        timestamp: Date.now(),
        source: merchant.trim() || 'Ingreso',
        amount: amountVal,
        paymentMethod: method,
        note: note.trim(),
      })
    } else if (mode === 'RECARGA_KOOX') {
      wallet.addKooxRecharge({
        amount: amountVal,
        place: merchant.trim() || 'Dunosusa',
        fundFrom: rechargeSource,
        note: note.trim(),
      })
    }
    resetAndClose()
  }

  const resetAndClose = () => {
    setAmountStr('')
    setMerchant('')
    setNote('')
    setReceiptId('')
    setLowKooxWarn(false)
    onClose()
  }

  const modeLabel =
    mode === 'GASTO'
      ? 'Nuevo gasto'
      : mode === 'INGRESO'
        ? 'Nuevo ingreso'
        : mode === 'RECARGA_KOOX'
          ? "Recarga Ko'ox"
          : "Viaje Ko'ox"

  const displayAmount =
    mode === 'VIAJE_KOOX'
      ? freeTransfer
        ? 0
        : fare
      : amountVal

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-[#040611]/95 backdrop-blur-md flex flex-col"
        >
          <motion.div
            initial={{ y: 36, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 36, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="flex flex-col h-[100dvh] max-w-md w-full mx-auto px-4 pt-[calc(var(--safe-top)+0.75rem)] pb-[calc(var(--safe-bottom)+0.75rem)]"
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-3 shrink-0">
              <h2 className="text-lg font-bold text-[#f7f8ff]">{modeLabel}</h2>
              <button
                type="button"
                onClick={resetAndClose}
                aria-label="Cerrar"
                className="w-9 h-9 rounded-2xl bg-[#151c3d] border border-white/10 flex items-center justify-center text-[#a7b1d6] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mode switcher */}
            <div className="grid grid-cols-4 gap-1.5 mb-3 shrink-0">
              {(
                [
                  ['GASTO', 'Gasto'],
                  ['INGRESO', 'Ingreso'],
                  ['VIAJE_KOOX', "Ko'ox"],
                  ['RECARGA_KOOX', 'Recarga'],
                ] as [QuickEntryMode, string][]
              ).map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setMode(m)
                    setLowKooxWarn(false)
                  }}
                  className={`py-2 rounded-2xl text-xs font-semibold transition ${
                    mode === m ? 'hero-gradient text-white' : 'bg-[#10152f] text-[#a7b1d6] border border-white/10'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Scrollable Form */}
            <div className="flex-1 overflow-y-auto space-y-3 pr-0.5 pb-3">
              {/* Amount Display Pill (no duplicate category/contact text!) */}
              <div className="glass-card rounded-3xl py-4 px-5 text-center">
                <p className="text-3xl font-bold text-[#f7f8ff] tabular-nums">
                  {formatMoney(displayAmount)}
                </p>
              </div>

              {/* Spanish Quick Text Command */}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={quickCmd}
                  onChange={(e) => setQuickCmd(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && applySpanishCommand()}
                  placeholder='Ej: "80 pesos oxxo" o "transbordo koox"'
                  className="flex-1 rounded-2xl bg-[#10152f] border border-white/10 px-3 py-2 text-xs text-white placeholder:text-[#6b769e] outline-none focus:border-[#7281ff]"
                />
                <button
                  type="button"
                  onClick={applySpanishCommand}
                  aria-label="Interpretar frase"
                  className="px-3 rounded-2xl bg-[#192249] border border-white/10 text-[#7281ff] flex items-center gap-1 text-xs font-semibold"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                </button>
              </div>

              {mode === 'GASTO' && (
                <>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(Object.keys(GENERAL_CATEGORIES) as GeneralCategory[]).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategory(cat)}
                        className={`py-2 rounded-xl text-xs font-semibold border transition ${
                          category === cat
                            ? 'text-[#040611] border-transparent'
                            : 'bg-[#10152f] text-[#a7b1d6] border-white/10'
                        }`}
                        style={category === cat ? { backgroundColor: GENERAL_CATEGORIES[cat].color } : undefined}
                      >
                        {GENERAL_CATEGORIES[cat].label}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {NON_KOOX_METHODS.map((pm) => (
                      <button
                        key={pm}
                        type="button"
                        onClick={() => setMethod(pm)}
                        className={`px-2.5 py-1.5 rounded-xl text-xs font-medium shrink-0 border transition ${
                          method === pm
                            ? 'bg-[#5362ff] text-white border-transparent'
                            : 'bg-[#10152f] text-[#a7b1d6] border-white/10'
                        }`}
                      >
                        {PAYMENT_METHOD_LABELS[pm]}
                      </button>
                    ))}
                  </div>
                </>
              )}

              {mode === 'INGRESO' && (
                <div className="flex flex-wrap gap-1.5">
                  {NON_KOOX_METHODS.map((pm) => (
                    <button
                      key={pm}
                      type="button"
                      onClick={() => setMethod(pm)}
                      className={`px-2.5 py-1.5 rounded-xl text-xs font-medium shrink-0 border ${
                        method === pm
                          ? 'bg-[#4ade80] text-[#040611] border-transparent'
                          : 'bg-[#10152f] text-[#a7b1d6] border-white/10'
                      }`}
                    >
                      {PAYMENT_METHOD_LABELS[pm]}
                    </button>
                  ))}
                </div>
              )}

              {mode === 'RECARGA_KOOX' && (
                <div className="space-y-2">
                  <p className="text-[11px] text-[#a7b1d6]">¿De dónde sale el dinero de la recarga?</p>
                  <div className="flex gap-1.5 flex-wrap">
                    {(
                      [
                        ['KOOX', 'Aparte (no descontar)'],
                        ['EFECTIVO', 'Efectivo'],
                        ['DEBITO', 'Tarjeta'],
                      ] as [PaymentMethod, string][]
                    ).map(([pm, lbl]) => (
                      <button
                        key={pm}
                        type="button"
                        onClick={() => setRechargeSource(pm)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-medium border ${
                          rechargeSource === pm
                            ? 'bg-[#a87cff] text-[#040611] border-transparent'
                            : 'bg-[#10152f] text-[#a7b1d6] border-white/10'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {mode === 'VIAJE_KOOX' && (
                <div className="space-y-2">
                  <select
                    value={selectedRouteId}
                    onChange={(e) => setSelectedRouteId(Number(e.target.value))}
                    className="w-full rounded-2xl bg-[#10152f] border border-white/15 px-3 py-2.5 text-sm text-white outline-none"
                  >
                    {data.routes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} ({formatMoney(r.mode.startsWith('KOOX') ? fare : r.defaultFare)})
                      </option>
                    ))}
                  </select>
                  <label className="flex items-center gap-2 text-xs text-[#f7f8ff] px-1">
                    <input
                      type="checkbox"
                      checked={freeTransfer}
                      onChange={(e) => setFreeTransfer(e.target.checked)}
                      className="accent-[#4ade80] w-4 h-4"
                    />
                    Transbordo gratis (dentro de 90 min)
                  </label>
                </div>
              )}

              <input
                type="text"
                value={merchant}
                onChange={(e) => setMerchant(e.target.value)}
                placeholder={
                  mode === 'INGRESO'
                    ? 'Fuente (ej: Quincena, Venta)'
                    : mode === 'RECARGA_KOOX'
                      ? 'Lugar (ej: Dunosusa, OXXO)'
                      : 'Comercio o lugar (opcional)'
                }
                className="w-full rounded-2xl bg-[#10152f] border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-[#6b769e] outline-none focus:border-[#7281ff]"
              />
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Nota o concepto (opcional)"
                className="w-full rounded-2xl bg-[#10152f] border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-[#6b769e] outline-none focus:border-[#7281ff]"
              />

              {mode === 'GASTO' && (
                <ReceiptPicker value={receiptId} onChange={setReceiptId} cloudOpts={wallet.getReceiptCloudOpts()} />
              )}

              {lowKooxWarn && (
                <div className="rounded-2xl bg-[#fb7185]/15 border border-[#fb7185]/40 p-3 flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-[#fb7185] shrink-0 mt-0.5" />
                  <div className="text-xs text-[#f7f8ff] flex-1">
                    Saldo Ko'ox insuficiente ({formatMoney(data.settings.kooxBalance)}). ¿Registrar el viaje en $0.00 restante?
                    <div className="flex gap-2 mt-2">
                      <button
                        type="button"
                        onClick={() => submit(true)}
                        className="px-3 py-1 rounded-xl bg-[#fb7185] text-[#040611] font-semibold"
                      >
                        Registrar igual
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setLowKooxWarn(false)
                          setMode('RECARGA_KOOX')
                        }}
                        className="px-3 py-1 rounded-xl bg-[#192249] text-white"
                      >
                        Recargar
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer reserved cleanly above safe area */}
            <div className="shrink-0 space-y-2.5 pt-2 border-t border-white/10">
              {mode !== 'VIAJE_KOOX' && (
                <NumericKeypad value={amountStr} onChange={setAmountStr} />
              )}
              <button
                type="button"
                onClick={() => submit(false)}
                className="w-full py-3.5 rounded-2xl hero-gradient text-sm font-bold text-white active:scale-[0.98] transition"
              >
                Guardar {mode === 'INGRESO' ? 'ingreso' : mode === 'RECARGA_KOOX' ? 'recarga' : mode === 'VIAJE_KOOX' ? 'viaje' : 'gasto'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
