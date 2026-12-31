import { describe, expect, it } from "vitest";
import { createFixedWindowBudget } from "../server/_core/usageBudget";

describe("fixed-window usage budget", () => {
  it("allows requests up to the cap and rejects the next one", () => {
    const budget = createFixedWindowBudget(2, 1_000, () => 100);
    expect(budget.consume()).toBe(true);
    expect(budget.consume()).toBe(true);
    expect(budget.consume()).toBe(false);
  });

  it("resets after the window expires", () => {
    let now = 100;
    const budget = createFixedWindowBudget(1, 1_000, () => now);
    expect(budget.consume()).toBe(true);
    expect(budget.consume()).toBe(false);
    now = 1_100;
    expect(budget.consume()).toBe(true);
  });
});
