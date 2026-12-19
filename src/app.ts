import cors from "cors";
import express from "express";

const app = express();
const allowedOrigins = (process.env.CLIENT_ORIGIN ?? "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim());

app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: "1mb" }));

app.get("/", (_request, response) => {
  response.json({ ok: true, name: "Red Thread API" });
});

app.get("/health", (_request, response) => {
  response.json({ ok: true, database: process.env.MONGODB_URI ? "configured" : "not configured" });
});

export default app;
