import { Check, MessageCircle, SkipForward } from 'lucide-react';
import { formatTime12h, getLocalDateKey, getLocalMonthDays } from '../utils/date';
import { buildDailySummaryMessage, buildWhatsAppUrl } from '../utils/whatsapp';

export function HistoryScreen({ medicines, logs, settings, t }) {
  const days = getLocalMonthDays(14);
  const activeScheduledCount = medicines
    .filter((m) => m.active && !m.isPRN)
    .reduce((sum, m) => sum + (m.times?.length || 0), 0);

  const logsByDate = new Map();
  for (const log of logs) {
    if (!logsByDate.has(log.date)) logsByDate.set(log.date, []);
    logsByDate.get(log.date).push(log);
  }

  const last7 = days.slice(-7);
  let weekTaken = 0;
  const weekExpected = activeScheduledCount * 7;
  for (const d of last7) {
    const dayLogs = logsByDate.get(d.dateKey) || [];
    weekTaken += dayLogs.filter((l) => l.status === 'taken' && l.slotTime !== 'prn').length;
  }
  const weeklyPct = weekExpected > 0 ? Math.min(100, Math.round((weekTaken / weekExpected) * 100)) : 0;

  const todayKey = getLocalDateKey();
  const todayTaken = (logsByDate.get(todayKey) || []).filter(
    (l) => l.status === 'taken' && l.slotTime !== 'prn'
  ).length;

  const handleShareToday = () => {
    const msg = buildDailySummaryMessage(todayTaken, activeScheduledCount, todayKey, t);
    window.open(buildWhatsAppUrl(settings.caregiverPhone, msg), '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-4">
      <section className="clay-card p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-slate-900">{t.historyTitle}</h2>
          <span className="text-xs font-bold px-3 py-1 rounded-full bg-teal-50 text-[#0D9488] tabular-nums">
            {t.weeklyAdherence}: {weeklyPct}%
          </span>
        </div>

        <div className="grid grid-cols-7 gap-2">
          {days.map((d) => {
            const dayLogs = logsByDate.get(d.dateKey) || [];
            const taken = dayLogs.filter((l) => l.status === 'taken' && l.slotTime !== 'prn').length;
            let dotClass = 'bg-slate-100 text-slate-500';
            if (activeScheduledCount > 0 && taken >= activeScheduledCount) {
              dotClass = 'bg-[#10B981] text-white shadow-sm';
            } else if (taken > 0) {
              dotClass = 'bg-[#D97706] text-white shadow-sm';
            }
            const isToday = d.dateKey === todayKey;
            return (
              <div key={d.dateKey} className="flex flex-col items-center gap-1">
                <span className="text-[11px] font-medium text-slate-400">{d.weekdayShort}</span>
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold tabular-nums ${dotClass} ${
                    isToday ? 'ring-2 ring-[#0D9488] ring-offset-2' : ''
                  }`}
                >
                  {d.dayNum}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-center gap-4 text-[11px] font-medium text-slate-500 pt-1">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]" />
            {t.legendAll}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#D97706]" />
            {t.legendPartial}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-200" />
            {t.legendNone}
          </span>
        </div>

        <button
          type="button"
          onClick={handleShareToday}
          className="w-full min-h-[48px] rounded-2xl bg-[#0D9488] text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
        >
          <MessageCircle className="w-4 h-4" />
          {t.shareDailyWa}
        </button>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 px-1">
          {t.recentLog}
        </h2>
        {logs.length === 0 ? (
          <div className="clay-card p-6 text-center text-sm text-slate-500">{t.noLogsYet}</div>
        ) : (
          <div className="space-y-2">
            {logs.slice(0, 40).map((log) => (
              <div key={log.id} className="clay-card p-3.5 flex items-center gap-3">
                <div
                  className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 ${
                    log.status === 'taken'
                      ? 'bg-[#10B981]/15 text-[#065F46]'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {log.status === 'taken' ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <SkipForward className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-slate-900 truncate">{log.medicineName}</p>
                  <p className="text-xs text-slate-500 tabular-nums">
                    {log.date} · {log.slotTime === 'prn' ? t.prnLabel : formatTime12h(log.slotTime)}
                    {log.deductedQty > 0 ? ` · -${log.deductedQty} ${log.unitLabel}` : ''}
                  </p>
                </div>
                <span
                  className={`text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 ${
                    log.status === 'taken'
                      ? 'bg-[#10B981]/15 text-[#065F46]'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {log.status === 'taken' ? t.taken : t.skipped}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
