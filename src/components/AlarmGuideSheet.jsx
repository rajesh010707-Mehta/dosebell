import { useState } from 'react';
import { Bell, Check, Copy, ExternalLink, X } from 'lucide-react';
import { buildMedicineIcs, downloadIcsFile, getGoogleCalendarUrl, getStockDaysCount } from '../utils/ics';

export function AlarmGuideSheet({
  meds,
  slot,
  settings,
  t,
  onClose,
  onConfirmAlarm,
}) {
  const [copied, setCopied] = useState(false);

  const targetMeds = meds.filter((m) => m.active && !m.isPRN && m.times?.length > 0);
  const allConfirmed = targetMeds.length > 0 && targetMeds.every((m) => Boolean(m.alarmSetAt));
  const stockDays = getStockDaysCount(targetMeds);
  const endDateStr =
    stockDays !== null
      ? (() => {
          const d = new Date();
          d.setDate(d.getDate() + stockDays - 1);
          return d.toLocaleDateString(settings.language === 'hi' ? 'hi-IN' : 'en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          });
        })()
      : null;

  const handleAddToCalendar = () => {
    const ics = buildMedicineIcs(targetMeds, {
      bundleReminders: settings.bundleReminders,
      includeBackupReminder: settings.includeBackupReminder,
    });
    downloadIcsFile(ics, 'dosebell-reminders.ics');
  };

  const handleCopyLabel = async () => {
    const label = `DoseBell: ${targetMeds.map((m) => m.name).join(', ')}`;
    try {
      await navigator.clipboard.writeText(label);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable in insecure contexts
    }
  };

  const firstSlot = slot || targetMeds[0]?.times?.[0] || '08:30';
  const gcalUrl = getGoogleCalendarUrl(targetMeds, firstSlot);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-end sm:items-center justify-center">
      <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-[#0D9488]" />
            <h2 className="text-lg font-bold text-slate-900">{t.alarmGuideTitle}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-600"
            aria-label={t.cancel}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {stockDays !== null && (
          <div className="rounded-2xl bg-teal-50 border border-teal-200/70 px-3.5 py-2.5 text-xs font-semibold text-[#0D9488] tabular-nums">
            {t.alarmForDays} {stockDays} {stockDays === 1 ? t.dayLeft : t.daysLeft} ({endDateStr} {t.untilLabel})
          </div>
        )}

        <p className="text-sm text-slate-600">{t.alarmGuideSubtitle}</p>

        <div className="rounded-2xl bg-[#F2F6F5] p-4 space-y-2 text-sm font-medium text-slate-800">
          <p>{t.alarmStep1}</p>
          <p>{t.alarmStep2}</p>
          <p>{t.alarmStep3}</p>
        </div>

        <p className="text-xs text-slate-500">{t.alarmUpdateNote}</p>

        <button
          type="button"
          onClick={handleAddToCalendar}
          className="w-full min-h-[52px] rounded-2xl bg-[#0D9488] text-white font-bold text-base flex items-center justify-center gap-2"
        >
          <Bell className="w-5 h-5" />
          {t.addToCalendarBtn}
        </button>

        <button
          type="button"
          onClick={() => onConfirmAlarm(targetMeds.map((m) => m.id))}
          className={`w-full min-h-[48px] rounded-2xl font-semibold text-sm flex items-center justify-center gap-2 ${
            allConfirmed
              ? 'bg-[#10B981]/15 text-[#065F46]'
              : 'bg-slate-100 text-slate-800'
          }`}
        >
          <Check className="w-4 h-4" />
          {allConfirmed ? t.alarmConfirmed : t.markAlarmDone}
        </button>

        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={handleCopyLabel}
            className="flex-1 min-h-[44px] px-3 rounded-2xl bg-slate-100 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5"
          >
            <Copy className="w-4 h-4" />
            {copied ? t.copiedLabel : t.copyClockLabel}
          </button>
          <a
            href={gcalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 min-h-[44px] px-3 rounded-2xl bg-slate-100 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5"
          >
            <ExternalLink className="w-4 h-4" />
            {t.openGoogleCal}
          </a>
        </div>
      </div>
    </div>
  );
}
