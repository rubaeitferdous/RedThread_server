import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { env } from "../config/env.js";

export interface AuthIdentity {
  userId: string;
  email: string;
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthIdentity;
    }
  }
}

export function verifyJWT(request: Request, response: Response, next: NextFunction): void {
  const authorization = request.header("authorization");
  const token = authorization?.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  const secret = env.jwtSecret;

  if (!token || !secret) {
    response.status(401).json({ message: "Authentication required" });
    return;
  }

  try {
    const decoded = jwt.verify(token, secret, { issuer: "red-thread-client" });
    if (typeof decoded === "string") throw new Error("Invalid token payload");
    const payload = decoded as JwtPayload;
    if (typeof payload.sub !== "string" || typeof payload.email !== "string") {
      response.status(401).json({ message: "Invalid authentication token" });
      return;
    }
    request.auth = { userId: payload.sub, email: payload.email.toLowerCase() };
    next();
  } catch {
    response.status(401).json({ message: "Invalid or expired authentication token" });
  }
}
