export function roundUnits(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

export function getDailyUnits(med) {
  if (!med || med.isPRN || !med.active) return 0;
  return roundUnits((med.times?.length || 0) * (med.dosePerIntake || 0));
}

export function getDaysLeft(med) {
  const daily = getDailyUnits(med);
  if (daily <= 0) return null;
  return Math.floor(Math.max(0, med.remainingUnits) / daily);
}

export function isLowStock(med) {
  if (!med || !med.active) return false;
  if (med.remainingUnits <= 0) return true;
  if (med.isPRN) return med.remainingUnits <= 3;
  const days = getDaysLeft(med);
  return days !== null && days <= (med.lowStockDays ?? 4);
}

export function getExpiryStatus(med, now = new Date()) {
  if (!med?.expiryDate) return null;
  const match = /^(\d{4})-(\d{2})$/.exec(med.expiryDate);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  // Month 0 of (month) gives the last day of `month` in local time.
  const endOfMonth = new Date(year, month, 0, 23, 59, 59);
  const diffMs = endOfMonth.getTime() - now.getTime();
  if (diffMs < 0) return 'expired';
  const diffDays = diffMs / (1000 * 60 * 60 * 24);
  if (diffDays <= 30) return 'soon';
  return 'ok';
}

export function getUnitLabel(form, t) {
  switch (form) {
    case 'capsule':
      return t.unitCapsule;
    case 'syrup':
      return t.unitMl;
    case 'drops':
      return t.unitDrops;
    case 'tablet':
    default:
      return t.unitTablet;
  }
}
