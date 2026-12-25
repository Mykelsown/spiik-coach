import { existsSync } from "node:fs";
import path from "node:path";
import express from "express";
import type { Config } from "./config.ts";

export function createApp(config: Config) {
  const app = express();
  app.disable("x-powered-by");

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, mode: config.mode });
  });

  // One server and one link: the built page is served from here too.
  const dist = path.resolve("dist");
  if (existsSync(dist)) app.use(express.static(dist));

  return app;
}
