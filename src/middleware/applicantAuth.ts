import type { Request, Response, NextFunction } from "express";
import { validateApplicantToken } from "../services/applicantToken.js";
import { AppError } from "./errorHandler.js";

/* eslint-disable @typescript-eslint/no-namespace */
declare global {
  namespace Express {
    interface Request {
      applicantCaseId?: string;
    }
  }
}

export async function requireApplicantToken(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const token =
    req.headers["x-applicant-token"] ??
    req.body?.token ??
    req.query?.token;

  if (!token || typeof token !== "string") {
    throw new AppError(401, "Applicant token required", "UNAUTHORIZED");
  }

  const result = await validateApplicantToken(token);
  if (!result.valid) {
    const reason = result.used
      ? "Token already used"
      : result.expired
        ? "Token expired"
        : "Invalid token";
    throw new AppError(401, reason, "UNAUTHORIZED");
  }
  req.applicantCaseId = result.caseId;
  (req as Request & { applicantToken?: string }).applicantToken = token;
  next();
}
