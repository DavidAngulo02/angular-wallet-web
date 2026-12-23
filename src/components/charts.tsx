import { motion } from 'framer-motion'
import { useState } from 'react'
import type { BarSlice, ChartPoint } from '../types/wallet'
import { formatMoney, formatMoneyCompact } from '../core/format'

export function AnimatedLineChart({
  points,
  color = '#7281FF',
  masked = false,
  height = 170,
  emptyLabel = 'Sin datos suficientes para graficar',
}: {
  points: ChartPoint[]
  color?: string
  masked?: boolean
  height?: number
  emptyLabel?: string
}) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null)
  if (points.length === 0) {
    return (
      <div
        className="flex items-center justify-center text-xs text-[#6b769e] rounded-2xl bg-white/[0.02]"
        style={{ height }}
      >
        {emptyLabel}
      </div>
    )
  }

  const W = 320
  const H = height
  const padX = 16
  const padY = 20
  const maxVal = Math.max(...points.map((p) => p.value), 1)
  const minVal = Math.min(...points.map((p) => p.value), 0)
  const span = Math.max(1, maxVal - minVal)

  const coords = points.map((p, idx) => {
    const x =
      points.length === 1
        ? W / 2
        : padX + (idx / (points.length - 1)) * (W - padX * 2)
    const y = H - padY - ((p.value - minVal) / span) * (H - padY * 2)
    return { x, y, ...p }
  })

  const dLine = coords
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ')
  const dArea = `${dLine} L ${coords[coords.length - 1].x.toFixed(1)} ${(H - padY).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(H - padY).toFixed(1)} Z`
  const gradId = `lg-${color.replace('#', '')}`
  const sel = activeIdx !== null ? coords[activeIdx] : coords[coords.length - 1]

  return (
    <div>
      <div className="flex items-center justify-between text-xs mb-1.5 px-1">
        <span className="text-[#a7b1d6]">{sel?.label ?? ''}</span>
        <span className="font-semibold text-[#f7f8ff] tabular-nums">
          {formatMoney(sel?.value ?? 0, masked)}
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible" style={{ height }}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.34" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 0.5, 1].map((t) => {
          const gy = padY + t * (H - padY * 2)
          return (
            <line
              key={t}
              x1={padX}
              x2={W - padX}
              y1={gy}
              y2={gy}
              stroke="rgba(255,255,255,0.06)"
              strokeDasharray="3 4"
            />
          )
        })}
        {points.length > 1 && (
          <motion.path
            d={dArea}
            fill={`url(#${gradId})`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.45 }}
          />
        )}
        <motion.path
          d={dLine}
          fill="none"
          stroke={color}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        />
        {coords.map((c, idx) => (
          <g key={`${c.label}-${idx}`} className="cursor-pointer" onClick={() => setActiveIdx(idx)}>
            <circle cx={c.x} cy={c.y} r={12} fill="transparent" />
            <circle
              cx={c.x}
              cy={c.y}
              r={sel === c ? 4.5 : 2.8}
              fill={sel === c ? '#f7f8ff' : color}
              stroke={color}
              strokeWidth={sel === c ? 2.5 : 0}
            />
          </g>
        ))}
      </svg>
    </div>
  )
}

export function AnimatedDonutChart({
  slices,
  masked = false,
  centerLabel = 'Total',
}: {
  slices: BarSlice[]
  masked?: boolean
  centerLabel?: string
}) {
  const total = slices.reduce((s, x) => s + x.value, 0)
  if (total <= 0) {
    return (
      <div className="h-40 flex items-center justify-center text-xs text-[#6b769e]">
        Sin movimientos en este rango
      </div>
    )
  }

  const R = 52
  const C = 2 * Math.PI * R
  let acc = 0

  return (
    <div className="flex flex-col sm:flex-row items-center gap-4">
      <div className="relative w-36 h-36 shrink-0">
        <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
          <circle cx={70} cy={70} r={R} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={14} />
          {slices.map((s) => {
            const frac = s.value / total
            const dash = frac * C
            const offset = -acc * C
            acc += frac
            return (
              <motion.circle
                key={s.label}
                cx={70}
                cy={70}
                r={R}
                fill="none"
                stroke={s.color}
                strokeWidth={14}
                strokeLinecap="butt"
                strokeDasharray={`${Math.max(0, dash - 2)} ${C}`}
                strokeDashoffset={offset}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5 }}
              />
            )
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
          <span className="text-[10px] uppercase tracking-wider text-[#a7b1d6]">{centerLabel}</span>
          <span className="text-sm font-bold text-[#f7f8ff] tabular-nums mt-0.5">
            {formatMoneyCompact(total, masked)}
          </span>
        </div>
      </div>
      <div className="w-full flex-1 space-y-2">
        {slices.map((s) => {
          const pct = Math.round((s.value / total) * 100)
          return (
            <div key={s.label} className="flex items-center justify-between text-xs gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                <span className="text-[#f7f8ff] truncate">{s.label}</span>
              </div>
              <span className="text-[#a7b1d6] tabular-nums shrink-0">
                {pct}% · {formatMoneyCompact(s.value, masked)}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function AnimatedBarBreakdown({
  slices,
  masked = false,
}: {
  slices: BarSlice[]
  masked?: boolean
}) {
  if (slices.length === 0) {
    return <p className="text-xs text-[#6b769e] py-4 text-center">Sin datos para mostrar</p>
  }
  const max = Math.max(...slices.map((s) => s.value), 1)
  return (
    <div className="space-y-3">
      {slices.map((s) => (
        <div key={s.label}>
          <div className="flex items-center justify-between text-xs mb-1 gap-2">
            <span className="text-[#f7f8ff] truncate font-medium">{s.label}</span>
            <span className="text-[#a7b1d6] tabular-nums shrink-0">{formatMoney(s.value, masked)}</span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-white/10 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${(s.value / max) * 100}%` }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="h-full rounded-full"
              style={{ backgroundColor: s.color }}
            />
          </div>
          {s.subtitle && <p className="text-[11px] text-[#6b769e] mt-0.5">{s.subtitle}</p>}
        </div>
      ))}
    </div>
  )
}

export function MonthlyHeatmap({
  year,
  monthIndex,
  days,
  masked = false,
}: {
  year: number
  monthIndex: number
  days: { day: number; amount: number; count: number }[]
  masked?: boolean
}) {
  const [selected, setSelected] = useState<{ day: number; amount: number; count: number } | null>(null)
  const firstDow = (new Date(year, monthIndex, 1).getDay() + 6) % 7 // Mon=0
  const max = Math.max(...days.map((d) => d.amount), 1)
  const blanks = Array.from({ length: firstDow }, (_, i) => i)

  const cellColor = (amount: number) => {
    if (amount <= 0) return 'rgba(255,255,255,0.04)'
    const ratio = amount / max
    if (ratio < 0.25) return 'rgba(83, 98, 255, 0.28)'
    if (ratio < 0.55) return 'rgba(83, 98, 255, 0.52)'
    if (ratio < 0.8) return 'rgba(168, 124, 255, 0.72)'
    return 'rgba(251, 113, 133, 0.82)'
  }

  return (
    <div>
      <div className="grid grid-cols-7 gap-1.5 text-[10px] text-[#6b769e] text-center mb-1.5">
        {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((l, idx) => (
          <span key={idx}>{l}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {blanks.map((b) => (
          <div key={`b-${b}`} className="aspect-square" />
        ))}
        {days.map((d) => (
          <button
            key={d.day}
            type="button"
            onClick={() => setSelected(d)}
            style={{ backgroundColor: cellColor(d.amount) }}
            className={`aspect-square rounded-xl flex items-center justify-center text-[11px] font-medium tabular-nums border transition ${
              selected?.day === d.day ? 'border-white text-white scale-105' : 'border-white/5 text-[#f7f8ff]'
            }`}
          >
            {d.day}
          </button>
        ))}
      </div>
      {selected && (
        <div className="mt-3 rounded-2xl bg-[#192249] px-3 py-2 flex items-center justify-between text-xs">
          <span className="text-[#a7b1d6]">
            Día {selected.day} · {selected.count} mov.
          </span>
          <span className="font-bold text-[#f7f8ff] tabular-nums">
            {formatMoney(selected.amount, masked)}
          </span>
        </div>
      )}
    </div>
  )
}
