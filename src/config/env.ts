import "dotenv/config";

const port = Number(process.env.PORT ?? 4000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be a valid TCP port number");
}

const configuredOrigins = (process.env.CLIENT_ORIGIN ?? "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

export const env = {
  port,
  mongoUri: process.env.MONGODB_URI?.trim() || undefined,
  mongoDatabase: process.env.MONGODB_DB?.trim() || undefined,
  jwtSecret: process.env.JWT_SECRET?.trim() || undefined,
  stripeSecret: process.env.STRIPE_SECRET_KEY?.trim() || undefined,
  geminiApiKey: process.env.GEMINI_API_KEY?.trim() || undefined,
  geminiModel: process.env.GEMINI_MODEL?.trim() || "gemini-3.8-flash",
  clientOrigins:
    process.env.NODE_ENV === "production"
      ? configuredOrigins
      : [...new Set([...configuredOrigins, "http://localhost:3000"])],
};
