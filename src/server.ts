import "dotenv/config";
import cors from "cors";
import express from "express";
import { MongoClient } from "mongodb";

const app = express();
const port = Number(process.env.PORT ?? 4000);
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

async function start() {
  const uri = process.env.MONGODB_URI;
  if (uri) {
    const client = new MongoClient(uri);
    await client.connect();
    console.log("Connected to MongoDB");
  } else {
    console.warn("MONGODB_URI is not set; starting without a database connection");
  }

  app.listen(port, () => console.log(`Red Thread API listening on port ${port}`));
}

start().catch((error: unknown) => {
  console.error("Server startup failed", error);
  process.exit(1);
});
