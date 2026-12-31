import "dotenv/config";
import express from "express";
import { createServer } from "node:http";
import { existsSync } from "node:fs";
import path from "node:path";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { appRouter } from "../routers";
import { createContext } from "./context";

function findWebRoot() {
  const candidates = [path.resolve(process.cwd(), "dist/client"), path.resolve(process.cwd(), "dist")];
  return candidates.find((candidate) => existsSync(path.join(candidate, "index.html")));
}

async function startServer() {
  const webRoot = findWebRoot();
  if (!webRoot) {
    throw new Error("Web export is missing; run `pnpm build:web` before starting the server.");
  }

  const app = express();
  const server = createServer(app);
  app.disable("x-powered-by");
  app.use(express.json({ limit: "512kb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, timestamp: Date.now() });
  });

  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    }),
  );

  app.use(express.static(webRoot, { index: "index.html" }));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api/")) {
      res.status(404).json({ error: "not_found" });
      return;
    }
    res.sendFile(path.join(webRoot, "index.html"), (error) => {
      if (error) next(error);
    });
  });

  const port = Number.parseInt(process.env.PORT || "3000", 10);
  const host = process.env.HOST || (process.env.NODE_ENV === "production" ? "127.0.0.1" : "0.0.0.0");
  server.listen(port, host, () => {
    console.log(`[web] listening on ${host}:${port}`);
  });
}

startServer().catch((error) => {
  console.error("[web] failed to start", error instanceof Error ? error.message : "unknown error");
  process.exitCode = 1;
});
