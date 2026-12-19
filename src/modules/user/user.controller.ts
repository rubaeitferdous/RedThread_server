import type { Request, Response } from "express";
import { z } from "zod";
import { findOwnProfile, findUserRole, saveRegisteredUser, updateOwnProfile } from "./user.service.js";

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

export function userModuleNotReady(_request: Request, response: Response): void {
  response.status(501).json({ message: "User endpoints are not implemented yet" });
}
