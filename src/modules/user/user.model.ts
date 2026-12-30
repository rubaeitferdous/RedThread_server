import type { Collection } from "mongodb";
import { getDatabase } from "../../config/db.js";

export type UserRole = "donor" | "volunteer" | "admin";
export type UserStatus = "active" | "blocked";

export interface User {
  email: string;
  name: string;
  avatar: string;
  bloodGroup: "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";
  district: string;
  upazila: string;
  role: UserRole;
  status: UserStatus;
  createdAt: Date;
}

export async function usersCollection(): Promise<Collection<User>> {
  // Better Auth owns the identity document in `user`; the API extends that
  // same document with profile, role, and status fields.
  return (await getDatabase()).collection<User>("user");
}
