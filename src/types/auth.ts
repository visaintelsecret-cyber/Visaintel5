export type UserRole = "applicant" | "consultant" | "senior" | "admin";

export const STAFF_ROLES: UserRole[] = ["consultant", "senior", "admin"];

export interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
  type: "access" | "refresh";
  iat?: number;
  exp?: number;
}

export interface AccessLogEntry {
  actorId?: string;
  role?: string;
  resource: string;
  action: string;
  ip?: string;
  userAgent?: string;
  outcome: "success" | "failure";
  metadata?: Record<string, unknown>;
}
