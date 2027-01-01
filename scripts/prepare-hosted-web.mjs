// Prepare the Expo single-page export for static hosts. The Metro runtime
// must start before the application's deferred chunks, including under a
// repository base path such as /Rahiq-education-play.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const root = "dist";
const dir = join(root, "_expo/static/js/web");
const scripts = readdirSync(dir).filter(
  name => name.startsWith("__expo-metro-runtime-") && name.endsWith(".js"),
);
if (scripts.length !== 1) {
  throw new Error("Expected exactly one Metro runtime in the web export");
}
const runtime = readFileSync(join(dir, scripts[0]), "utf8");
if (/<\/script/i.test(runtime)) throw new Error("Unsafe Metro runtime script");

let html = readFileSync(join(root, "index.html"), "utf8");
if (!html.includes(runtime)) {
  const tags = [...html.matchAll(/<script\b[^>]*\bsrc=(["'])([^"']+)\1[^>]*>\s*<\/script>/gi)];
  const tag = tags.find(([, , src]) => src.endsWith("/" + scripts[0]));
  if (!tag) throw new Error("Metro bootstrap not present in exported HTML");
  html = html.replace(tag[0], () => "<script>" + runtime + "</script>");
}

// A static host can serve these route aliases without an Express server.
// 404.html also lets GitHub Pages handle client-side routes on direct visits.
for (const name of [
  "index", "404", "curriculum", "family-games", "assembly-games",
  "light-coloring", "play", "rahiq-letters", "saved", "sound-settings",
  "oauth/callback", "dev/theme-lab",
]) {
  const file = join(root, name + ".html");
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}
