import type { Request, Response } from "express";

export function donationRequestModuleNotReady(_request: Request, response: Response): void {
  response.status(501).json({ message: "Donation request endpoints are not implemented yet" });
}
