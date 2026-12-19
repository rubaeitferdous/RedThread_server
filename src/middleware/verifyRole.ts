import type { NextFunction, Request, Response } from "express";
import type { UserRole } from "../modules/user/user.model.js";
import { usersCollection } from "../modules/user/user.model.js";

export function verifyRole(...allowedRoles: UserRole[]) {
  return async (request: Request, response: Response, next: NextFunction): Promise<void> => {
    if (!request.auth) {
      response.status(401).json({ message: "Authentication required" });
      return;
    }

    try {
      const user = await (await usersCollection()).findOne(
        { email: request.auth.email },
        { projection: { role: 1, status: 1 } },
      );
      if (!user) {
        response.status(403).json({ message: "User profile is not registered" });
        return;
      }
      if (!allowedRoles.includes(user.role)) {
        response.status(403).json({ message: "Insufficient role" });
        return;
      }
      next();
    } catch (error) {
      next(error);
    }
  };
}
