import type { NextFunction, Request, Response } from "express";
import { usersCollection } from "../modules/user/user.model.js";

export async function verifyActive(request: Request, response: Response, next: NextFunction): Promise<void> {
  if (!request.auth) {
    response.status(401).json({ message: "Authentication required" });
    return;
  }

  try {
    const user = await (await usersCollection()).findOne(
      { email: request.auth.email },
      { projection: { status: 1 } },
    );
    if (!user || user.status !== "active") {
      response.status(403).json({ message: "An active account is required for this action" });
      return;
    }
    next();
  } catch (error) {
    next(error);
  }
}
