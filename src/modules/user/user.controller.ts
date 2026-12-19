import type { Request, Response } from "express";

export function userModuleNotReady(_request: Request, response: Response): void {
  response.status(501).json({ message: "User endpoints are not implemented yet" });
}
