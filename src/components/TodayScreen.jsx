import { useState } from 'react';
import { Bell, Check, ChevronDown, ChevronUp, MessageCircle, Plus, SkipForward, AlertTriangle } from 'lucide-react';
import { MedThumbnail } from './BrandMark';
import { formatTime12h, getLocalDateKey, getTimeBucket } from '../utils/date';
import { getUnitLabel, isLowStock } from '../utils/stock';
import { buildRefillMessage, buildWhatsAppUrl } from '../utils/whatsapp';
import { buildRefillIcs, downloadIcsFile } from '../utils/ics';

const BUCKET_ORDER = ['morning', 'afternoon', 'evening', 'night'];

export function TodayScreen({
  medicines,
  logs,
  settings,
  t,
  onTake,
  onSkip,
  onOpenAlarm,
  onOpenAdd,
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
  const buckets = { morning: [], afternoon: [], evening: [], night: [] };

  for (const med of activeScheduled) {
    for (const slot of med.times) {
      totalScheduled += 1;
      const log = logMap.get(`${med.id}__${slot}`);
      if (log?.status === 'taken') takenScheduled += 1;
      const bucket = getTimeBucket(slot);
      buckets[bucket].push({ med, slot, log });
    }
  }

  for (const key of BUCKET_ORDER) {
    buckets[key].sort((a, b) => a.slot.localeCompare(b.slot) || a.med.name.localeCompare(b.med.name));
  }

  const pct = totalScheduled > 0 ? Math.round((takenScheduled / totalScheduled) * 100) : 0;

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
      <section className="clay-card p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-semibold text-slate-700">{t.todayProgress}</span>
          <span className="text-sm font-bold tabular-nums text-[#0D9488]">
            {takenScheduled}/{totalScheduled} ({pct}%)
          </span>
        </div>
        <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-[#0D9488] transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </section>

      {lowStockMeds.length > 0 && (
        <section className="rounded-3xl bg-amber-50 border border-amber-200/80 p-4">
          <button
            type="button"
            onClick={() => setRefillOpen((v) => !v)}
            className="w-full flex items-center justify-between gap-2 text-left min-h-[44px]"
          >
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-5 h-5 text-[#D97706] shrink-0" />
              <div>
                <p className="font-semibold text-amber-950 text-sm">{t.refillNeeded}</p>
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
              <ul className="space-y-1 text-sm text-amber-950">
                {lowStockMeds.map((m) => (
                  <li key={m.id} className="flex justify-between">
                    <span className="font-medium">{m.name}</span>
                    <span className="tabular-nums text-amber-800">
                      {m.remainingUnits} {getUnitLabel(m.form, t)} {t.left}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleWaRefill}
                  className="flex-1 min-h-[44px] px-3 py-2 rounded-2xl bg-[#0D9488] text-white text-sm font-semibold flex items-center justify-center gap-1.5"
                >
                  <MessageCircle className="w-4 h-4" />
                  {t.waRefill}
                </button>
                <button
                  type="button"
                  onClick={handleRemindTomorrow}
                  className="flex-1 min-h-[44px] px-3 py-2 rounded-2xl bg-white text-amber-900 border border-amber-300 text-sm font-semibold flex items-center justify-center gap-1.5"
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
        <div className="clay-card p-8 text-center space-y-4">
          <p className="text-slate-600">{t.noScheduledToday}</p>
          <button
            type="button"
            onClick={onOpenAdd}
            className="min-h-[48px] px-5 py-3 rounded-2xl bg-[#0D9488] text-white font-semibold inline-flex items-center gap-2"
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
            return (
              <section key={bucketKey} className="space-y-2.5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 px-1">
                  {bucketLabels[bucketKey]}
                </h2>
                {items.map(({ med, slot, log }) => {
                  const isTaken = log?.status === 'taken';
                  const isSkipped = log?.status === 'skipped';
                  const btnHeight = settings.elderMode ? 'min-h-[52px]' : 'min-h-[48px]';
                  return (
                    <div key={`${med.id}-${slot}`} className="clay-card p-4 space-y-3">
                      <div className="flex items-start gap-3">
                        <MedThumbnail photoId={med.photoId} form={med.form} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="font-bold text-slate-900 truncate">{med.name}</h3>
                            <span className="text-xs font-semibold tabular-nums px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 shrink-0">
                              {formatTime12h(slot)}
                            </span>
                          </div>
                          <p className="text-sm text-slate-600 mt-0.5 tabular-nums">
                            {med.dosePerIntake} {getUnitLabel(med.form, t)} · {mealText(med.mealTiming)}
                            {med.strength ? ` · ${med.strength}` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={Boolean(log)}
                          onClick={() => onTake(med, slot)}
                          className={`flex-1 ${btnHeight} px-4 rounded-2xl font-semibold text-sm flex items-center justify-center gap-1.5 transition-colors ${
                            isTaken
                              ? 'bg-[#10B981]/15 text-[#065F46]'
                              : isSkipped
                              ? 'bg-slate-100 text-slate-400'
                              : 'bg-[#0D9488] text-white active:bg-[#0F766E]'
                          }`}
                        >
                          <Check className="w-4 h-4" />
                          {isTaken ? t.taken : t.take}
                        </button>

                        {!log && (
                          <button
                            type="button"
                            onClick={() => onSkip(med, slot)}
                            className={`${btnHeight} px-3.5 rounded-2xl bg-slate-100 text-slate-700 font-medium text-sm flex items-center gap-1`}
                            aria-label={t.skip}
                          >
                            <SkipForward className="w-4 h-4" />
                            <span>{t.skip}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onOpenAlarm([med], slot)}
                          className={`${btnHeight} w-12 rounded-2xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0`}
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
                    <h3 className="font-bold text-slate-900 truncate">{med.name}</h3>
                    <p className="text-sm text-slate-600 tabular-nums">
                      {med.dosePerIntake} {getUnitLabel(med.form, t)} · {med.remainingUnits} {t.left}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onTake(med, 'prn')}
                    className="min-h-[48px] px-4 rounded-2xl bg-[#0D9488] text-white font-semibold text-sm flex items-center gap-1.5 shrink-0"
                  >
                    <Check className="w-4 h-4" />
                    {t.take}
                  </button>
                </div>
              ))}
            </section>
          )}
        </>
      )}
    </div>
  );
}
