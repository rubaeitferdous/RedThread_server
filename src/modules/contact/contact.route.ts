import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { getDatabase } from "../../config/db.js";

const router = Router();
const limiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Too many messages. Please try again later." },
});
const contactSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(254),
  message: z.string().trim().min(10).max(3000),
});

export async function ensureContactIndexes(): Promise<void> {
  await (await getDatabase()).collection("contactMessages").createIndex({ createdAt: -1 });
}

router.post("/", limiter, async (request, response) => {
  const parsed = contactSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ message: "Enter a valid name, email, and message of at least 10 characters." });
    return;
  }
  try {
    await (await getDatabase()).collection("contactMessages").insertOne({
      ...parsed.data,
      createdAt: new Date(),
    });
    response.status(201).json({ message: "Your message has been received. Thank you for contacting Red Thread." });
  } catch {
    response.status(503).json({ message: "Messages are temporarily unavailable. Please try again shortly." });
  }
});

export default router;
