import { useRef, useState } from 'react';
import { Bell, Download, Upload, Trash2, Volume2 } from 'lucide-react';

export function SettingsScreen({
  settings,
  medicines,
  t,
  onUpdateSettings,
  onOpenBulkAlarm,
  onExportBackup,
  onImportBackup,
  onClearDemo,
}) {
  const fileRef = useRef(null);
  const [statusMsg, setStatusMsg] = useState(null);
  const [confirmDemoOpen, setConfirmDemoOpen] = useState(false);

  const hasDemo = medicines.some((m) => m.isDemo);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const ok = onImportBackup(text);
    setStatusMsg({ ok, text: ok ? t.importSuccess : t.importError });
    e.target.value = '';
  };

  return (
    <div className="space-y-4">
      <section className="clay-card p-4 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <span className="font-semibold text-slate-900">{t.languageLabel}</span>
          <div className="flex rounded-2xl bg-slate-100 p-1">
            {[
              { id: 'en', label: 'EN' },
              { id: 'hi', label: 'हिंदी' },
            ].map((lang) => (
              <button
                key={lang.id}
                type="button"
                onClick={() => onUpdateSettings({ language: lang.id })}
                className={`min-h-[40px] px-4 rounded-xl text-sm font-semibold transition-colors ${
                  settings.language === lang.id
                    ? 'bg-white text-[#0D9488] shadow-sm'
                    : 'text-slate-600'
                }`}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center justify-between gap-3 cursor-pointer min-h-[48px]">
          <div>
            <p className="font-semibold text-slate-900">{t.elderModeLabel}</p>
            <p className="text-xs text-slate-500">{t.elderModeDesc}</p>
          </div>
          <input
            type="checkbox"
            checked={settings.elderMode}
            onChange={(e) => onUpdateSettings({ elderMode: e.target.checked })}
            className="w-6 h-6 accent-[#0D9488]"
          />
        </label>

        <div className="space-y-1.5">
          <label className="block font-semibold text-slate-900 text-sm">
            {t.caregiverPhoneLabel}
          </label>
          <input
            type="tel"
            value={settings.caregiverPhone}
            onChange={(e) => onUpdateSettings({ caregiverPhone: e.target.value })}
            placeholder={t.caregiverPhonePlaceholder}
            className="w-full min-h-[48px] px-3.5 rounded-2xl border border-slate-200 text-sm tabular-nums"
          />
        </div>
      </section>

      <section className="clay-card p-4 space-y-4">
        <label className="flex items-center justify-between gap-3 cursor-pointer min-h-[48px]">
          <div>
            <p className="font-semibold text-slate-900">{t.bundleRemindersLabel}</p>
            <p className="text-xs text-slate-500">{t.bundleRemindersDesc}</p>
          </div>
          <input
            type="checkbox"
            checked={settings.bundleReminders}
            onChange={(e) => onUpdateSettings({ bundleReminders: e.target.checked })}
            className="w-6 h-6 accent-[#0D9488]"
          />
        </label>

        <label className="flex items-center justify-between gap-3 cursor-pointer min-h-[48px]">
          <div>
            <p className="font-semibold text-slate-900">{t.backupReminderLabel}</p>
            <p className="text-xs text-slate-500">{t.backupReminderDesc}</p>
          </div>
          <input
            type="checkbox"
            checked={settings.includeBackupReminder}
            onChange={(e) => onUpdateSettings({ includeBackupReminder: e.target.checked })}
            className="w-6 h-6 accent-[#0D9488]"
          />
        </label>

        <button
          type="button"
          onClick={onOpenBulkAlarm}
          className="w-full min-h-[48px] rounded-2xl bg-[#0D9488] text-white font-semibold text-sm flex items-center justify-center gap-2"
        >
          <Bell className="w-4 h-4" />
          {t.setPhoneAlarmAll}
        </button>

        <div className="rounded-2xl bg-slate-50 p-3.5 flex items-start gap-2.5">
          <Volume2 className="w-5 h-5 text-[#0D9488] shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-slate-800">{t.alarmToneTipTitle}</p>
            <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{t.alarmToneTipBody}</p>
          </div>
        </div>
      </section>

      <section className="clay-card p-4 space-y-3">
        <div>
          <h2 className="font-bold text-slate-900">{t.backupTitle}</h2>
          <p className="text-xs text-slate-500 mt-0.5">{t.backupNote}</p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onExportBackup}
            className="flex-1 min-h-[48px] px-3 rounded-2xl bg-slate-100 text-slate-800 font-semibold text-sm flex items-center justify-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            {t.exportBackup}
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex-1 min-h-[48px] px-3 rounded-2xl bg-slate-100 text-slate-800 font-semibold text-sm flex items-center justify-center gap-1.5"
          >
            <Upload className="w-4 h-4" />
            {t.importBackup}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {statusMsg && (
          <p
            className={`text-xs font-semibold ${
              statusMsg.ok ? 'text-[#065F46]' : 'text-[#E11D48]'
            }`}
          >
            {statusMsg.text}
          </p>
        )}

        {hasDemo && (
          <button
            type="button"
            onClick={() => setConfirmDemoOpen(true)}
            className="w-full min-h-[48px] rounded-2xl bg-rose-50 text-[#E11D48] font-semibold text-sm flex items-center justify-center gap-1.5"
          >
            <Trash2 className="w-4 h-4" />
            {t.clearDemoBtn}
          </button>
        )}
      </section>

      <p className="text-center text-xs text-slate-500 px-4">{t.disclaimer}</p>

      {confirmDemoOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="clay-card p-5 max-w-sm w-full space-y-4">
            <h3 className="font-bold text-slate-900 text-lg">{t.clearDemoTitle}</h3>
            <p className="text-sm text-slate-600">{t.clearDemoDesc}</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmDemoOpen(false)}
                className="flex-1 min-h-[48px] rounded-2xl bg-slate-100 text-slate-700 font-semibold text-sm"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearDemo();
                  setConfirmDemoOpen(false);
                }}
                className="flex-1 min-h-[48px] rounded-2xl bg-[#E11D48] text-white font-semibold text-sm"
              >
                {t.confirm}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
