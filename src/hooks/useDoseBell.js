import { useState, useEffect, useCallback } from 'react';
import { createDemoMedicines } from '../data/demoMedicines';
import { getLocalDateKey } from '../utils/date';
import { roundUnits, getUnitLabel } from '../utils/stock';
import { deletePhoto } from '../utils/photos';
import { translations } from '../i18n/translations';

const DATA_KEY = 'dosebell_data_v1';
const SETTINGS_KEY = 'dosebell_settings_v1';

const DEFAULT_SETTINGS = {
  language: 'en',
  elderMode: false,
  caregiverPhone: '',
  defaultAlertDays: 4,
  bundleReminders: true,
  includeBackupReminder: false,
  seededDemo: false,
};

function safeRead(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function safeWrite(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function useDoseBell() {
  const [settings, setSettings] = useState(() => {
    const saved = safeRead(SETTINGS_KEY, null);
    return saved ? { ...DEFAULT_SETTINGS, ...saved } : DEFAULT_SETTINGS;
  });

  const [data, setData] = useState(() => {
    const saved = safeRead(DATA_KEY, null);
    if (saved && Array.isArray(saved.medicines) && Array.isArray(saved.logs)) {
      return saved;
    }
    return {
      medicines: createDemoMedicines(),
      logs: [],
    };
  });

  const [storageError, setStorageError] = useState(null);
  const t = translations[settings.language] || translations.en;

  useEffect(() => {
    if (!settings.seededDemo) {
      setSettings((prev) => ({ ...prev, seededDemo: true }));
    }
  }, [settings.seededDemo]);

  useEffect(() => {
    const ok = safeWrite(DATA_KEY, data);
    setStorageError(ok ? null : t.storageError);
  }, [data, t.storageError]);

  useEffect(() => {
    const ok = safeWrite(SETTINGS_KEY, settings);
    if (!ok) setStorageError(t.storageError);
  }, [settings, t.storageError]);

  useEffect(() => {
    document.documentElement.classList.toggle('elder-mode', Boolean(settings.elderMode));
  }, [settings.elderMode]);

  const updateSettings = useCallback((patch) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const markTaken = useCallback(
    (med, slotTime = 'prn', dateKey = getLocalDateKey()) => {
      let createdLog = null;
      setData((prev) => {
        if (slotTime !== 'prn') {
          const exists = prev.logs.some(
            (l) => l.date === dateKey && l.medicineId === med.id && l.slotTime === slotTime
          );
          if (exists) return prev;
        }
        const currentMed = prev.medicines.find((m) => m.id === med.id);
        if (!currentMed) return prev;

        const deduct = roundUnits(Math.min(currentMed.remainingUnits, currentMed.dosePerIntake));
        const nextRemaining = roundUnits(Math.max(0, currentMed.remainingUnits - currentMed.dosePerIntake));

        createdLog = {
          id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          medicineId: currentMed.id,
          medicineName: currentMed.name,
          unitLabel: getUnitLabel(currentMed.form, t),
          date: dateKey,
          slotTime,
          status: 'taken',
          deductedQty: deduct,
          takenAt: new Date().toISOString(),
        };

        return {
          medicines: prev.medicines.map((m) =>
            m.id === currentMed.id ? { ...m, remainingUnits: nextRemaining } : m
          ),
          logs: [createdLog, ...prev.logs],
        };
      });
      return createdLog;
    },
    [t]
  );

  const markSkipped = useCallback(
    (med, slotTime, dateKey = getLocalDateKey()) => {
      let createdLog = null;
      setData((prev) => {
        const exists = prev.logs.some(
          (l) => l.date === dateKey && l.medicineId === med.id && l.slotTime === slotTime
        );
        if (exists) return prev;

        createdLog = {
          id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          medicineId: med.id,
          medicineName: med.name,
          unitLabel: getUnitLabel(med.form, t),
          date: dateKey,
          slotTime,
          status: 'skipped',
          deductedQty: 0,
          takenAt: new Date().toISOString(),
        };
        return {
          ...prev,
          logs: [createdLog, ...prev.logs],
        };
      });
      return createdLog;
    },
    [t]
  );

  const undoLog = useCallback((logId) => {
    setData((prev) => {
      const target = prev.logs.find((l) => l.id === logId);
      if (!target) return prev;
      return {
        medicines: prev.medicines.map((m) =>
          m.id === target.medicineId
            ? { ...m, remainingUnits: roundUnits(m.remainingUnits + (target.deductedQty || 0)) }
            : m
        ),
        logs: prev.logs.filter((l) => l.id !== logId),
      };
    });
  }, []);

  const addRestock = useCallback((medId, qty, newExpiry = null) => {
    const addQty = roundUnits(qty);
    if (addQty <= 0) return;
    setData((prev) => ({
      ...prev,
      medicines: prev.medicines.map((m) => {
        if (m.id !== medId) return m;
        return {
          ...m,
          remainingUnits: roundUnits(m.remainingUnits + addQty),
          ...(newExpiry ? { expiryDate: newExpiry } : {}),
        };
      }),
    }));
  }, []);

  const saveMedicine = useCallback((medInput) => {
    const now = new Date().toISOString();
    let savedMed = null;
    setData((prev) => {
      const existing = prev.medicines.find((m) => m.id === medInput.id);
      if (existing) {
        const scheduleChanged =
          existing.name !== medInput.name ||
          existing.dosePerIntake !== medInput.dosePerIntake ||
          existing.mealTiming !== medInput.mealTiming ||
          JSON.stringify(existing.times) !== JSON.stringify(medInput.times);

        savedMed = {
          ...existing,
          ...medInput,
          alarmSequence: scheduleChanged ? (existing.alarmSequence || 1) + 1 : existing.alarmSequence || 1,
        };
        return {
          ...prev,
          medicines: prev.medicines.map((m) => (m.id === existing.id ? savedMed : m)),
        };
      }

      savedMed = {
        ...medInput,
        id: medInput.id || `med-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        alarmSetAt: null,
        alarmSequence: 1,
        isDemo: false,
        active: true,
        createdAt: now,
      };
      return {
        ...prev,
        medicines: [savedMed, ...prev.medicines],
      };
    });
    return savedMed;
  }, []);

  const toggleMedicineActive = useCallback((medId) => {
    setData((prev) => ({
      ...prev,
      medicines: prev.medicines.map((m) => (m.id === medId ? { ...m, active: !m.active } : m)),
    }));
  }, []);

  const deleteMedicine = useCallback(async (medId) => {
    let photoToRemove = null;
    setData((prev) => {
      const target = prev.medicines.find((m) => m.id === medId);
      photoToRemove = target?.photoId || null;
      return {
        ...prev,
        medicines: prev.medicines.filter((m) => m.id !== medId),
      };
    });
    if (photoToRemove) {
      await deletePhoto(photoToRemove);
    }
  }, []);

  const clearDemoData = useCallback(async () => {
    let demoIds = new Set();
    let photosToRemove = [];
    setData((prev) => {
      const demos = prev.medicines.filter((m) => m.isDemo);
      demoIds = new Set(demos.map((m) => m.id));
      photosToRemove = demos.map((m) => m.photoId).filter(Boolean);
      return {
        medicines: prev.medicines.filter((m) => !m.isDemo),
        logs: prev.logs.filter((l) => !demoIds.has(l.medicineId)),
      };
    });
    for (const pid of photosToRemove) {
      await deletePhoto(pid);
    }
  }, []);

  const confirmAlarmSet = useCallback((medIds) => {
    const idSet = new Set(medIds);
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      medicines: prev.medicines.map((m) => (idSet.has(m.id) ? { ...m, alarmSetAt: now } : m)),
    }));
  }, []);

  const exportBackupJSON = useCallback(() => {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      medicines: data.medicines,
      logs: data.logs,
      settings,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dosebell-backup-${getLocalDateKey()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }, [data, settings]);

  const importBackupJSON = useCallback((rawText) => {
    try {
      const parsed = JSON.parse(rawText);
      if (
        !parsed ||
        !Array.isArray(parsed.medicines) ||
        !Array.isArray(parsed.logs) ||
        parsed.medicines.some((m) => !m.id || !m.name)
      ) {
        return false;
      }
      setData({
        medicines: parsed.medicines.map((m) => ({ ...m, photoId: m.photoId || null })),
        logs: parsed.logs,
      });
      if (parsed.settings && typeof parsed.settings === 'object') {
        setSettings((prev) => ({ ...prev, ...parsed.settings }));
      }
      return true;
    } catch {
      return false;
    }
  }, []);

  return {
    medicines: data.medicines,
    logs: data.logs,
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
  };
}
