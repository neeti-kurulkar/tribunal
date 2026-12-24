export interface AgreedFact {
  id: string;
  text: string;
}

export interface ChargeSheet {
  caseId: string;
  title: string;
  source: string;
  defendant: string;
  deceased: string;
  whatHappened: string;
  question: string;
  allowedVerdicts: string;
  typeOfJudgment: string;
  agreedFacts: AgreedFact[];
  openQuestions: Array<{ name: string; text: string }>;
  noteToJudges: string;
  evidenceRules: string[];
  notAllowedAsEvidence: string;
}

export interface AdvocateProfile {
  id: string;
  name: string;
  side: string;
  role: string;
  title: string;
  task: string;
  background: string;
  values: string;
  keyEvidence: string;
  howToArgue: string;
  mustAdmit: string;
  blindSpots: string;
  tone: string;
  mustNot: string;
}

export interface JudgeProfile {
  id: string;
  name: string;
  basis: string;
  mainFocus: string;
  books: Array<{ title: string; takes: string }>;
  questions: string[];
  whatMattersMost: string;
  limits: string;
  ruling: string;
}

export interface CitedText {
  text: string;
  facts: string[];
}

export interface AdvocateOutput {
  position: string;
  points: CitedText[];
  strongestAgainst: string;
  answer: string;
  doubt: string;
  closing: string;
}

export interface JudgeOutput {
  verdict: 'JUSTIFIED' | 'NOT JUSTIFIED';
  principle: string;
  reasons: CitedText[];
  objection: string;
  answer: string;
  doubt: string;
}

export type Version = 1 | 2;
export type RoleKind = 'advocate' | 'judge';

export interface CallLogEntry {
  role: string;
  model: string;
  tokensIn: number;
  tokensOut: number;
  cost: number;
  timeMs: number;
  outcome: 'success' | 'failure';
  /** Why a failed attempt failed: the provider error or the format errors. */
  error?: string;
  attempt: number;
  timestamp: string;
}

/** What one role produced in one run. A failed role never carries an output. */
export type RoleOutcome =
  | {
      roleId: string;
      kind: RoleKind;
      model: string;
      status: 'done';
      output: AdvocateOutput | JudgeOutput;
      attempts: number;
      prompt: string;
      calls: CallLogEntry[];
    }
  | {
      roleId: string;
      kind: RoleKind;
      model: string;
      status: 'failed';
      errors: string[];
      attempts: number;
      prompt: string;
      calls: CallLogEntry[];
    };

/** What the browser sends to the server for one role. */
export interface RoleRequest {
  roleId: string;
  version: Version;
  chargeSheet: ChargeSheet;
  /** Judges only: the four advocates' validated arguments, keyed by advocate id. */
  advocateArguments?: Record<string, AdvocateOutput>;
}

export interface UserVerdict {
  verdict: 'JUSTIFIED' | 'NOT JUSTIFIED';
  reason: string;
  recordedAt: string;
}

export interface RunRecord {
  id: string;
  version: Version;
  createdAt: string;
  chargeSheet: ChargeSheet;
  status: 'completed' | 'failed';
  /** Roles that failed, in the order they appear in the panel. Empty when completed. */
  failedRoles: string[];
  advocates: Record<string, RoleOutcome>;
  /** Empty when an advocate failed, because no judge is called then. */
  judges: Record<string, RoleOutcome>;
  callLog: CallLogEntry[];
  userVerdict?: UserVerdict;
}

export interface ModelCallResult {
  output: string;
  tokensIn: number;
  tokensOut: number;
  cost: number;
  timeMs: number;
}

export interface ModelClient {
  call(input: { role: string; model: string; prompt: string }): Promise<ModelCallResult>;
}
