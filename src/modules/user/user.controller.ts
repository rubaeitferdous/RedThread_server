import type { Request, Response } from "express";
import { z } from "zod";
import {
  findOwnProfile,
  findUserById,
  findUserRole,
  findUsers,
  hasAnotherActiveAdmin,
  saveRegisteredUser,
  updateOwnProfile,
  updateUserRole,
  updateUserStatus,
  searchActiveDonors,
} from "./user.service.js";

const profileSchema = z.object({
  email: z.string().email().max(254),
  name: z.string().trim().min(1).max(100),
  avatar: z.string().url().max(2048).or(z.literal("")),
  bloodGroup: z.enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]),
  district: z.string().trim().min(1).max(100),
  upazila: z.string().trim().min(1).max(100),
});

export async function registerUser(request: Request, response: Response): Promise<void> {
  if (!request.auth || request.body.email?.trim().toLowerCase() !== request.auth.email) {
    response.status(403).json({ message: "The profile email must match the authenticated account" });
    return;
  }

  const parsed = profileSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ message: "Invalid profile", issues: parsed.error.flatten().fieldErrors });
    return;
  }

  try {
    await saveRegisteredUser(parsed.data);
    response.status(201).json({ ok: true });
  } catch (error) {
    response.status(500).json({ message: "Could not save the user profile" });
    console.error("User profile sync failed", error);
  }
}

export async function getOwnRole(request: Request, response: Response): Promise<void> {
  const requestedEmail = request.params.email;
  if (!request.auth || typeof requestedEmail !== "string" || requestedEmail.toLowerCase() !== request.auth.email) {
    response.status(403).json({ message: "You can only request your own role" });
    return;
  }

  try {
    const user = await findUserRole(request.auth.email);
    if (!user) {
      response.status(404).json({ message: "User profile not found" });
      return;
    }
    response.json({ email: user.email, name: user.name, role: user.role, status: user.status });
  } catch (error) {
    response.status(500).json({ message: "Could not load the user role" });
    console.error("User role lookup failed", error);
  }
}

const profileUpdateSchema = z.object({
  name: z.string().trim().min(1).max(100),
  avatar: z.string().url().max(2048).or(z.literal("")),
  bloodGroup: z.enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]),
  district: z.string().trim().min(1).max(100),
  upazila: z.string().trim().min(1).max(100),
});

export async function getOwnProfile(request: Request, response: Response): Promise<void> {
  const requestedEmail = request.params.email;
  if (!request.auth || typeof requestedEmail !== "string" || requestedEmail.toLowerCase() !== request.auth.email) {
    response.status(403).json({ message: "You can only access your own profile" });
    return;
  }

  try {
    const profile = await findOwnProfile(request.auth.email);
    if (!profile) {
      response.status(404).json({ message: "User profile not found" });
      return;
    }
    response.json(profile);
  } catch (error) {
    response.status(500).json({ message: "Could not load the user profile" });
    console.error("User profile lookup failed", error);
  }
}

export async function updateProfile(request: Request, response: Response): Promise<void> {
  const requestedEmail = request.params.email;
  if (!request.auth || typeof requestedEmail !== "string" || requestedEmail.toLowerCase() !== request.auth.email) {
    response.status(403).json({ message: "You can only update your own profile" });
    return;
  }
  const parsed = profileUpdateSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ message: "Invalid profile", issues: parsed.error.flatten().fieldErrors });
    return;
  }

  try {
    const profile = await updateOwnProfile(request.auth.email, parsed.data);
    if (!profile) {
      response.status(404).json({ message: "User profile not found" });
      return;
    }
    response.json(profile);
  } catch (error) {
    response.status(500).json({ message: "Could not update the user profile" });
    console.error("User profile update failed", error);
  }
}

export async function getAllUsers(request: Request, response: Response): Promise<void> {
  const status = typeof request.query.status === "string" && ["active", "blocked"].includes(request.query.status)
    ? request.query.status as "active" | "blocked"
    : undefined;
  const page = Number.parseInt(typeof request.query.page === "string" ? request.query.page : "1", 10);
  const limit = Number.parseInt(typeof request.query.limit === "string" ? request.query.limit : "10", 10);
  try {
    response.json(await findUsers(status, page, limit));
  } catch (error) {
    response.status(500).json({ message: "Could not load users" });
  }
}

export async function setUserStatus(request: Request, response: Response): Promise<void> {
  if (typeof request.params.id !== "string" || !request.auth) {
    response.status(400).json({ message: "Invalid user ID" });
    return;
  }
  const parsed = z.object({ status: z.enum(["active", "blocked"]) }).safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ message: "Invalid user status" });
    return;
  }
  try {
    const target = await findUserById(request.params.id);
    if (!target) {
      response.status(404).json({ message: "User not found" });
      return;
    }
    if (target.email === request.auth.email && parsed.data.status === "blocked") {
      response.status(403).json({ message: "You cannot block your own admin account" });
      return;
    }
    if (target.role === "admin" && parsed.data.status === "blocked" && !(await hasAnotherActiveAdmin(request.params.id))) {
      response.status(409).json({ message: "At least one active admin must remain" });
      return;
    }
    const user = await updateUserStatus(request.params.id, parsed.data.status);
    if (!user) {
      response.status(404).json({ message: "User not found" });
      return;
    }
    response.json(user);
  } catch (error) {
    response.status(500).json({ message: "Could not update user status" });
  }
}

export async function setUserRole(request: Request, response: Response): Promise<void> {
  if (typeof request.params.id !== "string" || !request.auth) {
    response.status(400).json({ message: "Invalid user ID" });
    return;
  }
  const parsed = z.object({ role: z.enum(["donor", "volunteer", "admin"]) }).safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ message: "Invalid user role" });
    return;
  }
  try {
    const target = await findUserById(request.params.id);
    if (!target) {
      response.status(404).json({ message: "User not found" });
      return;
    }
    if (target.email === request.auth.email && parsed.data.role !== "admin") {
      response.status(403).json({ message: "You cannot demote your own admin account" });
      return;
    }
    if (target.role === "admin" && parsed.data.role !== "admin" && !(await hasAnotherActiveAdmin(request.params.id))) {
      response.status(409).json({ message: "At least one active admin must remain" });
      return;
    }
    const user = await updateUserRole(request.params.id, parsed.data.role);
    if (!user) {
      response.status(404).json({ message: "User not found" });
      return;
    }
    response.json(user);
  } catch (error) {
    response.status(500).json({ message: "Could not update user role" });
  }
}

export async function searchDonors(request: Request, response: Response): Promise<void> {
  const bloodGroup = typeof request.query.bloodGroup === "string" ? request.query.bloodGroup : undefined;
  const district = typeof request.query.district === "string" ? request.query.district : undefined;
  const upazila = typeof request.query.upazila === "string" ? request.query.upazila : undefined;

  if (bloodGroup && !["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].includes(bloodGroup)) {
    response.status(400).json({ message: "Invalid blood group" });
    return;
  }

  try {
    response.json(await searchActiveDonors(bloodGroup, district, upazila));
  } catch (error) {
    response.status(500).json({ message: "Could not search donors" });
  }
}

