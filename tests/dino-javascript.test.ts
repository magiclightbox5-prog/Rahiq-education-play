import { readFileSync } from "node:fs";
import { Script, runInNewContext } from "node:vm";
import { expect, it } from "vitest";

const html = readFileSync(new URL("../assets/dino-game/dino-game.html", import.meta.url), "utf8");
it("parses all dinosaur JavaScript without syntax errors", () => {
  const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)];
  expect(scripts.length).toBeGreaterThanOrEqual(2);
  for(const script of scripts) expect(() => new Script(script[1])).not.toThrow();
});
it("handles failed and successful audio sources without throwing", async () => {
  const from = html.indexOf("function voiceNames(i)");
  const to = html.indexOf("// The embedded game ships", from);
  expect(from).toBeGreaterThan(0);
  const attempts:string[] = [];
  class FakeAudio extends EventTarget {
    set src(url:string) {
      attempts.push(url);
      queueMicrotask(() => this.dispatchEvent(new Event(url.endsWith(".m4a") ? "canplay" : "error")));
    }
  }
  const voice = await runInNewContext(html.slice(from,to) + "\nprobeVoice(2)", {
    Audio:FakeAudio, setTimeout, clearTimeout,
  });
  expect(voice).toBeInstanceOf(FakeAudio);
  expect(attempts).toEqual(["teacher-2.webm","teacher-2.m4a"]);
});
