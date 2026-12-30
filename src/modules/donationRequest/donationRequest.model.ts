import type { Collection } from "mongodb";
import type { ObjectId } from "mongodb";
import { getDatabase } from "../../config/db.js";

export type DonationStatus = "pending" | "inprogress" | "done" | "canceled";

export interface DonationRequest {
  _id?: ObjectId;
  requesterId?: string;
  requesterName: string;
  requesterEmail: string;
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddress: string;
  bloodGroup: "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";
  donationDate: string;
  donationTime: string;
  requestMessage: string;
  donationStatus: DonationStatus;
  donorId?: string;
  donorName?: string;
  donorEmail?: string;
  createdAt: Date;
  updatedAt?: Date;
}

export async function donationRequestsCollection(): Promise<Collection<DonationRequest>> {
  return (await getDatabase()).collection<DonationRequest>("donationRequests");
}
