import { useState } from 'react';
import { Search, Plus, Pause, Play, Pencil, Trash2, PackagePlus } from 'lucide-react';
import { MedThumbnail } from './BrandMark';
import { getDaysLeft, getExpiryStatus, getUnitLabel, isLowStock } from '../utils/stock';

export function StockScreen({
  medicines,
  t,
  onRestock,
  onToggleActive,
  onEdit,
  onDelete,
  onOpenAdd,
}) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [restockTarget, setRestockTarget] = useState(null);
  const [customQty, setCustomQty] = useState('');
  const [newExpiry, setNewExpiry] = useState('');

  const lowCount = medicines.filter((m) => isLowStock(m)).length;
  const expCount = medicines.filter((m) => {
    const exp = getExpiryStatus(m);
    return exp === 'expired' || exp === 'soon';
  }).length;

  const filtered = medicines.filter((m) => {
    const matchesQuery = m.name.toLowerCase().includes(query.trim().toLowerCase());
    if (!matchesQuery) return false;
    if (filter === 'low') return isLowStock(m);
    if (filter === 'expiring') {
      const exp = getExpiryStatus(m);
      return exp === 'expired' || exp === 'soon';
    }
    return true;
  });

  const handleApplyRestock = (med) => {
    const qty = Number(customQty);
    if (qty > 0) {
      onRestock(med.id, qty, newExpiry.trim() || null);
      setRestockTarget(null);
      setCustomQty('');
      setNewExpiry('');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full min-h-[48px] pl-10 pr-4 rounded-2xl bg-white border border-slate-200/80 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D9488]/30"
          />
        </div>
        <button
          type="button"
          onClick={onOpenAdd}
          className="min-h-[48px] px-4 rounded-2xl bg-[#0D9488] text-white font-semibold text-sm flex items-center gap-1.5 shrink-0 active:scale-[0.98] transition-transform"
        >
          <Plus className="w-4 h-4" />
          <span>{t.addFirstMed}</span>
        </button>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {[
          { id: 'all', label: `${t.filterAll} (${medicines.length})` },
          { id: 'low', label: `${t.filterLow} (${lowCount})` },
          { id: 'expiring', label: `${t.filterExpiring} (${expCount})` },
        ].map((pill) => (
          <button
            key={pill.id}
            type="button"
            onClick={() => setFilter(pill.id)}
            className={`min-h-[40px] px-4 rounded-full text-sm font-semibold tabular-nums whitespace-nowrap transition-colors ${
              filter === pill.id
                ? 'bg-[#0D9488] text-white shadow-sm'
                : 'bg-white text-slate-600 border border-slate-200/80'
            }`}
          >
            {pill.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="clay-card p-8 text-center text-slate-500 text-sm">{t.noStockMatch}</div>
      ) : (
        <div className="space-y-3">
          {filtered.map((med) => {
            const low = isLowStock(med);
            const expStatus = getExpiryStatus(med);
            const days = getDaysLeft(med);
            const totalStrip = Math.max(med.stripSize || 10, med.remainingUnits || 1);
            const segments = 10;
            const filledSegments = Math.min(
              segments,
              Math.max(0, Math.round((med.remainingUnits / totalStrip) * segments))
            );

            return (
              <div key={med.id} className={`clay-card p-4 space-y-3 ${!med.active ? 'opacity-70' : ''}`}>
                <div className="flex items-start gap-3">
                  <MedThumbnail photoId={med.photoId} form={med.form} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: med.colorTag || '#0D9488' }}
                        />
                        <h3 className="font-bold text-slate-900 truncate">{med.name}</h3>
                      </div>
                      {!med.active && (
                        <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 shrink-0">
                          {t.pausedLabel}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-600 tabular-nums mt-0.5">
                      <span className="font-semibold text-slate-800">{med.remainingUnits}</span>{' '}
                      {getUnitLabel(med.form, t)} {t.left}
                      {days !== null && ` · ~${days} ${days === 1 ? t.dayLeft : t.daysLeft}`}
                      {med.isPRN && ` · ${t.prnLabel}`}
                    </p>
                  </div>
                </div>

                {/* Segmented blister-strip visual bar */}
                <div className="grid grid-cols-10 gap-1">
                  {Array.from({ length: segments }).map((_, idx) => (
                    <div
                      key={idx}
                      className={`h-2.5 rounded-full transition-colors ${
                        idx < filledSegments
                          ? low
                            ? 'bg-[#D97706]'
                            : 'bg-[#10B981]'
                          : 'bg-slate-100'
                      }`}
                    />
                  ))}
                </div>

                {(expStatus || med.expiryDate) && (
                  <div className="flex flex-wrap items-center gap-2">
                    {expStatus === 'expired' && (
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-rose-100 text-[#E11D48]">
                        {t.expiredBadge} ({med.expiryDate})
                      </span>
                    )}
                    {expStatus === 'soon' && (
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-100 text-[#D97706]">
                        {t.expiringSoonBadge} ({med.expiryDate})
                      </span>
                    )}
                    {expStatus === 'ok' && med.expiryDate && (
                      <span className="text-xs text-slate-500 tabular-nums">{med.expiryDate}</span>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onRestock(med.id, med.stripSize || 10)}
                    className="min-h-[44px] px-3.5 rounded-2xl bg-[#0D9488]/10 text-[#0D9488] font-semibold text-sm flex items-center gap-1.5 active:scale-[0.98] transition-transform"
                  >
                    <PackagePlus className="w-4 h-4" />
                    {t.restockStrip} ({med.stripSize || 10})
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setRestockTarget(restockTarget === med.id ? null : med.id)
                    }
                    className="min-h-[44px] px-3 rounded-2xl bg-slate-100 text-slate-700 font-medium text-sm"
                  >
                    {t.restockCustom}
                  </button>
                  <div className="ml-auto flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onToggleActive(med.id)}
                      className="min-h-[44px] w-11 rounded-2xl bg-slate-100 text-slate-600 flex items-center justify-center"
                      aria-label={med.active ? t.pause : t.resume}
                    >
                      {med.active ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => onEdit(med)}
                      className="min-h-[44px] w-11 rounded-2xl bg-slate-100 text-slate-600 flex items-center justify-center"
                      aria-label={t.edit}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(med.id)}
                      className="min-h-[44px] w-11 rounded-2xl bg-rose-50 text-[#E11D48] flex items-center justify-center"
                      aria-label={t.delete}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {restockTarget === med.id && (
                  <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2">
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={customQty}
                      onChange={(e) => setCustomQty(e.target.value)}
                      placeholder="Qty"
                      className="w-24 min-h-[44px] px-3 rounded-xl border border-slate-200 text-sm tabular-nums"
                    />
                    <input
                      type="month"
                      value={newExpiry}
                      onChange={(e) => setNewExpiry(e.target.value)}
                      placeholder={t.newExpiryOptional}
                      className="flex-1 min-w-[140px] min-h-[44px] px-3 rounded-xl border border-slate-200 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => handleApplyRestock(med)}
                      className="min-h-[44px] px-4 rounded-xl bg-[#0D9488] text-white font-semibold text-sm"
                    >
                      {t.restockApply}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
