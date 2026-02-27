import jwt from "jsonwebtoken";
import { config } from "../config.js";
import type { JwtPayload, UserRole } from "../types/auth.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const accessOptions = { expiresIn: config.jwt.accessExpiry } as any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const refreshOptions = { expiresIn: config.jwt.refreshExpiry } as any;

export function signAccessToken(userId: string, email: string, role: UserRole): string {
  const payload: Omit<JwtPayload, "iat" | "exp"> = {
    sub: userId,
    email,
    role,
    type: "access",
  };
  return jwt.sign(payload, config.jwt.secret, accessOptions);
}

export function signRefreshToken(userId: string, email: string, role: UserRole): string {
  const payload: Omit<JwtPayload, "iat" | "exp"> = {
    sub: userId,
    email,
    role,
    type: "refresh",
  };
  return jwt.sign(payload, config.jwt.secret, refreshOptions);
}

export function verifyAccessToken(token: string): JwtPayload {
  const decoded = jwt.verify(token, config.jwt.secret) as JwtPayload;
  if (decoded.type !== "access") {
    throw new Error("Invalid token type");
  }
  return decoded;
}

export function verifyRefreshToken(token: string): JwtPayload {
  const decoded = jwt.verify(token, config.jwt.secret) as JwtPayload;
  if (decoded.type !== "refresh") {
    throw new Error("Invalid token type");
  }
  return decoded;
}
