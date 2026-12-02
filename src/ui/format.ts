const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function clock(t: number): string {
  const d = new Date(t * 1000);
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${DAYS[d.getUTCDay()]} ${hh}:${mm}`;
}

export const num = (n: number, d = 0) =>
  n.toLocaleString('en-IN', { maximumFractionDigits: d, minimumFractionDigits: d });

export const inr = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');
