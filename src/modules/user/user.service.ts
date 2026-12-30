import { usersCollection } from "./user.model.js";
import type { User } from "./user.model.js";

export async function ensureUserIndexes(): Promise<void> {
  await (await usersCollection()).createIndex({ email: 1 }, { unique: true });
  await (await usersCollection()).createIndex({ bloodGroup: 1, district: 1, upazila: 1, status: 1 });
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

export async function findOwnProfile(email: string) {
  return (await usersCollection()).findOne(
    { email: email.trim().toLowerCase() },
    {
      projection: {
        email: 1,
        name: 1,
        avatar: 1,
        bloodGroup: 1,
        district: 1,
        upazila: 1,
        role: 1,
        status: 1,
      },
    },
  );
}

export async function updateOwnProfile(
  email: string,
  profile: Pick<User, "name" | "avatar" | "bloodGroup" | "district" | "upazila">,
) {
  return (await usersCollection()).findOneAndUpdate(
    { email: email.trim().toLowerCase() },
    { $set: profile },
    {
      returnDocument: "after",
      projection: {
        email: 1,
        name: 1,
        avatar: 1,
        bloodGroup: 1,
        district: 1,
        upazila: 1,
        role: 1,
        status: 1,
      },
    },
  );
}

export async function findUsers(status?: "active" | "blocked", page = 1, limit = 10) {
  const users = await usersCollection();
  const filter: Record<string, unknown> = {};
  if (status) filter.status = status;
  const safeLimit = Math.min(Math.max(limit, 1), 50);
  const safePage = Math.max(page, 1);
  const [items, total] = await Promise.all([
    users.find(filter).sort({ createdAt: -1 }).skip((safePage - 1) * safeLimit).limit(safeLimit).toArray(),
    users.countDocuments(filter),
  ]);
  return { items, total, page: safePage, limit: safeLimit, pages: Math.max(1, Math.ceil(total / safeLimit)) };
}

export async function findUserById(id: string) {
  const { ObjectId } = await import("mongodb");
  if (!ObjectId.isValid(id)) return null;
  return (await usersCollection()).findOne({ _id: new ObjectId(id) });
}

export async function hasAnotherActiveAdmin(excludedId: string): Promise<boolean> {
  const { ObjectId } = await import("mongodb");
  if (!ObjectId.isValid(excludedId)) return false;
  return (await usersCollection()).countDocuments({
    _id: { $ne: new ObjectId(excludedId) },
    role: "admin",
    status: "active",
  }).then((count) => count > 0);
}

export async function updateUserStatus(id: string, status: "active" | "blocked") {
  const { ObjectId } = await import("mongodb");
  if (!ObjectId.isValid(id)) return null;
  const user = await (await usersCollection()).findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { status } },
    { returnDocument: "after" },
  );
  return user;
}

export async function updateUserRole(id: string, role: "donor" | "volunteer" | "admin") {
  const { ObjectId } = await import("mongodb");
  if (!ObjectId.isValid(id)) return null;
  const user = await (await usersCollection()).findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { role } },
    { returnDocument: "after" },
  );
  return user;
}

export async function searchActiveDonors(bloodGroup?: string, district?: string, upazila?: string) {
  const users = await usersCollection();
  const filter: Record<string, unknown> = {
    role: "donor",
    status: "active",
  };
  if (bloodGroup) filter.bloodGroup = bloodGroup;
  if (district) filter.district = district;
  if (upazila) filter.upazila = upazila;

  return users.find(filter, {
    projection: {
      name: 1,
      avatar: 1,
      bloodGroup: 1,
      district: 1,
      upazila: 1,
    },
  }).sort({ name: 1 }).limit(100).toArray();
}
