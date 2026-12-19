import { donationRequestsCollection } from "./donationRequest.model.js";
import type { DonationRequest, DonationStatus } from "./donationRequest.model.js";
import { ObjectId } from "mongodb";

export async function ensureDonationRequestIndexes(): Promise<void> {
  await (await donationRequestsCollection()).createIndex({ requesterEmail: 1, createdAt: -1 });
  await (await donationRequestsCollection()).createIndex({ donationStatus: 1, createdAt: -1 });
}

export type CreateDonationRequest = Omit<DonationRequest, "_id" | "donationStatus" | "donorName" | "donorEmail" | "createdAt">;

export async function createDonationRequest(profile: CreateDonationRequest): Promise<DonationRequest & { _id: ObjectId }> {
  const requests = await donationRequestsCollection();
  const request: DonationRequest = { ...profile, donationStatus: "pending", createdAt: new Date() };
  const result = await requests.insertOne(request);
  return { ...request, _id: result.insertedId };
}

export async function findOwnRequests(email: string, status?: string, page = 1, limit = 10) {
  const requests = await donationRequestsCollection();
  const filter: Record<string, unknown> = { requesterEmail: email.toLowerCase() };
  if (status) filter.donationStatus = status;
  const safeLimit = Math.min(Math.max(limit, 1), 50);
  const safePage = Math.max(page, 1);
  const [items, total] = await Promise.all([
    requests.find(filter).sort({ createdAt: -1 }).skip((safePage - 1) * safeLimit).limit(safeLimit).toArray(),
    requests.countDocuments(filter),
  ]);
  return { items, total, page: safePage, limit: safeLimit, pages: Math.max(1, Math.ceil(total / safeLimit)) };
}

export async function findRecentOwnRequests(email: string, limit = 3) {
  const requests = await donationRequestsCollection();
  return requests.find({ requesterEmail: email.toLowerCase() }).sort({ createdAt: -1 }).limit(limit).toArray();
}

export async function findAllRequests(status?: string, page = 1, limit = 10) {
  const requests = await donationRequestsCollection();
  const filter: Record<string, unknown> = {};
  if (status) filter.donationStatus = status;
  const safeLimit = Math.min(Math.max(limit, 1), 50);
  const safePage = Math.max(page, 1);
  const [items, total] = await Promise.all([
    requests.find(filter).sort({ createdAt: -1 }).skip((safePage - 1) * safeLimit).limit(safeLimit).toArray(),
    requests.countDocuments(filter),
  ]);
  return { items, total, page: safePage, limit: safeLimit, pages: Math.max(1, Math.ceil(total / safeLimit)) };
}

export async function findPublicPendingRequests() {
  const requests = await donationRequestsCollection();
  return requests.find({ donationStatus: "pending" }).sort({ createdAt: -1 }).toArray();
}

export async function findRequestById(id: string) {
  if (!ObjectId.isValid(id)) return null;
  return (await donationRequestsCollection()).findOne({ _id: new ObjectId(id) });
}

export async function updateOwnedRequest(id: string, email: string, profile: Partial<CreateDonationRequest>, admin: boolean) {
  if (!ObjectId.isValid(id)) return null;
  const requests = await donationRequestsCollection();
  const filter: Record<string, unknown> = { _id: new ObjectId(id) };
  if (!admin) filter.requesterEmail = email.toLowerCase();
  return requests.findOneAndUpdate(filter, { $set: profile }, { returnDocument: "after" });
}

export async function deleteOwnedRequest(id: string, email: string, admin: boolean) {
  if (!ObjectId.isValid(id)) return false;
  const requests = await donationRequestsCollection();
  const filter: Record<string, unknown> = { _id: new ObjectId(id) };
  if (!admin) filter.requesterEmail = email.toLowerCase();
  return (await requests.deleteOne(filter)).deletedCount === 1;
}

export async function updateRequestStatus(id: string, email: string, status: DonationStatus, role: "donor" | "volunteer" | "admin") {
  if (!ObjectId.isValid(id)) return null;
  const requests = await donationRequestsCollection();
  const filter: Record<string, unknown> = { _id: new ObjectId(id) };
  if (role === "donor") filter.requesterEmail = email.toLowerCase();
  const request = await requests.findOne(filter);
  if (!request) return null;
  if (role === "donor" && !(request.donationStatus === "inprogress" && (status === "done" || status === "canceled"))) return null;
  return requests.findOneAndUpdate(filter, { $set: { donationStatus: status } }, { returnDocument: "after" });
}

export async function donateToRequest(id: string, donorName: string, donorEmail: string) {
  if (!ObjectId.isValid(id)) return null;
  const requests = await donationRequestsCollection();
  const result = await requests.findOneAndUpdate(
    { _id: new ObjectId(id), donationStatus: "pending", requesterEmail: { $ne: donorEmail.toLowerCase() } },
    { $set: { donationStatus: "inprogress", donorName, donorEmail: donorEmail.toLowerCase() } },
    { returnDocument: "after" },
  );
  return result;
}
