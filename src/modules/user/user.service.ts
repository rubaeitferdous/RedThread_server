import { usersCollection } from "./user.model.js";
import type { User } from "./user.model.js";

export async function ensureUserIndexes(): Promise<void> {
  await (await usersCollection()).createIndex({ email: 1 }, { unique: true });
}

export type RegisterUserProfile = Pick<User, "email" | "name" | "avatar" | "bloodGroup" | "district" | "upazila">;

export async function saveRegisteredUser(profile: RegisterUserProfile): Promise<void> {
  const users = await usersCollection();
  const email = profile.email.trim().toLowerCase();
  const { name, avatar, bloodGroup, district, upazila } = profile;

  await users.updateOne(
    { email },
    {
      $set: { name, avatar, bloodGroup, district, upazila },
      $setOnInsert: { email, role: "donor", status: "active", createdAt: new Date() },
    },
    { upsert: true },
  );
}

export async function findUserRole(email: string) {
  return (await usersCollection()).findOne(
    { email: email.trim().toLowerCase() },
    { projection: { role: 1, status: 1, name: 1, email: 1 } },
  );
}
