import { createServer } from "http";
import { app } from "./app.js";
import { env } from "./config/env.js";
import { initSocket } from "./socket/index.js";
import { startAlertInfrastructure, shutdownAlertInfrastructure } from "./workers/alertWorker.js";

const httpServer = createServer(app);
initSocket(httpServer);

httpServer.listen(env.PORT, () => {
  console.info(`Maddesigner API http://localhost:${env.PORT}`);
  void startAlertInfrastructure();
});

async function shutdown() {
  await shutdownAlertInfrastructure();
  httpServer.close(() => process.exit(0));
}

process.on("SIGINT", () => void shutdown());
process.on("SIGTERM", () => void shutdown());
