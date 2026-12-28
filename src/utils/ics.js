import { getDaysLeft } from './stock.js';

function escapeIcsText(str) {
  return String(str || '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function toUtcStamp(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
    `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  );
}

function toLocalFloating(date, hhmm) {
  const pad = (n) => String(n).padStart(2, '0');
  const [h, m] = hhmm.split(':').map(Number);
  return (
    `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}` +
    `T${pad(h)}${pad(m)}00`
  );
}

function addMinutesToHHMM(hhmm, mins) {
  const [h, m] = hhmm.split(':').map(Number);
  const total = (h * 60 + m + mins) % (24 * 60);
  const nh = String(Math.floor(total / 60)).padStart(2, '0');
  const nm = String(total % 60).padStart(2, '0');
  return `${nh}:${nm}`;
}

function getPublicOrigin() {
  if (typeof window === 'undefined') return '';
  const { protocol, hostname, origin } = window.location;
  if ((protocol === 'http:' || protocol === 'https:') && hostname !== 'localhost' && hostname !== '127.0.0.1') {
    return origin;
  }
  return '';
}

function mealLabel(mealTiming) {
  if (mealTiming === 'before') return 'Before food';
  if (mealTiming === 'after') return 'After food';
  return 'Anytime';
}

function buildVEvent({ uid, sequence, dtstart, summary, description, rrule }) {
  const lines = [
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${toUtcStamp()}`,
    `DTSTART:${dtstart}`,
    'DURATION:PT5M',
    ...(rrule ? [`RRULE:${rrule}`] : []),
    `SUMMARY:${escapeIcsText(summary)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    `SEQUENCE:${sequence}`,
    'STATUS:CONFIRMED',
    'TRANSP:TRANSPARENT',
    'BEGIN:VALARM',
    'TRIGGER:-PT10M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(summary)}`,
    'END:VALARM',
    'BEGIN:VALARM',
    'TRIGGER:PT0M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(summary)}`,
    'END:VALARM',
    'END:VEVENT',
  ];
  return lines.join('\r\n');
}

export function getStockDaysCount(meds) {
  const counts = meds.map((m) => getDaysLeft(m)).filter((d) => d !== null && !Number.isNaN(d));
  if (counts.length === 0) return null;
  return Math.max(1, ...counts);
}

function getStockRrule(meds, baseDate = new Date()) {
  const maxDays = getStockDaysCount(meds);
  if (maxDays === null) return 'FREQ=DAILY';
  const endDate = new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate() + maxDays - 1
  );
  const pad = (n) => String(n).padStart(2, '0');
  const until = `${endDate.getFullYear()}${pad(endDate.getMonth() + 1)}${pad(endDate.getDate())}T235959Z`;
  return `FREQ=DAILY;UNTIL=${until}`;
}

export function buildMedicineIcs(medicines, options = {}) {
  const { bundleReminders = true, includeBackupReminder = false } = options;
  const activeScheduled = medicines.filter((m) => m.active && !m.isPRN && m.times?.length > 0);
  const today = new Date();
  const origin = getPublicOrigin();
  const events = [];

  if (bundleReminders) {
    const bySlot = new Map();
    for (const med of activeScheduled) {
      for (const slot of med.times) {
        if (!bySlot.has(slot)) bySlot.set(slot, []);
        bySlot.get(slot).push(med);
      }
    }
    for (const [slot, meds] of [...bySlot.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
      const slotCode = slot.replace(':', '');
      const names = meds.map((m) => m.name).join(', ');
      const allSameMeal = meds.every((m) => m.mealTiming === meds[0].mealTiming);
      const summary = allSameMeal
        ? `DoseBell: ${names} (${mealLabel(meds[0].mealTiming)})`
        : `DoseBell: ${names}`;
      const descLines = meds.map(
        (m) => `- ${m.name} (${m.dosePerIntake} ${m.form}, ${mealLabel(m.mealTiming)})`
      );
      if (origin) descLines.push(`Open DoseBell: ${origin}`);
      const maxSeq = Math.max(...meds.map((m) => m.alarmSequence || 1));
      const rrule = getStockRrule(meds);

      events.push(
        buildVEvent({
          uid: `dosebell-slot-${slotCode}@local.app`,
          sequence: maxSeq,
          dtstart: toLocalFloating(today, slot),
          summary,
          description: descLines.join('\n'),
          rrule,
        })
      );

      if (includeBackupReminder) {
        events.push(
          buildVEvent({
            uid: `dosebell-slot-${slotCode}-backup@local.app`,
            sequence: maxSeq,
            dtstart: toLocalFloating(today, addMinutesToHHMM(slot, 10)),
            summary: `Backup: ${summary}`,
            description: descLines.join('\n'),
            rrule,
          })
        );
      }
    }
  } else {
    for (const med of activeScheduled) {
      const rrule = getStockRrule([med]);
      for (const slot of med.times) {
        const slotCode = slot.replace(':', '');
        const summary = `DoseBell: ${med.name} (${mealLabel(med.mealTiming)})`;
        const descLines = [`${med.name} - ${med.dosePerIntake} ${med.form} (${mealLabel(med.mealTiming)})`];
        if (origin) descLines.push(`Open DoseBell: ${origin}`);
        events.push(
          buildVEvent({
            uid: `dosebell-med-${med.id}-${slotCode}@local.app`,
            sequence: med.alarmSequence || 1,
            dtstart: toLocalFloating(today, slot),
            summary,
            description: descLines.join('\n'),
            rrule,
          })
        );
      }
    }
  }

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//DoseBell//Reminder//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...events,
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

export function buildRefillIcs(lowStockMeds) {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const names = lowStockMeds.map((m) => m.name).join(', ');
  const origin = getPublicOrigin();
  const descLines = lowStockMeds.map((m) => `- ${m.name}: ${m.remainingUnits} ${m.form} left`);
  if (origin) descLines.push(`Open DoseBell: ${origin}`);

  const event = buildVEvent({
    uid: `dosebell-refill-${tomorrow.getFullYear()}${tomorrow.getMonth() + 1}${tomorrow.getDate()}@local.app`,
    sequence: 1,
    dtstart: toLocalFloating(tomorrow, '10:00'),
    summary: `DoseBell Refill: ${names}`,
    description: descLines.join('\n'),
    rrule: null,
  });

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//DoseBell//Reminder//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    event,
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

export function downloadIcsFile(content, filename = 'dosebell-reminders.ics') {
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '-');
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = safeName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // Delay revocation so mobile Safari does not abort the download before reading the blob.
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function getGoogleCalendarUrl(meds, slot) {
  const today = new Date();
  const start = toLocalFloating(today, slot);
  const end = toLocalFloating(today, addMinutesToHHMM(slot, 5));
  const names = meds.map((m) => m.name).join(', ');
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `DoseBell: ${names}`,
    dates: `${start}/${end}`,
    recur: `RRULE:${getStockRrule(meds)}`,
    ctz: tz,
    details: meds.map((m) => `${m.name} (${m.dosePerIntake} ${m.form}, ${mealLabel(m.mealTiming)})`).join('\n'),
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
