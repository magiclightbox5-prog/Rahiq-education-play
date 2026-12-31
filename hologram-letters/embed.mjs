// Run after vite build. The same offline document runs in Expo web and native WebView.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const here = dirname(fileURLToPath(import.meta.url));
const out = resolve(here, "../assets/letters");
mkdirSync(out, { recursive: true });
const read = (name) =>
  readFileSync(resolve(here, "dist/" + name.replace(/^\//, "")), "utf8");
const page = read("index.html")
  .replace(
    /<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/,
    (_, src) =>
      '<script type="module">' +
      read(src).replace(/<\/script/gi, "<\\/script") +
      "</script>",
  )
  .replace(
    /<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/,
    (_, src) => "<style>" + read(src) + "</style>",
  );
if (
  !page.includes('<script type="module">') ||
  !page.includes("<style>") ||
  page.includes('src="/assets/')
)
  throw new Error("Incomplete game bundle");
writeFileSync(
  resolve(out, "game.js"),
  "// Generated from hologram-letters.\nexport default " +
    JSON.stringify(page) +
    ";\n",
);
