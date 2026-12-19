import { donationRequestsCollection } from "./donationRequest.model.js";

export async function ensureDonationRequestIndexes(): Promise<void> {
  await (await donationRequestsCollection()).createIndex({ requesterEmail: 1, createdAt: -1 });
  await (await donationRequestsCollection()).createIndex({ donationStatus: 1, createdAt: -1 });
}
