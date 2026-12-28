export function roundCurrency(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return 0;
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

export function toPaise(rupees) {
  return Math.round(roundCurrency(rupees) * 100);
}

export function fromPaise(paise) {
  return roundCurrency(Number(paise || 0) / 100);
}
