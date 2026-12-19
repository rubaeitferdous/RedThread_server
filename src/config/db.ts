import { Db, MongoClient } from "mongodb";
import { env } from "./env.js";

let client: MongoClient | undefined;
let databasePromise: Promise<Db> | undefined;

export function getDatabase(): Promise<Db> {
  if (!env.mongoUri) {
    return Promise.reject(new Error("MONGODB_URI is not configured"));
  }

  if (!databasePromise) {
    client = new MongoClient(env.mongoUri, {
      appName: "red-thread-api",
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 10_000,
    });
    databasePromise = client.connect().then(() => client!.db(env.mongoDatabase));
    databasePromise.catch(() => {
      databasePromise = undefined;
      client = undefined;
    });
  }

  return databasePromise;
}

export async function closeDatabase(): Promise<void> {
  const currentClient = client;
  client = undefined;
  databasePromise = undefined;
  await currentClient?.close();
}
