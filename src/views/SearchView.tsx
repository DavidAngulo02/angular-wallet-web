import { useMemo, useState } from 'react'
import { Search, SlidersHorizontal } from 'lucide-react'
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
            className="w-10 h-10 rounded-2xl bg-[#151c3d] border border-white/10 flex items-center justify-center text-[#7281ff]"
            aria-label="Filtros"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        }
      />

      <div className="relative">
        <Search className="w-4 h-4 text-[#6b769e] absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar comercio, medicina, montón, nota..."
          className="w-full rounded-2xl bg-[#10152f] border border-white/15 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-[#6b769e] outline-none focus:border-[#7281ff]"
        />
      </div>

      {showFilters && (
        <GlassCard className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <select value={mod} onChange={(e) => setMod(e.target.value as WalletModule | '')} className="rounded-xl bg-[#0c1128] border border-white/15 px-2.5 py-2 text-xs text-white">
              <option value="">Todos los módulos</option>
              {(Object.keys(WALLET_MODULE_META) as WalletModule[]).map((m) => (
                <option key={m} value={m}>{WALLET_MODULE_META[m].label}</option>
              ))}
            </select>
            <select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod | '')} className="rounded-xl bg-[#0c1128] border border-white/15 px-2.5 py-2 text-xs text-white">
              <option value="">Todos los métodos</option>
              {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((m) => (
                <option key={m} value={m}>{PAYMENT_METHOD_LABELS[m]}</option>
              ))}
            </select>
            <input type="date" value={startStr} onChange={(e) => setStartStr(e.target.value)} className="rounded-xl bg-[#0c1128] border border-white/15 px-2.5 py-2 text-xs text-white" />
            <input type="date" value={endStr} onChange={(e) => setEndStr(e.target.value)} className="rounded-xl bg-[#0c1128] border border-white/15 px-2.5 py-2 text-xs text-white" />
            <input type="text" inputMode="decimal" value={minStr} onChange={(e) => setMinStr(e.target.value)} placeholder="Monto mín $" className="rounded-xl bg-[#0c1128] border border-white/15 px-2.5 py-2 text-xs text-white tabular-nums" />
            <input type="text" inputMode="decimal" value={maxStr} onChange={(e) => setMaxStr(e.target.value)} placeholder="Monto máx $" className="rounded-xl bg-[#0c1128] border border-white/15 px-2.5 py-2 text-xs text-white tabular-nums" />
          </div>
          <select value={sort} onChange={(e) => setSort(e.target.value as SortOption)} className="w-full rounded-xl bg-[#0c1128] border border-white/15 px-2.5 py-2 text-xs text-white">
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
