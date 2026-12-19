import { usersCollection } from "./user.model.js";

export async function ensureUserIndexes(): Promise<void> {
  await (await usersCollection()).createIndex({ email: 1 }, { unique: true });
}
