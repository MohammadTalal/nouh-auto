// Choices for the lead forms. No validation library here, so the form's
// first load stays small; the schema itself is loaded when the form is sent.
export const LEAD_MODES = [
  "contact",
  "vehicle_inquiry",
  "test_drive",
  "trade_in",
] as const;
export type LeadMode = (typeof LEAD_MODES)[number];

export const PREFERRED_TIMES = ["morning", "afternoon", "evening"] as const;
export const CONDITIONS = ["excellent", "good", "fair", "poor"] as const;
export const TEST_DRIVE_DAYS_AHEAD = 60;
