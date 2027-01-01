import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const script = resolve("scripts/prepare-hosted-web.mjs");
const runtime = "window.__metroBootstrapped = true;";
const name = "__expo-metro-runtime-test.js";

describe("static web preview", () => {
  it.each(["", "/Rahiq-education-play"])("prepares direct routes with base path %s", (base) => {
    const cwd = mkdtempSync(join(tmpdir(), "rahiq-preview-"));
    try {
      const dir = join(cwd, "dist", "_expo/static/js/web");
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, name), runtime);
      writeFileSync(join(cwd, "dist/index.html"),
        '<html><body><script src="' + base + '/_expo/static/js/web/' + name +
        '" defer></script><script src="' + base + '/_expo/static/js/web/entry.js" defer></script></body></html>');
      execFileSync(process.execPath, [script], { cwd });
      const html = readFileSync(join(cwd, "dist/index.html"), "utf8");
      expect(html).toContain("<script>" + runtime + "</script>");
      expect(html).toContain(base + "/_expo/static/js/web/entry.js");
      expect(html).not.toContain(name);
      for (const route of ["404", "family-games", "assembly-games", "play", "oauth/callback"]) {
        expect(readFileSync(join(cwd, "dist", route + ".html"), "utf8")).toBe(html);
      }
      execFileSync(process.execPath, [script], { cwd });
      expect(readFileSync(join(cwd, "dist/index.html"), "utf8")).toBe(html);
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  });
});
