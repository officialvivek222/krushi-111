/**
 * Format a number in Indian Rupee format (e.g., ₹48,250 or ₹8,42,750.00)
 */
export function formatINR(amount, decimals = 0) {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(num);
}

/**
 * Format a plain number with Indian grouping (e.g., 6,420)
 */
export function formatNumberIN(value) {
  const num = Number(value) || 0;
  return new Intl.NumberFormat('en-IN').format(num);
}

/**
 * Convert a number to Indian Rupees in words (e.g., Rupees Two Thousand Eight Hundred Seventy Five Only)
 */
export function numberToIndianWords(num) {
  const n = Math.round(Number(num) || 0);
  if (n === 0) return 'Rupees Zero Only';

  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen',
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const twoDigits = (val) => {
    if (val < 20) return ones[val];
    const t = Math.floor(val / 10);
    const o = val % 10;
    return `${tens[t]}${o ? ' ' + ones[o] : ''}`.trim();
  };

  const threeDigits = (val) => {
    const h = Math.floor(val / 100);
    const rem = val % 100;
    let res = '';
    if (h) res += `${ones[h]} Hundred`;
    if (rem) res += `${res ? ' ' : ''}${twoDigits(rem)}`;
    return res.trim();
  };

  let remaining = n;
  const crore = Math.floor(remaining / 10000000);
  remaining %= 10000000;
  const lakh = Math.floor(remaining / 100000);
  remaining %= 100000;
  const thousand = Math.floor(remaining / 1000);
  remaining %= 1000;

  const parts = [];
  if (crore) parts.push(`${twoDigits(crore)} Crore`);
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
  if (remaining) parts.push(threeDigits(remaining));

  return `Rupees ${parts.join(' ')} Only`;
}

/**
 * Format ISO date string or Date object as DD MMM YYYY (e.g. 04 Dec 2025)
 */
export function formatDisplayDate(dateInput) {
  if (!dateInput) return '—';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return String(dateInput);
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Format today's real date as e.g. "Fri, 04 Dec 2026"
 */
export function todayDisplayDate() {
  return new Date().toLocaleDateString('en-GB', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Get today's date as YYYY-MM-DD
 */
export function todayISO() {
  return new Date().toISOString().split('T')[0];
}

/**
 * Pluralize unit nicely (e.g. 24 Bags, 1 Bag, 12 Bottles)
 */
export function formatStockUnit(qty, unit = 'Unit') {
  const n = Number(qty) || 0;
  if (n === 1) return `${n} ${unit}`;
  if (unit.endsWith('s')) return `${n} ${unit}`;
  return `${n} ${unit}s`;
}

/**
 * Compute stock status from currentStock & minStock
 */
export function getStockStatus(currentStock, minStock = 5) {
  const stock = Number(currentStock) || 0;
  const min = Number(minStock) || 0;
  if (stock <= 0) return 'Out of Stock';
  if (stock <= min) return 'Low Stock';
  return 'In Stock';
}
