import { useEffect, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowLeft,
  BarChart3,
  Camera,
  Copy,
  Delete,
  Home,
  LayoutGrid,
  Lock,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Undo2,
  X,
} from 'lucide-react'
import type { AppRoute, UndoState } from '../types/wallet'
import { formatMoney } from '../core/format'
import { loadReceiptObjectUrl, saveReceiptLocal } from '../core/receipts'

export function GlassCard({
  children,
  className = '',
  onClick,
}: {
  children: ReactNode
  className?: string
  onClick?: () => void
}) {
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`glass-card rounded-3xl p-4 ${onClick ? 'w-full text-left transition active:scale-[0.98] hover:border-white/20 cursor-pointer' : ''} ${className}`}
    >
      {children}
    </Tag>
  )
}

export function ScreenHeader({
  title,
  subtitle,
  onBack,
  right,
}: {
  title: string
  subtitle?: string
  onBack?: () => void
  right?: ReactNode
}) {
  return (
    <header className="sticky top-0 z-20 -mx-4 px-4 pt-[calc(var(--safe-top)+0.75rem)] pb-3 backdrop-blur-md bg-[#040611]/80 border-b border-white/5">
      <div className="flex items-center gap-3 min-w-0">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            aria-label="Regresar"
            className="shrink-0 w-10 h-10 rounded-2xl bg-[#151c3d] border border-white/10 flex items-center justify-center text-[#f7f8ff] active:scale-95 transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="text-lg font-bold tracking-tight text-[#f7f8ff] leading-snug break-words">
            {title}
          </h1>
          {subtitle && (
            <p className="text-xs text-[#a7b1d6] truncate mt-0.5">{subtitle}</p>
          )}
        </div>
        {right && <div className="shrink-0 flex items-center gap-2">{right}</div>}
      </div>
    </header>
  )
}

export function ProgressBar({
  value,
  max,
  color = '#5362FF',
  height = 'h-2',
}: {
  value: number
  max: number
  color?: string
  height?: string
}) {
  const pct = max <= 0 ? 0 : Math.min(100, Math.max(0, (value / max) * 100))
  return (
    <div className={`w-full ${height} rounded-full bg-white/10 overflow-hidden`}>
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="h-full rounded-full"
        style={{ backgroundColor: color }}
      />
    </div>
  )
}

export function AnimatedMoney({
  value,
  masked = false,
  className = '',
}: {
  value: number
  masked?: boolean
  className?: string
}) {
  return (
    <motion.span
      key={masked ? 'masked' : Math.round(value * 100)}
      initial={{ opacity: 0.65, y: 3 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24 }}
      className={`tabular-nums ${className}`}
    >
      {formatMoney(value, masked)}
    </motion.span>
  )
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="glass-card rounded-3xl p-6 text-center flex flex-col items-center gap-3">
      <div className="w-12 h-12 rounded-2xl bg-[#192249] border border-white/10 flex items-center justify-center text-[#7281ff]">
        {icon}
      </div>
      <div>
        <p className="text-sm font-semibold text-[#f7f8ff]">{title}</p>
        <p className="text-xs text-[#a7b1d6] mt-1 max-w-xs mx-auto">{description}</p>
      </div>
      {action}
    </div>
  )
}

export function FloatingDock({
  route,
  onNavigate,
  onOpenQuickEntry,
}: {
  route: AppRoute
  onNavigate: (r: AppRoute) => void
  onOpenQuickEntry: () => void
}) {
  const navItem = (target: AppRoute, label: string, Icon: typeof Home) => {
    const active = route === target
    return (
      <button
        type="button"
        onClick={() => onNavigate(target)}
        aria-label={label}
        className={`relative z-10 flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 px-1.5 py-2 rounded-2xl transition cursor-pointer ${
          active ? 'text-[#f7f8ff] bg-[#5362ff]/25' : 'text-[#a7b1d6] hover:text-white'
        }`}
      >
        <Icon className="w-5 h-5" />
        <span className="text-[10px] font-medium leading-none truncate max-w-full">{label}</span>
      </button>
    )
  }

  return (
    <div className="no-print fixed bottom-0 left-0 right-0 z-30 pointer-events-none">
      <div className="dock-scrim pointer-events-none pt-6 pb-[calc(var(--safe-bottom)+0.75rem)] px-3 flex justify-center">
        <nav className="dock-surface pointer-events-auto relative rounded-3xl px-2 py-1.5 flex items-center justify-between gap-1 w-full max-w-md">
          {navItem('HOME', 'Inicio', Home)}
          {navItem('MODULES', 'Módulos', LayoutGrid)}
          <button
            type="button"
            onClick={onOpenQuickEntry}
            aria-label="Nuevo gasto"
            className="hero-gradient relative z-20 -mt-5 w-14 h-14 rounded-2xl flex items-center justify-center text-white border border-white/25 active:scale-95 transition shrink-0 cursor-pointer"
          >
            <Plus className="w-7 h-7 stroke-[2.5]" />
          </button>
          {navItem('ANALYTICS', 'Análisis', BarChart3)}
          {navItem('SEARCH', 'Buscar', Search)}
        </nav>
      </div>
    </div>
  )
}

export function ConfirmDeleteDialog({
  open,
  title = '¿Eliminar registro?',
  description = 'Esta acción actualizará tus saldos relacionados. Podrás deshacer durante 5 segundos.',
  onCancel,
  onConfirm,
}: {
  open: boolean
  title?: string
  description?: string
  onCancel: () => void
  onConfirm: () => void
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={onCancel}
        >
          <motion.div
            initial={{ scale: 0.94, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.94, opacity: 0, y: 12 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="glass-card-elevated rounded-3xl p-5 w-full max-w-sm"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#fb7185]/20 text-[#fb7185] flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#f7f8ff]">{title}</h3>
                <p className="text-xs text-[#a7b1d6] mt-1 leading-relaxed">{description}</p>
              </div>
            </div>
            <div className="flex gap-2 mt-5">
              <button
                type="button"
                onClick={onCancel}
                className="flex-1 py-2.5 rounded-2xl bg-[#192249] text-sm font-medium text-[#f7f8ff] hover:bg-[#232f62] transition"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={onConfirm}
                className="flex-1 py-2.5 rounded-2xl bg-[#fb7185] text-sm font-semibold text-[#040611] hover:opacity-95 transition"
              >
                Eliminar
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function DeleteIconButton({ onClick, label = 'Eliminar' }: { onClick: () => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="w-9 h-9 rounded-xl bg-white/5 hover:bg-[#fb7185]/20 text-[#a7b1d6] hover:text-[#fb7185] flex items-center justify-center transition shrink-0"
    >
      <Trash2 className="w-4 h-4" />
    </button>
  )
}

export function SheetModal({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="glass-card-elevated rounded-t-3xl sm:rounded-3xl w-full max-w-md max-h-[88dvh] flex flex-col overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
              <h3 className="text-base font-bold text-[#f7f8ff]">{title}</h3>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar"
                className="w-8 h-8 rounded-xl bg-white/5 flex items-center justify-center text-[#a7b1d6] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto pb-[calc(var(--safe-bottom)+1.25rem)]">
              {children}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function NumericKeypad({
  value,
  onChange,
}: {
  value: string
  onChange: (next: string) => void
}) {
  const press = (key: string) => {
    if (key === 'BACK') {
      onChange(value.slice(0, -1))
      return
    }
    if (key === '.') {
      if (value.includes('.')) return
      onChange(value ? `${value}.` : '0.')
      return
    }
    const parts = value.split('.')
    if (parts[1] && parts[1].length >= 2) return
    if (value.length >= 9) return
    onChange(value === '0' ? key : `${value}${key}`)
  }

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'BACK']
  return (
    <div className="grid grid-cols-3 gap-2">
      {keys.map((k) => (
        <button
          key={k}
          type="button"
          onClick={() => press(k)}
          className="h-12 rounded-2xl bg-[#1b234a] hover:bg-[#253063] active:bg-[#29346b] active:scale-[0.97] text-[#f7f8ff] font-semibold text-lg tabular-nums flex items-center justify-center border border-white/5 transition"
        >
          {k === 'BACK' ? <Delete className="w-5 h-5" /> : k}
        </button>
      ))}
    </div>
  )
}

export function ReceiptPicker({
  value,
  onChange,
  cloudOpts,
}: {
  value: string
  onChange: (receiptId: string) => void
  cloudOpts?: { userId: string; dek: CryptoKey }
}) {
  const [preview, setPreview] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let url: string | null = null
    let cancelled = false
    if (!value) {
      setPreview(null)
      return
    }
    void loadReceiptObjectUrl(value, cloudOpts).then((u) => {
      if (cancelled) {
        if (u) URL.revokeObjectURL(u)
        return
      }
      url = u
      setPreview(u)
    })
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [value, cloudOpts])

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setBusy(true)
    try {
      const id = await saveReceiptLocal(file, cloudOpts)
      onChange(id)
    } finally {
      setBusy(false)
      e.target.value = ''
    }
  }

  return (
    <div className="flex items-center gap-3">
      <label className="inline-flex items-center gap-2 px-3 py-2 rounded-2xl bg-[#192249] border border-white/10 text-xs font-medium text-[#f7f8ff] cursor-pointer hover:bg-[#232f62] transition">
        <Camera className="w-4 h-4 text-[#7281ff]" />
        <span>{busy ? 'Comprimiendo...' : value ? 'Cambiar ticket' : 'Adjuntar ticket'}</span>
        <input type="file" accept="image/*" capture="environment" className="hidden" onChange={onFile} />
      </label>
      {preview && (
        <div className="flex items-center gap-2">
          <img src={preview} alt="Ticket" className="w-10 h-10 rounded-xl object-cover border border-white/15" />
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="Quitar ticket"
            className="text-xs text-[#fb7185] hover:underline"
          >
            Quitar
          </button>
        </div>
      )}
    </div>
  )
}

export function SwipeableRow({
  children,
  onDelete,
  onSecondaryAction,
  secondaryLabel = 'Duplicar',
  deleteLabel = 'Eliminar',
  className = '',
}: {
  children: ReactNode
  onDelete: () => void
  onSecondaryAction?: () => void
  secondaryLabel?: string
  deleteLabel?: string
  className?: string
}) {
  const threshold = 76
  return (
    <div className={`relative overflow-hidden rounded-3xl ${className}`}>
      {/* Background actions revealed on horizontal swipe */}
      <div className="absolute inset-0 flex items-center justify-between px-5 pointer-events-none select-none">
        <div
          className={`flex items-center gap-1.5 text-xs font-bold text-[#38bdf8] transition-opacity ${
            onSecondaryAction ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <Copy className="w-4 h-4" />
          <span>{secondaryLabel}</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#fb7185] ml-auto">
          <span>{deleteLabel}</span>
          <Trash2 className="w-4 h-4" />
        </div>
      </div>

      {/* Subtle tinted track backdrop */}
      <div
        className={`absolute inset-0 -z-10 ${
          onSecondaryAction
            ? 'bg-gradient-to-r from-[#38bdf8]/20 via-[#10152f] to-[#fb7185]/25'
            : 'bg-[#fb7185]/20'
        }`}
      />

      <motion.div
        drag="x"
        dragDirectionLock
        dragSnapToOrigin
        dragElastic={{ left: 0.35, right: onSecondaryAction ? 0.35 : 0.08 }}
        dragConstraints={{ left: -120, right: onSecondaryAction ? 120 : 0 }}
        onDragEnd={(_, info) => {
          if (info.offset.x <= -threshold) {
            onDelete()
          } else if (onSecondaryAction && info.offset.x >= threshold) {
            onSecondaryAction()
          }
        }}
        whileDrag={{ cursor: 'grabbing' }}
        className="relative touch-pan-y"
      >
        {children}
      </motion.div>
    </div>
  )
}

export function UndoToast({
  undo,
  toast,
  onUndo,
  onDismiss,
}: {
  undo: UndoState | null
  toast: string | null
  onUndo: () => void
  onDismiss: () => void
}) {
  return (
    <div className="no-print fixed bottom-[calc(var(--safe-bottom)+5.6rem)] left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-sm pointer-events-none flex flex-col gap-2 items-center">
      <AnimatePresence>
        {undo && (
          <motion.div
            key={undo.id}
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.96 }}
            className="pointer-events-auto relative overflow-hidden w-full rounded-2xl bg-[#151c3d] border border-white/20 px-4 py-2.5 shadow-2xl flex items-center justify-between gap-3"
          >
            <span className="text-xs text-[#f7f8ff] truncate">{undo.message}</span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onUndo}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#5362ff] text-xs font-semibold text-white active:scale-95 transition"
              >
                <Undo2 className="w-3.5 h-3.5" />
                Deshacer
              </button>
              <button type="button" onClick={onDismiss} className="text-[#a7b1d6] hover:text-white" aria-label="Cerrar">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <motion.div
              initial={{ scaleX: 1 }}
              animate={{ scaleX: 0 }}
              transition={{ duration: Math.max(0.2, (undo.expiresAt - Date.now()) / 1000), ease: 'linear' }}
              style={{ transformOrigin: 'left' }}
              className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-gradient-to-r from-[#7281ff] to-[#38bdf8]"
            />
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {toast && !undo && (
          <motion.div
            key={toast}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="rounded-full bg-[#192249]/95 border border-white/15 px-4 py-2 text-xs font-medium text-[#f7f8ff] shadow-xl"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function PinLockOverlay({
  onVerify,
}: {
  onVerify: (pin: string) => Promise<{ ok: boolean; lockoutSeconds: number }>
}) {
  const [pin, setPin] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [lockSec, setLockSec] = useState(0)

  useEffect(() => {
    if (lockSec <= 0) return
    const id = window.setInterval(() => setLockSec((s) => Math.max(0, s - 1)), 1000)
    return () => window.clearInterval(id)
  }, [lockSec])

  const submit = async (nextPin: string) => {
    if (nextPin.length < 4 || lockSec > 0) return
    const res = await onVerify(nextPin)
    if (!res.ok) {
      setPin('')
      if (res.lockoutSeconds > 0) {
        setLockSec(res.lockoutSeconds)
        setError(`Demasiados intentos. Espera ${res.lockoutSeconds}s.`)
      } else {
        setError('PIN incorrecto.')
      }
    }
  }

  return (
    <div className="aurora-bg fixed inset-0 z-50 flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-xs flex flex-col items-center gap-5">
        <div className="w-16 h-16 rounded-3xl hero-gradient flex items-center justify-center">
          <Lock className="w-8 h-8 text-white" />
        </div>
        <div className="text-center">
          <h2 className="text-xl font-bold text-[#f7f8ff]">Angular Wallet bloqueada</h2>
          <p className="text-xs text-[#a7b1d6] mt-1">Ingresa tu PIN de 4 a 6 dígitos</p>
        </div>
        <div className="flex gap-2.5 h-4 items-center">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className={`w-3 h-3 rounded-full transition ${
                i < pin.length ? 'bg-[#7281ff] scale-110' : 'bg-white/15'
              }`}
            />
          ))}
        </div>
        {error && (
          <p className="text-xs text-[#fb7185] text-center">
            {lockSec > 0 ? `Bloqueado temporalmente (${lockSec}s)` : error}
          </p>
        )}
        <div className="w-full">
          <div className="grid grid-cols-3 gap-2">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLR', '0', 'OK'].map((k) => (
              <button
                key={k}
                type="button"
                disabled={lockSec > 0}
                onClick={() => {
                  setError(null)
                  if (k === 'CLR') setPin((p) => p.slice(0, -1))
                  else if (k === 'OK') void submit(pin)
                  else if (pin.length < 6) {
                    const next = `${pin}${k}`
                    setPin(next)
                    if (next.length === 4) {
                      // Allow user to tap OK or continue up to 6 digits
                    }
                  }
                }}
                className={`h-14 rounded-2xl font-semibold text-lg transition border border-white/5 ${
                  k === 'OK'
                    ? 'hero-gradient text-white'
                    : 'bg-[#1b234a] text-[#f7f8ff] hover:bg-[#253063]'
                } disabled:opacity-40`}
              >
                {k === 'CLR' ? <Delete className="w-5 h-5 mx-auto" /> : k === 'OK' ? <ShieldCheck className="w-5 h-5 mx-auto" /> : k}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
