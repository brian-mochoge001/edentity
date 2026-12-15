export type DocumentType = 'ID_CARD' | 'DRIVING_LICENSE';
export type DocumentSide = 'front' | 'back';

export type CheckStatus = 'pass' | 'warn' | 'fail';
export type CheckSeverity = 'info' | 'warning' | 'critical';

export interface CaptureIssue {
  code: string;
  message: string;
  severity: CheckSeverity;
}

export interface DocumentCheckResponse {
  ready: boolean;
  side: DocumentSide;
  issues: CaptureIssue[];
  card_found: boolean;
  quality: Record<string, number>;
  ocr_confidence?: number | null;
  face_detected?: boolean | null;
}

export interface AuthenticityCheck {
  id: string;
  label: string;
  status: CheckStatus;
  severity: CheckSeverity;
  detail: string;
}

export interface AuthenticityReport {
  score: number;
  verdict: 'AUTHENTIC' | 'SUSPECT' | 'REJECTED';
  checks: AuthenticityCheck[];
  hard_failures: string[];
  card_found: boolean;
  quality: Record<string, number>;
  forensics: Record<string, unknown>;
}

export interface MRZData {
  present: boolean;
  format?: string | null;
  valid?: boolean | null;
  checks: Record<string, boolean>;
}

export interface DocumentData {
  document_type: DocumentType;
  document_number: string;
  full_name: string;
  date_of_birth: string;
  expiry_date?: string | null;
  nationality?: string | null;
  sex?: string | null;
  ocr_confidence: number;
  mrz: MRZData;
  authenticity: AuthenticityReport;
  back_ocr_confidence: number;
  back_mrz: MRZData;
  back_authenticity: AuthenticityReport;
}

export interface FaceMatchData {
  face_match_score: number;
  face_verified: boolean;
  engine: string;
}

export interface KycResult {
  user_id: string;
  overall_status: 'VERIFIED' | 'REJECTED';
  document: DocumentData;
  face: FaceMatchData;
  message: string;
  rejection_reasons: string[];
  signed_at: number;
  signature: string;
}

export interface ProcessKycResponse {
  kyc: KycResult;
  streamed: boolean;
  stream_status_code?: number | null;
  stream_error?: string | null;
}
