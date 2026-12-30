import type { Request, Response } from "express";
import { z } from "zod";
import { usersCollection } from "../user/user.model.js";
import {
  createDonationRequest,
  deleteOwnedRequest,
  donateToRequest,
  findAllRequests,
  findOwnRequests,
  findPublicPendingRequests,
  findRecentOwnRequests,
  findRequestById,
  updateOwnedRequest,
  updateRequestStatus,
} from "./donationRequest.service.js";

const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;

const createSchema = z.object({
  recipientName: z.string().trim().min(1).max(100),
  recipientDistrict: z.string().trim().min(1).max(100),
  recipientUpazila: z.string().trim().min(1).max(100),
  hospitalName: z.string().trim().min(1).max(150),
  fullAddress: z.string().trim().min(1).max(300),
  bloodGroup: z.enum(bloodGroups),
  donationDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
    const date = new Date(`${value}T00:00:00Z`);
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value && date >= today;
  }, "Donation date must be today or later"),
  donationTime: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),
  requestMessage: z.string().trim().min(1).max(2000),
});

async function isAdmin(email: string) {
  const user = await (await usersCollection()).findOne({ email }, { projection: { role: 1 } });
  return user?.role === "admin";
}

export async function createRequest(request: Request, response: Response): Promise<void> {
  if (!request.auth) {
    response.status(401).json({ message: "Authentication required" });
    return;
  }
  const parsed = createSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ message: "Invalid donation request", issues: parsed.error.flatten().fieldErrors });
    return;
  }
  try {
    const user = await (await usersCollection()).findOne({ email: request.auth.email });
    if (!user) {
      response.status(403).json({ message: "User profile is not registered" });
      return;
    }
    const created = await createDonationRequest({
      requesterId: user._id.toString(),
      requesterName: user.name,
      requesterEmail: user.email,
      ...parsed.data,
    });
    response.status(201).json(created);
  } catch (error) {
    response.status(500).json({ message: "Could not create the donation request" });
    console.error("Donation request creation failed", error);
  }
}

export async function getRecentRequests(request: Request, response: Response): Promise<void> {
  if (!request.auth) {
    response.status(401).json({ message: "Authentication required" });
    return;
  }
  try {
    response.json(await findRecentOwnRequests(request.auth.email, 3));
  } catch (error) {
    response.status(500).json({ message: "Could not load recent requests" });
  }
}

export async function getPublicRequests(_request: Request, response: Response): Promise<void> {
  try {
    response.json(await findPublicPendingRequests());
  } catch (error) {
    response.status(500).json({ message: "Could not load public donation requests" });
  }
}

export async function getMyRequests(request: Request, response: Response): Promise<void> {
  if (!request.auth) {
    response.status(401).json({ message: "Authentication required" });
    return;
  }
  const status = typeof request.query.status === "string" && ["pending", "inprogress", "done", "canceled"].includes(request.query.status)
    ? request.query.status
    : undefined;
  const page = Number.parseInt(typeof request.query.page === "string" ? request.query.page : "1", 10);
  const limit = Number.parseInt(typeof request.query.limit === "string" ? request.query.limit : "10", 10);
  try {
    response.json(await findOwnRequests(request.auth.email, status, page, limit));
  } catch (error) {
    response.status(500).json({ message: "Could not load donation requests" });
  }
}

export async function getAllRequests(request: Request, response: Response): Promise<void> {
  const status = typeof request.query.status === "string" && ["pending", "inprogress", "done", "canceled"].includes(request.query.status)
    ? request.query.status
    : undefined;
  const page = Number.parseInt(typeof request.query.page === "string" ? request.query.page : "1", 10);
  const limit = Number.parseInt(typeof request.query.limit === "string" ? request.query.limit : "10", 10);
  try {
    response.json(await findAllRequests(status, page, limit));
  } catch (error) {
    response.status(500).json({ message: "Could not load all donation requests" });
  }
}

export async function getRequest(request: Request, response: Response): Promise<void> {
  if (!request.auth) {
    response.status(401).json({ message: "Authentication required" });
    return;
  }
  if (typeof request.params.id !== "string") {
    response.status(400).json({ message: "Invalid donation request ID" });
    return;
  }
  try {
    const result = await findRequestById(request.params.id);
    if (!result) {
      response.status(404).json({ message: "Donation request not found" });
      return;
    }
    response.json(result);
  } catch (error) {
    response.status(500).json({ message: "Could not load the donation request" });
  }
}

export async function updateRequest(request: Request, response: Response): Promise<void> {
  if (!request.auth) {
    response.status(401).json({ message: "Authentication required" });
    return;
  }
  if (typeof request.params.id !== "string") {
    response.status(400).json({ message: "Invalid donation request ID" });
    return;
  }
  const parsed = createSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ message: "Invalid donation request", issues: parsed.error.flatten().fieldErrors });
    return;
  }
  try {
    const admin = await isAdmin(request.auth.email);
    const result = await updateOwnedRequest(request.params.id, request.auth.email, parsed.data, admin);
    if (!result) {
      response.status(404).json({ message: "Donation request not found or cannot be updated" });
      return;
    }
    response.json(result);
  } catch (error) {
    response.status(500).json({ message: "Could not update the donation request" });
  }
}

export async function deleteRequest(request: Request, response: Response): Promise<void> {
  if (!request.auth) {
    response.status(401).json({ message: "Authentication required" });
    return;
  }
  if (typeof request.params.id !== "string") {
    response.status(400).json({ message: "Invalid donation request ID" });
    return;
  }
  try {
    const deleted = await deleteOwnedRequest(request.params.id, request.auth.email, await isAdmin(request.auth.email));
    if (!deleted) {
      response.status(404).json({ message: "Donation request not found or cannot be deleted" });
      return;
    }
    response.status(204).send();
  } catch (error) {
    response.status(500).json({ message: "Could not delete the donation request" });
  }
}

export async function changeRequestStatus(request: Request, response: Response): Promise<void> {
  if (!request.auth) {
    response.status(401).json({ message: "Authentication required" });
    return;
  }
  if (typeof request.params.id !== "string") {
    response.status(400).json({ message: "Invalid donation request ID" });
    return;
  }
  const parsed = z.object({ donationStatus: z.enum(["pending", "inprogress", "done", "canceled"]) }).safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ message: "Invalid donation status" });
    return;
  }
  try {
    const user = await (await usersCollection()).findOne({ email: request.auth.email }, { projection: { role: 1 } });
    if (!user) {
      response.status(403).json({ message: "User profile is not registered" });
      return;
    }
    const result = await updateRequestStatus(request.params.id, request.auth.email, parsed.data.donationStatus, user.role);
    if (!result) {
      response.status(409).json({ message: "Status change is not allowed" });
      return;
    }
    response.json(result);
  } catch (error) {
    response.status(500).json({ message: "Could not update the donation status" });
  }
}

export async function donateRequest(request: Request, response: Response): Promise<void> {
  if (!request.auth) {
    response.status(401).json({ message: "Authentication required" });
    return;
  }
  if (typeof request.params.id !== "string") {
    response.status(400).json({ message: "Invalid donation request ID" });
    return;
  }
  try {
    const donor = await (await usersCollection()).findOne(
      { email: request.auth.email },
      { projection: { name: 1, email: 1, status: 1 } },
    );
    if (!donor) {
      response.status(403).json({ message: "User profile is not registered" });
      return;
    }
    if (donor.status !== "active") {
      response.status(403).json({ message: "Blocked accounts cannot donate" });
      return;
    }
    const result = await donateToRequest(request.params.id, donor._id.toString(), donor.name, donor.email);
    if (!result) {
      response.status(409).json({ message: "Donation request is no longer pending" });
      return;
    }
    response.json(result);
  } catch (error) {
    response.status(500).json({ message: "Could not confirm the donation" });
  }
}

