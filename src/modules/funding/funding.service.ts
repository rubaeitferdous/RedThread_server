import { fundsCollection } from "./funding.model.js";
import type { Fund } from "./funding.model.js";

export async function ensureFundingIndexes(): Promise<void> {
  await (await fundsCollection()).createIndex({ transactionId: 1 }, { unique: true, sparse: true });
  await (await fundsCollection()).createIndex({ fundingDate: -1 });
}

export async function findFunds(email: string, page = 1, limit = 10) {
  const funds = await fundsCollection();
  const safeLimit = Math.min(Math.max(limit, 1), 50);
  const safePage = Math.max(page, 1);
  const filter = { email: email.toLowerCase() };
  const [items, total] = await Promise.all([
    funds.find(filter).sort({ fundingDate: -1 }).skip((safePage - 1) * safeLimit).limit(safeLimit).toArray(),
    funds.countDocuments(filter),
  ]);
  return { items, total, page: safePage, limit: safeLimit, pages: Math.max(1, Math.ceil(total / safeLimit)) };
}

export async function saveFund(fund: Fund) {
  const result = await (await fundsCollection()).updateOne(
    { transactionId: fund.transactionId },
    { $setOnInsert: fund },
    { upsert: true },
  );
  return result.upsertedCount === 1;
}
