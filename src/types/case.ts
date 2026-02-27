export type CaseStatus =
  | "intake_pending"
  | "scoring_complete"
  | "advisory_generated"
  | "submitted_to_embassy"
  | "decision_logged"
  | "archived";

export const CASE_STATUS_ORDER: CaseStatus[] = [
  "intake_pending",
  "scoring_complete",
  "advisory_generated",
  "submitted_to_embassy",
  "decision_logged",
  "archived",
];

export const VALID_TRANSITIONS: Partial<Record<CaseStatus, CaseStatus[]>> = {
  intake_pending: ["scoring_complete"],
  scoring_complete: ["advisory_generated"],
  advisory_generated: ["submitted_to_embassy"],
  submitted_to_embassy: ["decision_logged"],
  decision_logged: ["archived"],
  archived: [],
};
