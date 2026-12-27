export function buildWhatsAppUrl(phone, message) {
  const digits = String(phone || '').replace(/\D/g, '');
  const encoded = encodeURIComponent(message);
  return digits ? `https://wa.me/${digits}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

export function buildRefillMessage(lowStockMeds, t) {
  const lines = [t.waRefillHeader];
  for (const m of lowStockMeds) {
    lines.push(`- ${m.name}${m.strength ? ` (${m.strength})` : ''}: ${m.remainingUnits} ${t.left}`);
  }
  return lines.join('\n');
}

export function buildDailySummaryMessage(takenCount, totalCount, dateKey, t) {
  return `${t.waDailyHeader} (${dateKey}): ${takenCount}/${totalCount} ${t.dosesTaken}`;
}
