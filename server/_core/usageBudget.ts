export function createFixedWindowBudget(
  limit: number,
  windowMs: number,
  clock: () => number = Date.now,
) {
  let startedAt = clock();
  let used = 0;

  return {
    consume() {
      const now = clock();
      if (now - startedAt >= windowMs || now < startedAt) {
        startedAt = now;
        used = 0;
      }
      if (used >= limit) return false;
      used += 1;
      return true;
    },
  };
}
