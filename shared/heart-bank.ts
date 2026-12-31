export const HEART_CAP = 5;
export const HEART_INTERVAL = 60000;
export type HeartBank = { hearts: number; since: number };
export function refill(bank: HeartBank, now = Date.now()): HeartBank {
  const hearts = Math.max(0, Math.min(HEART_CAP, Math.floor(bank.hearts)));
  if (hearts === HEART_CAP) return { hearts, since: now };
  const elapsed = Math.max(0, now - bank.since);
  const gained = Math.floor(elapsed / HEART_INTERVAL);
  const next = Math.min(HEART_CAP, hearts + gained);
  return { hearts: next, since: next === HEART_CAP ? now : now < bank.since ? now : bank.since + gained * HEART_INTERVAL };
}
export function changeHearts(bank: HeartBank, value: number | ((n: number) => number), now = Date.now()): HeartBank {
  const current = refill(bank, now);
  const hearts = Math.max(0, Math.min(HEART_CAP, typeof value === 'function' ? value(current.hearts) : value));
  return { hearts, since: current.hearts === HEART_CAP || hearts === HEART_CAP ? now : current.since };
}
export function secondsToHeart(bank: HeartBank, now = Date.now()): number {
  return bank.hearts >= HEART_CAP ? 0 : Math.max(0, Math.ceil((HEART_INTERVAL - (now - bank.since)) / 1000));
}
