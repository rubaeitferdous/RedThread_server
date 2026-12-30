import type { Request, Response } from "express";
import Stripe from "stripe";
import { z } from "zod";
import { env } from "../../config/env.js";
import { usersCollection } from "../user/user.model.js";
import { findFunds, saveFund } from "./funding.service.js";


export async function getFunds(request: Request, response: Response): Promise<void> {
  if (!request.auth) {
    response.status(401).json({ message: "Authentication required" });
    return;
  }
  const page = Number.parseInt(typeof request.query.page === "string" ? request.query.page : "1", 10);
  const limit = Number.parseInt(typeof request.query.limit === "string" ? request.query.limit : "10", 10);
  try {
    response.json(await findFunds(request.auth.email, page, limit));
  } catch (error) {
    response.status(500).json({ message: "Could not load funding history" });
  }
}

export async function createCheckout(request: Request, response: Response): Promise<void> {
  if (!request.auth) {
    response.status(401).json({ message: "Authentication required" });
    return;
  }
  if (!env.stripeSecret) {
    response.status(503).json({ message: "Stripe is not configured" });
    return;
  }
  const parsed = z.object({ amount: z.number().int().min(1).max(100000) }).safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ message: "Funding amount must be a whole number" });
    return;
  }
  try {
    const user = await (await usersCollection()).findOne({ email: request.auth.email });
    if (!user) {
      response.status(403).json({ message: "User profile is not registered" });
      return;
    }
    const clientOrigin = env.clientOrigins[0] || "http://localhost:3000";
    const stripe = new Stripe(env.stripeSecret);
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: user.email,
      success_url: `${clientOrigin}/funding?success=1&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${clientOrigin}/funding?canceled=1`,
      line_items: [{
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: parsed.data.amount * 100,
          product_data: { name: "Red Thread community funding" },
        },
      }],
      metadata: { userId: user._id.toString(), userEmail: user.email, userName: user.name },
    });
    response.json({ url: session.url });
  } catch (error) {
    response.status(500).json({ message: "Could not create Stripe checkout" });
  }
}

export async function recordCheckout(request: Request, response: Response): Promise<void> {
  if (!request.auth) {
    response.status(401).json({ message: "Authentication required" });
    return;
  }
  if (!env.stripeSecret) {
    response.status(503).json({ message: "Stripe is not configured" });
    return;
  }
  const parsed = z.object({ sessionId: z.string().startsWith("cs_") }).safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ message: "Invalid Stripe checkout session" });
    return;
  }
  try {
    const stripe = new Stripe(env.stripeSecret);
    const session = await stripe.checkout.sessions.retrieve(parsed.data.sessionId);
    if (session.payment_status !== "paid" || session.status !== "complete") {
      response.status(409).json({ message: "Funding payment is not complete" });
      return;
    }
    const userEmail = session.metadata?.userEmail?.toLowerCase();
    if (!userEmail || userEmail !== request.auth.email) {
      response.status(403).json({ message: "This funding session belongs to another account" });
      return;
    }
    const amount = (session.amount_total ?? 0) / 100;
    if (!session.currency) {
      response.status(409).json({ message: "Funding currency is missing from the completed session" });
      return;
    }
    const created = await saveFund({
      userId: session.metadata?.userId || request.auth.userId,
      name: session.metadata?.userName || "Red Thread donor",
      email: userEmail,
      amount,
      transactionId: session.id,
      currency: session.currency,
      provider: "stripe",
      fundingDate: new Date(),
    });
    response.status(created ? 201 : 200).json({ ok: true, transactionId: session.id, amount });
  } catch (error) {
    response.status(500).json({ message: "Could not verify funding payment" });
  }
}
