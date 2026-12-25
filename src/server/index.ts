import { existsSync } from "node:fs";
import { createApp } from "./app.ts";
import { loadConfig } from "./config.ts";

if (existsSync(".env")) process.loadEnvFile(".env");

const config = loadConfig(process.env);
createApp(config).listen(config.port, () => {
  console.log(`Spiik is running on http://localhost:${config.port} in ${config.mode} mode`);
});
