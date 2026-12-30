import { donationRequestsCollection } from "./donationRequest.model.js";
import type { DonationRequest, DonationStatus } from "./donationRequest.model.js";
import { ObjectId } from "mongodb";

export async function ensureDonationRequestIndexes(): Promise<void> {
  await (await donationRequestsCollection()).createIndex({ requesterId: 1, createdAt: -1 });
  await (await donationRequestsCollection()).createIndex({ donationStatus: 1, createdAt: -1 });
}

export type CreateDonationRequest = Omit<DonationRequest, "_id" | "donationStatus" | "donorId" | "donorName" | "donorEmail" | "createdAt" | "updatedAt">;

export async function createDonationRequest(profile: CreateDonationRequest): Promise<DonationRequest & { _id: ObjectId }> {
  const requests = await donationRequestsCollection();
  const now = new Date();
  const request: DonationRequest = { ...profile, donationStatus: "pending", createdAt: now, updatedAt: now };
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
  return requests.find(
    { donationStatus: "pending" },
    {
      projection: {
        requesterName: 1,
        recipientName: 1,
        recipientDistrict: 1,
        recipientUpazila: 1,
        hospitalName: 1,
        bloodGroup: 1,
        donationDate: 1,
        donationTime: 1,
        donationStatus: 1,
        createdAt: 1,
      },
    },
  ).sort({ createdAt: -1 }).toArray();
}

export type RequestActivityPeriod = "daily" | "weekly" | "monthly";
export type RequestActivityPoint = { period: string; count: number };

export async function getRequestActivity(): Promise<Record<RequestActivityPeriod, RequestActivityPoint[]>> {
  const requests = await donationRequestsCollection();
  const now = new Date();
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const daysSinceMonday = (today.getUTCDay() + 6) % 7;
  const thisMonday = new Date(today);
  thisMonday.setUTCDate(today.getUTCDate() - daysSinceMonday);
  const monthStart = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));

  async function aggregate(unit: "day" | "week" | "month", start: Date, startOfWeek?: "monday") {
    const rows = await requests.aggregate<{ _id: Date; count: number }>([
      { $match: { createdAt: { $type: "date", $gte: start } } },
      {
        $group: {
          _id: { $dateTrunc: { date: "$createdAt", unit, timezone: "UTC", ...(startOfWeek ? { startOfWeek } : {}) } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]).toArray();
    return new Map(rows.map((row) => [new Date(row._id).toISOString().slice(0, 10), row.count]));
  }

  const dailyStart = new Date(today);
  dailyStart.setUTCDate(today.getUTCDate() - 6);
  const weeklyStart = new Date(thisMonday);
  weeklyStart.setUTCDate(thisMonday.getUTCDate() - 7 * 7);
  const monthlyStart = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 11, 1));
  const [dailyCounts, weeklyCounts, monthlyCounts] = await Promise.all([
    aggregate("day", dailyStart),
    aggregate("week", weeklyStart, "monday"),
    aggregate("month", monthlyStart),
  ]);

  return {
    daily: Array.from({ length: 7 }, (_, index) => {
      const date = new Date(dailyStart);
      date.setUTCDate(dailyStart.getUTCDate() + index);
      const period = date.toISOString().slice(0, 10);
      return { period, count: dailyCounts.get(period) ?? 0 };
    }),
    weekly: Array.from({ length: 8 }, (_, index) => {
      const date = new Date(weeklyStart);
      date.setUTCDate(weeklyStart.getUTCDate() + index * 7);
      const period = date.toISOString().slice(0, 10);
      return { period, count: weeklyCounts.get(period) ?? 0 };
    }),
    monthly: Array.from({ length: 12 }, (_, index) => {
      const date = new Date(Date.UTC(monthlyStart.getUTCFullYear(), monthlyStart.getUTCMonth() + index, 1));
      const period = date.toISOString().slice(0, 10);
      return { period, count: monthlyCounts.get(period) ?? 0 };
    }),
  };
}

export async function findRequestById(id: string) {
  if (!ObjectId.isValid(id)) return null;
  return (await donationRequestsCollection()).findOne({ _id: new ObjectId(id) });
}

export async function updateOwnedRequest(id: string, email: string, profile: Partial<CreateDonationRequest>, admin: boolean) {
  if (!ObjectId.isValid(id)) return null;
  const requests = await donationRequestsCollection();
  const filter: Record<string, unknown> = { _id: new ObjectId(id) };
  if (admin) filter.donationStatus = { $in: ["pending", "inprogress"] };
  else {
    filter.requesterEmail = email.toLowerCase();
    filter.donationStatus = "pending";
  }
  return requests.findOneAndUpdate(filter, { $set: { ...profile, updatedAt: new Date() } }, { returnDocument: "after" });
}

export async function deleteOwnedRequest(id: string, email: string, admin: boolean) {
  if (!ObjectId.isValid(id)) return false;
  const requests = await donationRequestsCollection();
  const filter: Record<string, unknown> = { _id: new ObjectId(id) };
  if (!admin) {
    filter.requesterEmail = email.toLowerCase();
    filter.donationStatus = { $in: ["pending", "done", "canceled"] };
  }
  return (await requests.deleteOne(filter)).deletedCount === 1;
}

export async function updateRequestStatus(id: string, email: string, status: DonationStatus, role: "donor" | "volunteer" | "admin") {
  if (!ObjectId.isValid(id)) return null;
  const requests = await donationRequestsCollection();
  const filter: Record<string, unknown> = { _id: new ObjectId(id) };
  const allowedFrom: DonationStatus[] = status === "canceled"
    ? ["pending", "inprogress"]
    : status === "done"
      ? ["inprogress"]
      : [];
  if (!allowedFrom.length) return null;
  filter.donationStatus = { $in: allowedFrom };
  if (role === "donor") filter.requesterEmail = email.toLowerCase();
  return requests.findOneAndUpdate(
    filter,
    { $set: { donationStatus: status, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
}

export async function donateToRequest(id: string, donorId: string, donorName: string, donorEmail: string) {
  if (!ObjectId.isValid(id)) return null;
  const requests = await donationRequestsCollection();
  const result = await requests.findOneAndUpdate(
    { _id: new ObjectId(id), donationStatus: "pending", requesterEmail: { $ne: donorEmail.toLowerCase() } },
    { $set: { donationStatus: "inprogress", donorId, donorName, donorEmail: donorEmail.toLowerCase(), updatedAt: new Date() } },
    { returnDocument: "after" },
  );
  return result;
}
