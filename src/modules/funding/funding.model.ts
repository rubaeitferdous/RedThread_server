import type { Collection } from "mongodb";
import { getDatabase } from "../../config/db.js";

export interface Fund {
  userId: string;
  name: string;
  email: string;
  amount: number;
  transactionId: string;
  currency: string;
  provider: "stripe";
  fundingDate: Date;
}

export async function fundsCollection(): Promise<Collection<Fund>> {
  return (await getDatabase()).collection<Fund>("funds");
}
