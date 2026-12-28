import { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  MessageCircle,
  Moon,
  PackageCheck,
  Pencil,
  Plus,
  SkipForward,
  Sun,
  Sunrise,
  Sunset,
  Trash2,
} from 'lucide-react';
import { BrandMark, MedThumbnail } from './BrandMark';
import { formatTime12h, getLocalDateKey, getTimeBucket } from '../utils/date';
import { getUnitLabel, isLowStock } from '../utils/stock';
import { buildRefillMessage, buildWhatsAppUrl } from '../utils/whatsapp';
import { buildRefillIcs, downloadIcsFile } from '../utils/ics';

const BUCKET_ORDER = ['morning', 'afternoon', 'evening', 'night'];

const BUCKET_META = {
  morning: { icon: Sunrise, color: 'text-amber-600' },
  afternoon: { icon: Sun, color: 'text-orange-500' },
  evening: { icon: Sunset, color: 'text-rose-500' },
  night: { icon: Moon, color: 'text-slate-600' },
};

export function TodayScreen({
  medicines,
  logs,
  settings,
  t,
  onTake,
  onSkip,
  onOpenAlarm,
  onOpenAdd,
  onEdit,
  onDelete,
}) {
  const [refillOpen, setRefillOpen] = useState(false);
  const todayKey = getLocalDateKey();

  const activeScheduled = medicines.filter((m) => m.active && !m.isPRN && m.times?.length > 0);
  const activePrn = medicines.filter((m) => m.active && m.isPRN);
  const lowStockMeds = medicines.filter((m) => isLowStock(m));

  const todayLogs = logs.filter((l) => l.date === todayKey);
  const logMap = new Map();
  for (const l of todayLogs) {
    if (l.slotTime !== 'prn') {
      logMap.set(`${l.medicineId}__${l.slotTime}`, l);
    }
  }

  let totalScheduled = 0;
  let takenScheduled = 0;
  let pendingScheduled = 0;
  const buckets = { morning: [], afternoon: [], evening: [], night: [] };

  for (const med of activeScheduled) {
    for (const slot of med.times) {
      totalScheduled += 1;
      const log = logMap.get(`${med.id}__${slot}`);
      if (log?.status === 'taken') takenScheduled += 1;
      if (!log) pendingScheduled += 1;
      const bucket = getTimeBucket(slot);
      buckets[bucket].push({ med, slot, log });
    }
  }

  for (const key of BUCKET_ORDER) {
    buckets[key].sort((a, b) => a.slot.localeCompare(b.slot) || a.med.name.localeCompare(b.med.name));
  }

  const pct = totalScheduled > 0 ? Math.round((takenScheduled / totalScheduled) * 100) : 0;
  const ringR = 24;
  const ringCirc = 2 * Math.PI * ringR;
  const ringOffset = ringCirc - (pct / 100) * ringCirc;

  const formattedDate = new Date().toLocaleDateString(
    settings.language === 'hi' ? 'hi-IN' : 'en-IN',
    { weekday: 'short', day: 'numeric', month: 'short' }
  );

  const bucketLabels = {
    morning: t.bucketMorning,
    afternoon: t.bucketAfternoon,
    evening: t.bucketEvening,
    night: t.bucketNight,
  };

  const mealText = (m) => {
    if (m === 'before') return t.beforeFood;
    if (m === 'after') return t.afterFood;
    return t.anytime;
  };

  const handleWaRefill = () => {
    const msg = buildRefillMessage(lowStockMeds, t);
    window.open(buildWhatsAppUrl(settings.caregiverPhone, msg), '_blank', 'noopener,noreferrer');
  };

  const handleRemindTomorrow = () => {
    const ics = buildRefillIcs(lowStockMeds);
    downloadIcsFile(ics, 'dosebell-refill-tomorrow.ics');
  };

  return (
    <div className="space-y-4">
      {totalScheduled > 0 && (
        <section className="clay-card p-4 flex items-center gap-4">
          <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
            <svg className="w-16 h-16 -rotate-90" viewBox="0 0 60 60">
              <circle
                cx="30"
                cy="30"
                r={ringR}
                fill="none"
                stroke="#E2E8F0"
                strokeWidth="6"
              />
              <circle
                cx="30"
                cy="30"
                r={ringR}
                fill="none"
                stroke={pct === 100 ? '#10B981' : '#0D9488'}
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={ringCirc}
                strokeDashoffset={ringOffset}
                className="transition-all duration-500"
              />
            </svg>
            <span className="absolute text-xs font-bold tabular-nums text-slate-900">
              {pct}%
            </span>
          </div>

          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {formattedDate}
            </p>
            <p className="text-base font-bold text-slate-900 mt-0.5 tabular-nums">
              {takenScheduled} / {totalScheduled} {t.dosesTaken}
            </p>
            <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
              {pendingScheduled === 0 ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" />
                  <span className="text-[#065F46] font-medium">{t.allDoneToday}</span>
                </>
              ) : (
                <span className="tabular-nums">
                  {pendingScheduled} {t.remainingToday}
                </span>
              )}
            </p>
          </div>
        </section>
      )}

      {lowStockMeds.length > 0 && (
        <section className="rounded-3xl bg-amber-50/90 border border-amber-200 p-4 shadow-sm">
          <button
            type="button"
            onClick={() => setRefillOpen((v) => !v)}
            className="w-full flex items-center justify-between gap-2 text-left min-h-[44px]"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-amber-100 text-[#D97706] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <p className="font-bold text-amber-950 text-sm">{t.refillNeeded}</p>
                <p className="text-xs text-amber-800 tabular-nums">
                  {lowStockMeds.length} {t.refillCount}
                </p>
              </div>
            </div>
            {refillOpen ? (
              <ChevronUp className="w-5 h-5 text-amber-700" />
            ) : (
              <ChevronDown className="w-5 h-5 text-amber-700" />
            )}
          </button>

          {refillOpen && (
            <div className="mt-3 pt-3 border-t border-amber-200/70 space-y-3">
              <ul className="space-y-1.5 text-sm text-amber-950">
                {lowStockMeds.map((m) => (
                  <li key={m.id} className="flex justify-between">
                    <span className="font-medium">{m.name}</span>
                    <span className="tabular-nums font-semibold text-amber-800">
                      {m.remainingUnits} {getUnitLabel(m.form, t)} {t.left}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleWaRefill}
                  className="flex-1 min-h-[44px] px-3 py-2 rounded-2xl bg-[#0D9488] text-white text-sm font-semibold flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform"
                >
                  <MessageCircle className="w-4 h-4" />
                  {t.waRefill}
                </button>
                <button
                  type="button"
                  onClick={handleRemindTomorrow}
                  className="flex-1 min-h-[44px] px-3 py-2 rounded-2xl bg-white text-amber-900 border border-amber-300 text-sm font-semibold flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform"
                >
                  <Bell className="w-4 h-4" />
                  {t.remindTomorrow}
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {totalScheduled === 0 && activePrn.length === 0 ? (
        <div className="clay-card p-7 text-center space-y-5 mt-2">
          <div className="flex justify-center">
            <BrandMark className="w-16 h-16 shadow-md rounded-2xl" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-bold text-slate-900">{t.emptyTitle}</h2>
            <p className="text-sm text-slate-500 leading-relaxed max-w-xs mx-auto">
              {t.emptySubtitle}
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F2F6F5] text-xs font-semibold text-slate-700">
              <Bell className="w-3.5 h-3.5 text-[#0D9488]" />
              {t.tipReminders}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F2F6F5] text-xs font-semibold text-slate-700">
              <PackageCheck className="w-3.5 h-3.5 text-[#0D9488]" />
              {t.tipStock}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F2F6F5] text-xs font-semibold text-slate-700">
              <MessageCircle className="w-3.5 h-3.5 text-[#0D9488]" />
              {t.tipWhatsapp}
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenAdd}
            className="w-full min-h-[52px] px-5 py-3 rounded-2xl bg-[#0D9488] text-white font-bold text-base inline-flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-transform"
          >
            <Plus className="w-5 h-5" />
            {t.addFirstMed}
          </button>
        </div>
      ) : (
        <>
          {BUCKET_ORDER.map((bucketKey) => {
            const items = buckets[bucketKey];
            if (items.length === 0) return null;
            const BucketIcon = BUCKET_META[bucketKey].icon;
            const iconColor = BUCKET_META[bucketKey].color;
            return (
              <section key={bucketKey} className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <BucketIcon className={`w-4 h-4 ${iconColor}`} />
                    {bucketLabels[bucketKey]}
                  </h2>
                  <span className="text-xs font-semibold text-slate-400 tabular-nums">
                    {items.filter((i) => i.log?.status === 'taken').length}/{items.length}
                  </span>
                </div>
                {items.map(({ med, slot, log }) => {
                  const isTaken = log?.status === 'taken';
                  const isSkipped = log?.status === 'skipped';
                  const low = isLowStock(med);
                  const btnHeight = settings.elderMode ? 'min-h-[52px]' : 'min-h-[48px]';
                  return (
                    <div
                      key={`${med.id}-${slot}`}
                      className={`clay-card p-4 space-y-3 transition-opacity ${
                        isTaken ? 'bg-emerald-50/30' : ''
                      }`}
                    >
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
                            <div className="flex items-center gap-1 shrink-0">
                              <span className="text-xs font-bold tabular-nums px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                                {formatTime12h(slot)}
                              </span>
                              <button
                                type="button"
                                onClick={() => onEdit(med)}
                                className="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center active:scale-95 transition-transform"
                                aria-label={t.edit}
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDelete(med)}
                                className="w-9 h-9 rounded-xl bg-rose-50 text-[#E11D48] flex items-center justify-center active:scale-95 transition-transform"
                                aria-label={t.delete}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                            <span className="text-xs font-medium text-slate-600 tabular-nums">
                              {med.dosePerIntake} {getUnitLabel(med.form, t)}
                              {med.strength ? ` · ${med.strength}` : ''}
                            </span>
                            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-teal-50 text-[#0D9488]">
                              {mealText(med.mealTiming)}
                            </span>
                            {low && (
                              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-[#D97706]">
                                {t.lowStockBadge}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={Boolean(log)}
                          onClick={() => onTake(med, slot)}
                          className={`flex-1 ${btnHeight} px-4 rounded-2xl font-semibold text-sm flex items-center justify-center gap-1.5 transition-all ${
                            isTaken
                              ? 'bg-[#10B981]/15 text-[#065F46]'
                              : isSkipped
                              ? 'bg-slate-100 text-slate-400'
                              : 'bg-[#0D9488] text-white active:scale-[0.98]'
                          }`}
                        >
                          <Check className="w-4 h-4" />
                          {isTaken ? t.taken : isSkipped ? t.skipped : t.take}
                        </button>

                        {!log && (
                          <button
                            type="button"
                            onClick={() => onSkip(med, slot)}
                            className={`${btnHeight} px-3.5 rounded-2xl bg-slate-100 text-slate-700 font-medium text-sm flex items-center gap-1 active:scale-[0.98] transition-transform`}
                            aria-label={t.skip}
                          >
                            <SkipForward className="w-4 h-4" />
                            <span>{t.skip}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onOpenAlarm([med], slot)}
                          className={`${btnHeight} w-12 rounded-2xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0 active:scale-[0.98] transition-transform`}
                          aria-label={t.alarmGuideTitle}
                        >
                          <Bell className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </section>
            );
          })}

          {activePrn.length > 0 && (
            <section className="space-y-2.5 pt-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 px-1">
                {t.bucketPrn}
              </h2>
              {activePrn.map((med) => (
                <div key={med.id} className="clay-card p-4 flex items-center gap-3">
                  <MedThumbnail photoId={med.photoId} form={med.form} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: med.colorTag || '#0D9488' }}
                      />
                      <h3 className="font-bold text-slate-900 truncate">{med.name}</h3>
                    </div>
                    <p className="text-sm text-slate-600 tabular-nums mt-0.5">
                      {med.dosePerIntake} {getUnitLabel(med.form, t)} · {med.remainingUnits} {t.left}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onEdit(med)}
                      className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center"
                      aria-label={t.edit}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(med)}
                      className="w-10 h-10 rounded-xl bg-rose-50 text-[#E11D48] flex items-center justify-center"
                      aria-label={t.delete}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onTake(med, 'prn')}
                      className="min-h-[48px] px-4 rounded-2xl bg-[#0D9488] text-white font-semibold text-sm flex items-center gap-1.5 active:scale-[0.98] transition-transform"
                    >
                      <Check className="w-4 h-4" />
                      {t.take}
                    </button>
                  </div>
                </div>
              ))}
            </section>
          )}
        </>
      )}
    </div>
  );
}
