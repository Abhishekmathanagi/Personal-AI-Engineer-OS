import type { ApplicationStatus, InterviewKind, InterviewOutcome, WorkMode } from "@/types/api";

export const APPLICATION_STATUSES: Record<ApplicationStatus, string> = {
  saved: "Saved",
  applied: "Applied",
  assessment: "Assessment",
  interview: "Interview",
  offer: "Offer",
  rejected: "Rejected",
  withdrawn: "Withdrawn",
};

export const WORK_MODES: Record<WorkMode, string> = {
  remote: "Remote",
  hybrid: "Hybrid",
  onsite: "On-site",
};

export const INTERVIEW_KINDS: Record<InterviewKind, string> = {
  phone: "Phone screen",
  technical: "Technical",
  system_design: "System design",
  behavioral: "Behavioral",
  hr: "HR",
  other: "Other",
};

export const INTERVIEW_OUTCOMES: Record<InterviewOutcome, string> = {
  pending: "Waiting",
  passed: "Passed",
  failed: "Not passed",
  cancelled: "Cancelled",
};
