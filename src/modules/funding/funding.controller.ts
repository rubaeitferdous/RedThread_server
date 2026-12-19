import type { Request, Response } from "express";

export function fundingModuleNotReady(_request: Request, response: Response): void {
  response.status(501).json({ message: "Funding endpoints are not implemented yet" });
}
