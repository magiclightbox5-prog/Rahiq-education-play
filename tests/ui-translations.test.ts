import { expect, it } from "vitest";
import { UI_AR, uiText } from "../shared/ui-translations";
it("keeps English keys and has Arabic text for localized interface strings", () => {
  expect(Object.keys(UI_AR).length).toBeGreaterThan(200);
  for (const [en, ar] of Object.entries(UI_AR)) {
    expect(uiText(true, en)).toBe(en);
    expect(uiText(false, en)).toBe(ar);
    expect(ar).toMatch(/[\u0600-\u06ff]/);
  }
});
