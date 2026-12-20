import cors from "cors";
import express from "express";
import { getDatabase } from "./config/db.js";
import { env } from "./config/env.js";
import donationRequestRouter from "./modules/donationRequest/donationRequest.route.js";
import { ensureDonationRequestIndexes } from "./modules/donationRequest/donationRequest.service.js";
import fundingRouter from "./modules/funding/funding.route.js";
import { ensureFundingIndexes } from "./modules/funding/funding.service.js";
import userRouter from "./modules/user/user.route.js";
import { ensureUserIndexes } from "./modules/user/user.service.js";
import { verifyJWT } from "./middleware/verifyJWT.js";
import { verifyRole } from "./middleware/verifyRole.js";
import { usersCollection } from "./modules/user/user.model.js";
import { donationRequestsCollection } from "./modules/donationRequest/donationRequest.model.js";
import { fundsCollection } from "./modules/funding/funding.model.js";
import chatbotRouter from "./modules/chatbot/chatbot.route.js";

const app = express();

app.use(cors({ origin: env.clientOrigins }));
app.use(express.json({ limit: "1mb" }));

app.get("/", (_request, response) => {
  response.json({ ok: true, name: "Red Thread API" });
});

app.get("/health", (_request, response) => {
  void Promise.all([
    getDatabase(),
    ensureUserIndexes(),
    ensureDonationRequestIndexes(),
    ensureFundingIndexes(),
  ]).then(
    () => response.json({ ok: true, database: "connected" }),
    () => response.status(503).json({ ok: false, database: "unavailable" }),
  );
});

app.get("/stats", verifyJWT, verifyRole("admin", "volunteer"), async (_request, response) => {
  try {
    const [totalUsers, totalRequests, funding] = await Promise.all([
      (await usersCollection()).countDocuments({ role: "donor" }),
      (await donationRequestsCollection()).countDocuments(),
      (await fundsCollection()).aggregate<{ total: number }>([
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]).toArray(),
    ]);
    response.json({
      totalUsers,
      totalFunding: funding[0]?.total ?? 0,
      totalRequests,
    });
  } catch (error) {
    response.status(500).json({ message: "Could not load platform statistics" });
  }
});

app.use("/users", userRouter);
app.use("/donation-requests", donationRequestRouter);
app.use("/funds", fundingRouter);
app.use("/chatbot", chatbotRouter);

app.use((_request, response) => {
  response.status(404).json({ message: "Route not found" });
});

export default app;
