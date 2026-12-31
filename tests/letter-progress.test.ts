import { expect, it, vi, beforeEach } from "vitest";
const values = vi.hoisted(() => new Map<string, string>());
vi.mock("@react-native-async-storage/async-storage", () => ({
  default: {
    getItem: async (key: string) => values.get(key),
    setItem: async (key: string, raw: string) => {
      values.set(key, raw);
    },
  },
}));
import {
  readLetters,
  receiveLetters,
  letterList,
} from "../lib/letter-progress";
beforeEach(() => values.clear());
it("keeps all 28 Arabic letters and ignores duplicates and invalid values", () => {
  const alphabet = "ابتثجحخدذرزسشصضطظعغفقكلمنهوي";
  expect(letterList([...alphabet, "ا", "ظ", "T", 1])).toHaveLength(28);
});
it("restores and resets only the letter collection", async () => {
  values.set("noorbox.play-progress.v1", "untouched");
  receiveLetters(
    JSON.stringify({ type: "rahiq.letters", learned: ["ب", "ا", "ب"] }),
  );
  expect(await readLetters()).toEqual(["ا", "ب"]);
  receiveLetters(JSON.stringify({ type: "rahiq.letters", learned: [] }));
  expect(await readLetters()).toEqual([]);
  expect(values.get("noorbox.play-progress.v1")).toBe("untouched");
});
it("ignores other games and unreadable messages", async () => {
  receiveLetters(JSON.stringify({ type: "rahiq.letters", learned: ["م"] }));
  receiveLetters("bad");
  receiveLetters(JSON.stringify({ type: "other", learned: ["ت"] }));
  expect(await readLetters()).toEqual(["م"]);
});
it("preserves both alphabets independently and rejects a stale language message", async () => {
  receiveLetters(JSON.stringify({type:"rahiq.letters",language:"ar",learned:["ب"]}), "ar");
  receiveLetters(JSON.stringify({type:"rahiq.letters",language:"en",learned:[..."ABCDEFGHIJKLMNOPQRSTUVWXYZ","ب","A"]}), "en");
  expect(await readLetters("en")).toEqual([..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"]);
  expect(await readLetters("ar")).toEqual(["ب"]);
  receiveLetters(JSON.stringify({type:"rahiq.letters",language:"ar",learned:[]}), "en");
  expect(await readLetters("en")).toHaveLength(26);
  receiveLetters(JSON.stringify({type:"rahiq.letters",language:"en",learned:[]}), "en");
  expect(await readLetters("ar")).toEqual(["ب"]);
});
