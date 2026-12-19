import "dotenv/config";
import { getDatabase } from "./config/db.js";
import { env } from "./config/env.js";
import { ensureDonationRequestIndexes } from "./modules/donationRequest/donationRequest.service.js";
import { ensureFundingIndexes } from "./modules/funding/funding.service.js";
import { ensureUserIndexes } from "./modules/user/user.service.js";
import app from "./app.js";

async function start() {
  await getDatabase();
  await Promise.all([ensureUserIndexes(), ensureDonationRequestIndexes(), ensureFundingIndexes()]);
  console.log("Connected to MongoDB and ensured collection indexes");

  app.listen(env.port, () => console.log(`Red Thread API listening on port ${env.port}`));
}

start().catch((error: unknown) => {
  console.error("Server startup failed", error);
  process.exit(1);
});
