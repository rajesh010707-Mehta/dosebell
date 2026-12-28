import { useState } from 'react';
import { CalendarCheck2, Package, History, Settings as SettingsIcon, RotateCcw, Plus } from 'lucide-react';
import { useDoseBell } from './hooks/useDoseBell';
import { BrandMark } from './components/BrandMark';
import { TodayScreen } from './components/TodayScreen';
import { StockScreen } from './components/StockScreen';
import { HistoryScreen } from './components/HistoryScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { MedicineSheet } from './components/MedicineSheet';
import { AlarmGuideSheet } from './components/AlarmGuideSheet';

export function App() {
  const {
    medicines,
    logs,
    settings,
    t,
    storageError,
    updateSettings,
    markTaken,
    markSkipped,
    undoLog,
    addRestock,
    saveMedicine,
    toggleMedicineActive,
    deleteMedicine,
    clearDemoData,
    confirmAlarmSet,
    exportBackupJSON,
    importBackupJSON,
  } = useDoseBell();

  const [tab, setTab] = useState('today');
  const [medSheet, setMedSheet] = useState({ open: false, med: null });
  const [alarmSheet, setAlarmSheet] = useState({ open: false, meds: [], slot: null });
  const [alarmPromptMed, setAlarmPromptMed] = useState(null);
  const [deleteConfirmMed, setDeleteConfirmMed] = useState(null);
  const [toast, setToast] = useState(null);

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? t.greetingMorning : hour < 17 ? t.greetingAfternoon : t.greetingEvening;

  const showToast = (message, undoId = null) => {
    setToast({ message, undoId });
  };

  const handleTake = (med, slot) => {
    const log = markTaken(med, slot);
    if (log) showToast(t.doseLogged, log.id);
  };

  const handleSkip = (med, slot) => {
    const log = markSkipped(med, slot);
    if (log) showToast(t.doseSkipped, log.id);
  };

  const handleUndo = () => {
    if (!toast?.undoId) return;
    undoLog(toast.undoId);
    setToast({ message: t.doseUndone, undoId: null });
  };

  const handleSaveMed = (medInput) => {
    const isNew = !medInput.id;
    const saved = saveMedicine(medInput);
    setMedSheet({ open: false, med: null });
    if (isNew && saved && !saved.isDemo && !saved.isPRN && saved.times?.length > 0) {
      setAlarmPromptMed(saved);
    }
  };

  const tabs = [
    { id: 'today', label: t.tabToday, icon: CalendarCheck2 },
    { id: 'stock', label: t.tabStock, icon: Package },
    { id: 'history', label: t.tabHistory, icon: History },
    { id: 'settings', label: t.tabSettings, icon: SettingsIcon },
  ];

  return (
    <div className="max-w-md mx-auto min-h-dvh flex flex-col app-canvas text-[#0F172A]">
      <header className="sticky top-0 z-30 frosted-bar border-b border-slate-200/60 px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <BrandMark className="w-9 h-9 shrink-0" />
          <div className="min-w-0">
            <h1 className="font-bold text-base leading-tight text-slate-900">{t.appName}</h1>
            <p className="text-xs text-slate-500 truncate">{greeting}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => updateSettings({ language: settings.language === 'en' ? 'hi' : 'en' })}
            className="min-h-[40px] px-3 rounded-full bg-white border border-slate-200/80 text-xs font-bold text-[#0D9488]"
          >
            {settings.language === 'en' ? 'हिंदी' : 'EN'}
          </button>
          <button
            type="button"
            onClick={() => setMedSheet({ open: true, med: null })}
            className="min-h-[40px] w-10 rounded-full bg-[#0D9488] text-white flex items-center justify-center"
            aria-label={t.addFirstMed}
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>
      </header>

      {storageError && (
        <div className="mx-4 mt-3 p-3 rounded-2xl bg-rose-50 text-[#E11D48] text-xs font-semibold">
          {storageError}
        </div>
      )}

      <main className="flex-1 px-4 pt-4 pb-safe-nav">
        {tab === 'today' && (
          <TodayScreen
            medicines={medicines}
            logs={logs}
            settings={settings}
            t={t}
            onTake={handleTake}
            onSkip={handleSkip}
            onOpenAlarm={(meds, slot) => setAlarmSheet({ open: true, meds, slot })}
            onOpenAdd={() => setMedSheet({ open: true, med: null })}
            onEdit={(med) => setMedSheet({ open: true, med })}
            onDelete={(med) => setDeleteConfirmMed(med)}
          />
        )}
        {tab === 'stock' && (
          <StockScreen
            medicines={medicines}
            t={t}
            onRestock={addRestock}
            onToggleActive={toggleMedicineActive}
            onEdit={(med) => setMedSheet({ open: true, med })}
            onDelete={(medId) => {
              const target = medicines.find((m) => m.id === medId);
              if (target) setDeleteConfirmMed(target);
            }}
            onOpenAdd={() => setMedSheet({ open: true, med: null })}
          />
        )}
        {tab === 'history' && (
          <HistoryScreen medicines={medicines} logs={logs} settings={settings} t={t} />
        )}
        {tab === 'settings' && (
          <SettingsScreen
            settings={settings}
            medicines={medicines}
            t={t}
            onUpdateSettings={updateSettings}
            onOpenBulkAlarm={() => setAlarmSheet({ open: true, meds: medicines, slot: null })}
            onExportBackup={exportBackupJSON}
            onImportBackup={importBackupJSON}
            onClearDemo={clearDemoData}
          />
        )}
      </main>

      {toast && (
        <div
          className="fixed left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-sm bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-lg flex items-center justify-between gap-3"
          style={{ bottom: 'calc(5.25rem + env(safe-area-inset-bottom, 0px))' }}
        >
          <span className="text-sm font-medium">{toast.message}</span>
          <div className="flex items-center gap-2 shrink-0">
            {toast.undoId && (
              <button
                type="button"
                onClick={handleUndo}
                className="text-xs font-bold text-[#5EEAD4] flex items-center gap-1 px-2 py-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {t.undo}
              </button>
            )}
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-xs text-slate-400 px-1"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      <nav
        className="fixed bottom-3 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-1.5rem)] max-w-md frosted-bar border border-slate-200/80 rounded-full shadow-lg px-2 py-1.5 flex items-center justify-around"
        style={{ marginBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex-1 min-h-[48px] rounded-full flex flex-col items-center justify-center gap-0.5 text-xs font-semibold transition-colors ${
                active ? 'bg-[#0D9488] text-white' : 'text-slate-600'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {medSheet.open && (
        <MedicineSheet
          initialMed={medSheet.med}
          t={t}
          onClose={() => setMedSheet({ open: false, med: null })}
          onSave={handleSaveMed}
          onDelete={(med) => {
            setMedSheet({ open: false, med: null });
            setDeleteConfirmMed(med);
          }}
        />
      )}

      {deleteConfirmMed && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="clay-card p-5 max-w-sm w-full space-y-4">
            <h3 className="font-bold text-slate-900 text-lg">
              {t.deleteMedTitle} ({deleteConfirmMed.name})
            </h3>
            <p className="text-sm text-slate-600">{t.deleteMedDesc}</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmMed(null)}
                className="flex-1 min-h-[48px] rounded-2xl bg-slate-100 text-slate-700 font-semibold text-sm"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteMedicine(deleteConfirmMed.id);
                  setDeleteConfirmMed(null);
                }}
                className="flex-1 min-h-[48px] rounded-2xl bg-[#E11D48] text-white font-semibold text-sm"
              >
                {t.delete}
              </button>
            </div>
          </div>
        </div>
      )}

      {alarmPromptMed && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="clay-card p-5 max-w-sm w-full space-y-4">
            <h3 className="font-bold text-slate-900 text-lg">{t.promptAlarmTitle}</h3>
            <p className="text-sm text-slate-600">{t.promptAlarmDesc}</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setAlarmPromptMed(null)}
                className="flex-1 min-h-[48px] rounded-2xl bg-slate-100 text-slate-700 font-semibold text-sm"
              >
                {t.later}
              </button>
              <button
                type="button"
                onClick={() => {
                  const m = alarmPromptMed;
                  setAlarmPromptMed(null);
                  setAlarmSheet({ open: true, meds: [m], slot: m.times[0] });
                }}
                className="flex-1 min-h-[48px] rounded-2xl bg-[#0D9488] text-white font-semibold text-sm"
              >
                {t.promptAlarmAction}
              </button>
            </div>
          </div>
        </div>
      )}

      {alarmSheet.open && (
        <AlarmGuideSheet
          meds={alarmSheet.meds}
          slot={alarmSheet.slot}
          settings={settings}
          t={t}
          onClose={() => setAlarmSheet({ open: false, meds: [], slot: null })}
          onConfirmAlarm={(ids) => {
            confirmAlarmSet(ids);
            setAlarmSheet({ open: false, meds: [], slot: null });
          }}
        />
      )}
    </div>
  );
}

export default App;
