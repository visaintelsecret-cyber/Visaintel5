import app from "./app.js";
import { config } from "./config.js";
import { logger } from "./lib/logger.js";

app.listen(config.port, () => {
  logger.info(`Visaintel API listening on port ${config.port}`, { nodeEnv: config.nodeEnv });
});
