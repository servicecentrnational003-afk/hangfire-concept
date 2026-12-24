// Sunrise for Moab, Utah (NOAA equations). Returns a Date.
const LAT = 38.573, LON = -109.55, R = Math.PI / 180;
export function sunrise(y, m, d) {
  const noon = Date.UTC(y, m - 1, d, 12), T = (noon / 864e5 + 2440587.5 - 2451545) / 36525;
  const L = 280.46646 + T * (36000.76983 + T * .0003032), M = 357.52911 + T * (35999.05029 - .0001537 * T), e = .016708634 - T * .000042037;
  const C = Math.sin(M * R) * (1.914602 - T * .004817) + Math.sin(2 * M * R) * (.019993 - .000101 * T) + Math.sin(3 * M * R) * .000289;
  const lam = (L + C - .00569 - .00478 * Math.sin((125.04 - 1934.136 * T) * R)) * R, eps = (23.4393 - .013 * T + .00256 * Math.cos((125.04 - 1934.136 * T) * R)) * R;
  const dec = Math.asin(Math.sin(eps) * Math.sin(lam)), v = Math.tan(eps / 2) ** 2;
  const eq = 4 / R * (v * Math.sin(2 * L * R) - 2 * e * Math.sin(M * R) + 4 * e * v * Math.sin(M * R) * Math.cos(2 * L * R) - .5 * v * v * Math.sin(4 * L * R) - 1.25 * e * e * Math.sin(2 * M * R));
  const ha = Math.acos(Math.cos(90.833 * R) / (Math.cos(LAT * R) * Math.cos(dec)) - Math.tan(LAT * R) * Math.tan(dec)) / R;
  return new Date(Date.UTC(y, m - 1, d) + (720 - 4 * (LON + ha) - eq) * 6e4);
}
export const clock = t => new Intl.DateTimeFormat('en-US', { timeZone: 'America/Denver', hour: 'numeric', minute: '2-digit' }).format(t);
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Denver' }).format(new Date()).split('-').map(Number);
