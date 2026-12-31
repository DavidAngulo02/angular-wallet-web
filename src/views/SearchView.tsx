import { useMemo, useState } from 'react'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import type { WalletController } from '../hooks/useWallet'
import type { PaymentMethod, SearchFilter, SortOption, WalletModule } from '../types/wallet'
import { PAYMENT_METHOD_LABELS, WALLET_MODULE_META } from '../core/config'
import { buildUnifiedEntries, filterEntries } from '../core/analytics'
import { formatDateTime, formatMoney, fromDateInputValue, parseMoneyInput } from '../core/format'
import { EmptyState, GlassCard, ScreenHeader } from '../components/ui'

export function SearchView({
  wallet,
  onBack,
}: {
  wallet: WalletController
  onBack: () => void
}) {
  const { data } = wallet
  const masked = data.settings.privacyMasked
  const [showFilters, setShowFilters] = useState(false)
  const [query, setQuery] = useState('')
  const [mod, setMod] = useState<WalletModule | ''>('')
  const [method, setMethod] = useState<PaymentMethod | ''>('')
  const [startStr, setStartStr] = useState('')
  const [endStr, setEndStr] = useState('')
  const [minStr, setMinStr] = useState('')
  const [maxStr, setMaxStr] = useState('')
  const [sort, setSort] = useState<SortOption>('FECHA_DESC')

  const clearFilters = () => {
    setMod('')
    setMethod('')
    setStartStr('')
    setEndStr('')
    setMinStr('')
    setMaxStr('')
    setSort('FECHA_DESC')
  }

  const activeFilterCount = useMemo(() => {
    let count = 0
    if (mod) count++
    if (method) count++
    if (startStr) count++
    if (endStr) count++
    if (minStr) count++
    if (maxStr) count++
    if (sort !== 'FECHA_DESC') count++
    return count
  }, [mod, method, startStr, endStr, minStr, maxStr, sort])

  const allEntries = useMemo(() => buildUnifiedEntries(data), [data])
  const results = useMemo(() => {
    const f: SearchFilter = {
      query,
      module: mod || null,
      paymentMethod: method || null,
      startMs: fromDateInputValue(startStr, false),
      endMs: fromDateInputValue(endStr, true),
      minAmount: parseMoneyInput(minStr),
      maxAmount: parseMoneyInput(maxStr),
      personOrPile: null,
      sort,
    }
    return filterEntries(allEntries, f)
  }, [allEntries, query, mod, method, startStr, endStr, minStr, maxStr, sort])

  return (
    <div className="space-y-4 pb-28">
      <ScreenHeader
        title="Búsqueda"
        subtitle={`${results.length} resultado(s)`}
        onBack={onBack}
        right={
          <button
            type="button"
            onClick={() => setShowFilters((s) => !s)}
            className="relative w-10 h-10 rounded-2xl bg-[#151c3d] border border-white/10 flex items-center justify-center text-[#7281ff] active:scale-95 transition"
            aria-label={activeFilterCount > 0 ? `Filtros (${activeFilterCount} activos)` : 'Filtros'}
            aria-expanded={showFilters}
          >
            <SlidersHorizontal className="w-4 h-4" />
            {activeFilterCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#5362ff] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                {activeFilterCount}
              </span>
            )}
          </button>
        }
      />

      <div className="relative">
        <Search className="w-4 h-4 text-[#6b769e] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Buscar en movimientos"
          placeholder="Buscar comercio, medicina, montón, nota..."
          className="w-full h-[44px] rounded-2xl bg-[#10152f] border border-white/15 pl-10 pr-10 py-2.5 text-sm text-white placeholder:text-[#6b769e] outline-none focus:border-[#7281ff]"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Limpiar búsqueda"
            className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 text-[#a7b1d6] hover:text-white flex items-center justify-center transition"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {showFilters && (
        <GlassCard className="space-y-2.5">
          <div className="flex items-center justify-between pb-0.5">
            <span className="text-xs font-semibold text-[#a7b1d6]">Filtros avanzados</span>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs text-[#fb7185] hover:underline font-medium"
              >
                Limpiar filtros
              </button>
            )}
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2">
            <select
              value={mod}
              onChange={(e) => setMod(e.target.value as WalletModule | '')}
              aria-label="Filtrar por módulo"
              className="h-[44px] min-w-0 max-w-full rounded-xl bg-[#0c1128] border border-white/15 px-2.5 py-2 text-xs text-white outline-none focus:border-[#7281ff]"
            >
              <option value="">Todos los módulos</option>
              {(Object.keys(WALLET_MODULE_META) as WalletModule[]).map((m) => (
                <option key={m} value={m}>{WALLET_MODULE_META[m].label}</option>
              ))}
            </select>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value as PaymentMethod | '')}
              aria-label="Filtrar por método de pago"
              className="h-[44px] min-w-0 max-w-full rounded-xl bg-[#0c1128] border border-white/15 px-2.5 py-2 text-xs text-white outline-none focus:border-[#7281ff]"
            >
              <option value="">Todos los métodos</option>
              {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((m) => (
                <option key={m} value={m}>{PAYMENT_METHOD_LABELS[m]}</option>
              ))}
            </select>
            <input
              type="date"
              value={startStr}
              onChange={(e) => setStartStr(e.target.value)}
              aria-label="Fecha inicio"
              className="h-[44px] min-w-0 max-w-full appearance-none rounded-xl bg-[#0c1128] border border-white/15 px-2.5 py-2 text-xs text-white outline-none focus:border-[#7281ff]"
            />
            <input
              type="date"
              value={endStr}
              onChange={(e) => setEndStr(e.target.value)}
              aria-label="Fecha fin"
              className="h-[44px] min-w-0 max-w-full appearance-none rounded-xl bg-[#0c1128] border border-white/15 px-2.5 py-2 text-xs text-white outline-none focus:border-[#7281ff]"
            />
            <input
              type="text"
              inputMode="decimal"
              value={minStr}
              onChange={(e) => setMinStr(e.target.value)}
              placeholder="Monto mín $"
              aria-label="Monto mínimo"
              className="h-[44px] min-w-0 max-w-full rounded-xl bg-[#0c1128] border border-white/15 px-2.5 py-2 text-xs text-white tabular-nums outline-none focus:border-[#7281ff]"
            />
            <input
              type="text"
              inputMode="decimal"
              value={maxStr}
              onChange={(e) => setMaxStr(e.target.value)}
              placeholder="Monto máx $"
              aria-label="Monto máximo"
              className="h-[44px] min-w-0 max-w-full rounded-xl bg-[#0c1128] border border-white/15 px-2.5 py-2 text-xs text-white tabular-nums outline-none focus:border-[#7281ff]"
            />
          </div>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortOption)}
            aria-label="Ordenar resultados"
            className="w-full h-[44px] rounded-xl bg-[#0c1128] border border-white/15 px-2.5 py-2 text-xs text-white outline-none focus:border-[#7281ff]"
          >
            <option value="FECHA_DESC">Más reciente</option>
            <option value="FECHA_ASC">Más antiguo</option>
            <option value="MONTO_DESC">Mayor monto</option>
            <option value="MONTO_ASC">Menor monto</option>
          </select>
        </GlassCard>
      )}

      {results.length === 0 ? (
        <EmptyState
          icon={<Search className="w-6 h-6" />}
          title="Sin coincidencias"
          description="Prueba otro término o limpia los filtros de fecha y monto."
          action={
            (query || activeFilterCount > 0) ? (
              <button
                type="button"
                onClick={() => {
                  setQuery('')
                  clearFilters()
                }}
                className="px-4 py-2 rounded-2xl bg-[#192249] text-xs font-semibold text-[#f7f8ff] hover:bg-[#232f62] transition"
              >
                Limpiar búsqueda y filtros
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-2">
          {results.map((e) => (
            <GlassCard key={e.uid} className="py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-2.5 h-8 rounded-full shrink-0" style={{ backgroundColor: e.accentColor }} />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#f7f8ff] truncate">{e.title}</p>
                  <p className="text-[11px] text-[#a7b1d6] truncate">
                    {formatDateTime(e.timestamp)} · {e.subCategory} · {e.subtitle}
                  </p>
                </div>
              </div>
              <span className={`text-sm font-bold tabular-nums shrink-0 ${e.isIncome ? 'text-[#4ade80]' : 'text-[#f7f8ff]'}`}>
                {e.isIncome ? '+' : '-'}{formatMoney(e.amount, masked)}
              </span>
            </GlassCard>
          ))}
        </div>
      )}
    </div>
  )
}
