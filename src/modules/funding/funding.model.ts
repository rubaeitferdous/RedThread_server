import type { Collection } from "mongodb";
import { getDatabase } from "../../config/db.js";

export interface Fund {
  name: string;
  email: string;
  amount: number;
  transactionId: string;
  fundingDate: Date;
}

export async function fundsCollection(): Promise<Collection<Fund>> {
  return (await getDatabase()).collection<Fund>("funds");
}
