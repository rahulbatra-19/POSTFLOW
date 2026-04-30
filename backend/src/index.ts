import { env } from "./config/env.js";
import { createServer } from "./server.js";

const app = createServer();

const server = app.listen(env.PORT, () => {
  console.log(
    `[aipost-backend] listening on http://localhost:${env.PORT} (${env.NODE_ENV})`,
  );
});

function shutdown(signal: string): void {
  console.log(`\n[aipost-backend] received ${signal}, shutting down...`);
  server.close((err) => {
    if (err) {
      console.error("Error during shutdown:", err);
      process.exit(1);
    }
    process.exit(0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("unhandledRejection", (reason) => {
  console.error("[unhandledRejection]", reason);
});
process.on("uncaughtException", (err) => {
  console.error("[uncaughtException]", err);
});
