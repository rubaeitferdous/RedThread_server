import "dotenv/config";
import { MongoClient } from "mongodb";
import app from "./app.js";

const port = Number(process.env.PORT ?? 4000);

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
