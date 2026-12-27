export function getLocalDateKey(date = new Date()) {
  // Use local calendar fields rather than toISOString() so 00:00-05:29 IST never shifts to yesterday.
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getLocalMonthDays(count = 14) {
  const days = [];
  const today = new Date();
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    days.push({
      dateKey: getLocalDateKey(d),
      dayNum: d.getDate(),
      weekdayShort: d.toLocaleDateString('en-IN', { weekday: 'short' }),
    });
  }
  return days;
}

export function getTimeBucket(hhmm) {
  const [h] = hhmm.split(':').map(Number);
  if (h >= 5 && h < 12) return 'morning';
  if (h >= 12 && h < 17) return 'afternoon';
  if (h >= 17 && h < 21) return 'evening';
  return 'night';
}

export function formatTime12h(hhmm) {
  const [hStr, mStr] = hhmm.split(':');
  let h = Number(hStr);
  const suffix = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${mStr} ${suffix}`;
}
