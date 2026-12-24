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

// Validated advocate output (JSON schema requested from the model)
export interface AdvocatePoint {
  text: string;
  facts: string[];
}

export interface AdvocateOutput {
  position: string;
  points: AdvocatePoint[];
  strongestAgainst: string;
  answer: string;
  doubt: string;
  closing: string;
}

// Validated judge output (JSON schema requested from the model)
export interface JudgeReason {
  text: string;
  facts: string[];
}

export interface JudgeOutput {
  verdict: 'JUSTIFIED' | 'NOT JUSTIFIED';
  principle: string;
  reasons: JudgeReason[];
  objection: string;
  answer: string;
  doubt: string;
}

export interface CallLogEntry {
  role: string;
  model: string;
  tokensIn: number;
  tokensOut: number;
  cost: number;
  timeMs: number;
  outcome: 'success' | 'failure';
  attempt: number;
  timestamp: string;
}

export interface RoleResult {
  output: AdvocateOutput | JudgeOutput;
  verdict?: string;
  attempts: number;
}

export interface Run {
  id: string;
  status: 'running' | 'completed' | 'failed';
  failedRole?: string;
  results: Record<string, RoleResult | undefined>;
  callLog: CallLogEntry[];
}

export interface ModelClient {
  call(input: {
    role: string;
    model: string;
    prompt: string;
  }): Promise<{
    output: string;
    tokensIn: number;
    tokensOut: number;
    cost: number;
    timeMs: number;
  }>;
}
