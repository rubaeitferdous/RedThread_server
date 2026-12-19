import { fundsCollection } from "./funding.model.js";

export async function ensureFundingIndexes(): Promise<void> {
  await (await fundsCollection()).createIndex({ transactionId: 1 }, { unique: true, sparse: true });
  await (await fundsCollection()).createIndex({ fundingDate: -1 });
}
