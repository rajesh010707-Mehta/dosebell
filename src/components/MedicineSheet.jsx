import { useEffect, useRef, useState } from 'react';
import { Camera, Plus, Trash2, X } from 'lucide-react';
import { getPhotoUrl, savePhoto } from '../utils/photos';

import { formatTime12h } from '../utils/date';

const FORMS = ['tablet', 'capsule', 'syrup', 'drops'];
const STRIP_PRESETS = [10, 15, 30];
const COLOR_TAGS = ['#0D9488', '#10B981', '#D97706', '#0284C7', '#E11D48'];
const TIME_PRESETS = ['08:30', '13:30', '20:30', '22:00'];

export function MedicineSheet({ initialMed, t, onClose, onSave, onDelete }) {
  const [name, setName] = useState(initialMed?.name || '');
  const [form, setForm] = useState(initialMed?.form || 'tablet');
  const [strength, setStrength] = useState(initialMed?.strength || '');
  const [dosePerIntake, setDosePerIntake] = useState(String(initialMed?.dosePerIntake ?? 1));
  const [stripSize, setStripSize] = useState(String(initialMed?.stripSize ?? 10));
  const [remainingUnits, setRemainingUnits] = useState(String(initialMed?.remainingUnits ?? 10));
  const [mealTiming, setMealTiming] = useState(initialMed?.mealTiming || 'after');
  const [isPRN, setIsPRN] = useState(Boolean(initialMed?.isPRN));
  const [times, setTimes] = useState(initialMed?.times?.length ? initialMed.times : ['08:30']);
  const [expiryDate, setExpiryDate] = useState(initialMed?.expiryDate || '');
  const [colorTag, setColorTag] = useState(initialMed?.colorTag || '#0D9488');
  const [photoId, setPhotoId] = useState(initialMed?.photoId || null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [error, setError] = useState('');
  const fileRef = useRef(null);

  useEffect(() => {
    let active = true;
    let url = null;
    if (!photoId) {
      setPhotoPreview(null);
      return;
    }
    getPhotoUrl(photoId).then((res) => {
      if (active && res) {
        url = res;
        setPhotoPreview(res);
      }
    });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [photoId]);

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const newId = `photo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    await savePhoto(newId, file);
    setPhotoId(newId);
    e.target.value = '';
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError(t.errNameRequired);
      return;
    }
    const dose = Number(dosePerIntake);
    if (!dose || dose <= 0) {
      setError(t.errDosePositive);
      return;
    }
    const cleanTimes = times.filter(Boolean);
    if (!isPRN && cleanTimes.length === 0) {
      setError(t.errTimeRequired);
      return;
    }

    onSave({
      ...(initialMed || {}),
      name: trimmed,
      form,
      strength: strength.trim(),
      dosePerIntake: Math.round(dose * 100) / 100,
      stripSize: Math.max(1, Number(stripSize) || 10),
      remainingUnits: Math.max(0, Math.round((Number(remainingUnits) || 0) * 100) / 100),
      mealTiming,
      isPRN,
      times: isPRN ? [] : [...new Set(cleanTimes)].sort(),
      expiryDate: expiryDate.trim() || null,
      photoId,
      lowStockDays: initialMed?.lowStockDays ?? 4,
      colorTag,
      notes: initialMed?.notes || '',
    });
  };

  const formLabel = (f) => {
    if (f === 'capsule') return t.formCapsule;
    if (f === 'syrup') return t.formSyrup;
    if (f === 'drops') return t.formDrops;
    return t.formTablet;
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-end sm:items-center justify-center">
      <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl max-h-[92dvh] overflow-y-auto p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            {initialMed ? t.editMedTitle : t.addMedTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-600"
            aria-label={t.cancel}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-slate-700">{t.medName}</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t.medNamePlaceholder}
              className="w-full min-h-[48px] px-3.5 rounded-2xl border border-slate-200 text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-slate-700">{t.medForm}</label>
            <div className="grid grid-cols-4 gap-2">
              {FORMS.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setForm(f)}
                  className={`min-h-[44px] rounded-2xl text-xs font-semibold border ${
                    form === f
                      ? 'bg-[#0D9488] text-white border-[#0D9488]'
                      : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  {formLabel(f)}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-slate-700">{t.medStrength}</label>
              <input
                type="text"
                value={strength}
                onChange={(e) => setStrength(e.target.value)}
                placeholder={t.medStrengthPlaceholder}
                className="w-full min-h-[48px] px-3.5 rounded-2xl border border-slate-200 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-slate-700">{t.dosePerIntake}</label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                value={dosePerIntake}
                onChange={(e) => setDosePerIntake(e.target.value)}
                className="w-full min-h-[48px] px-3.5 rounded-2xl border border-slate-200 text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-slate-700">{t.stripSize}</label>
              <div className="flex gap-1.5 mb-1.5">
                {STRIP_PRESETS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setStripSize(String(n))}
                    className={`flex-1 py-1.5 rounded-xl text-xs font-semibold tabular-nums ${
                      Number(stripSize) === n
                        ? 'bg-[#0D9488] text-white'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <input
                type="number"
                min="1"
                value={stripSize}
                onChange={(e) => setStripSize(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-2xl border border-slate-200 text-sm tabular-nums"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-slate-700">{t.remainingUnits}</label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={remainingUnits}
                onChange={(e) => setRemainingUnits(e.target.value)}
                className="w-full min-h-[48px] px-3.5 rounded-2xl border border-slate-200 text-sm tabular-nums mt-7"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-slate-700">{t.mealTiming}</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'before', label: t.beforeFood },
                { id: 'after', label: t.afterFood },
                { id: 'any', label: t.anytime },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMealTiming(m.id)}
                  className={`min-h-[44px] px-2 rounded-2xl text-xs font-semibold border ${
                    mealTiming === m.id
                      ? 'bg-[#0D9488] text-white border-[#0D9488]'
                      : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center justify-between gap-3 cursor-pointer py-1">
            <span className="text-sm font-semibold text-slate-700">{t.isPrnLabel}</span>
            <input
              type="checkbox"
              checked={isPRN}
              onChange={(e) => setIsPRN(e.target.checked)}
              className="w-5 h-5 accent-[#0D9488]"
            />
          </label>

          {!isPRN && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-sm font-semibold text-slate-700">{t.timesLabel}</label>
                <button
                  type="button"
                  onClick={() => setTimes((prev) => [...prev, '20:00'])}
                  className="text-xs font-semibold text-[#0D9488] flex items-center gap-1 py-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {t.addTime}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {TIME_PRESETS.map((preset) => {
                  const active = times.includes(preset);
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() =>
                        setTimes((prev) =>
                          prev.includes(preset)
                            ? prev.length > 1
                              ? prev.filter((x) => x !== preset)
                              : prev
                            : [...prev, preset]
                        )
                      }
                      className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold tabular-nums border transition-colors ${
                        active
                          ? 'bg-[#0D9488]/10 text-[#0D9488] border-[#0D9488]/40'
                          : 'bg-slate-50 text-slate-600 border-slate-200'
                      }`}
                    >
                      {formatTime12h(preset)}
                    </button>
                  );
                })}
              </div>
              <div className="space-y-2">
                {times.map((timeVal, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="time"
                      value={timeVal}
                      onChange={(e) =>
                        setTimes((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                      }
                      className="flex-1 min-h-[44px] px-3 rounded-2xl border border-slate-200 text-sm tabular-nums"
                    />
                    {times.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setTimes((prev) => prev.filter((_, i) => i !== idx))}
                        className="w-11 h-11 rounded-2xl bg-rose-50 text-[#E11D48] flex items-center justify-center"
                        aria-label={t.delete}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-semibold text-slate-700">{t.colorTagLabel}</span>
            <div className="flex items-center gap-2">
              {COLOR_TAGS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColorTag(c)}
                  className={`w-7 h-7 rounded-full transition-transform ${
                    colorTag === c ? 'ring-2 ring-offset-2 ring-slate-900 scale-110' : ''
                  }`}
                  style={{ backgroundColor: c }}
                  aria-label={c}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-slate-700">{t.expiryLabel}</label>
              <input
                type="month"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full min-h-[48px] px-3 rounded-2xl border border-slate-200 text-sm tabular-nums"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-slate-700">{t.photoLabel}</label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="flex-1 min-h-[48px] px-3 rounded-2xl bg-slate-100 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <Camera className="w-4 h-4" />
                  {t.addPhoto}
                </button>
                {photoId && (
                  <button
                    type="button"
                    onClick={() => setPhotoId(null)}
                    className="min-h-[48px] px-3 rounded-2xl bg-rose-50 text-[#E11D48] text-xs font-semibold"
                  >
                    {t.removePhoto}
                  </button>
                )}
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handlePhotoChange}
                className="hidden"
              />
            </div>
          </div>

          {photoPreview && (
            <img
              src={photoPreview}
              alt=""
              className="w-full h-36 object-cover rounded-2xl bg-slate-100"
            />
          )}

          {error && <p className="text-sm font-semibold text-[#E11D48]">{error}</p>}

          <div className="flex gap-2">
            {initialMed && onDelete && (
              <button
                type="button"
                onClick={() => onDelete(initialMed)}
                className="min-h-[52px] px-4 rounded-2xl bg-rose-50 text-[#E11D48] font-bold text-sm flex items-center justify-center gap-1.5 shrink-0"
                aria-label={t.delete}
              >
                <Trash2 className="w-4 h-4" />
                {t.delete}
              </button>
            )}
            <button
              type="submit"
              className="flex-1 min-h-[52px] rounded-2xl bg-[#0D9488] text-white font-bold text-base"
            >
              {t.saveMed}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
