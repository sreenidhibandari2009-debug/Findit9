export type Role = 'owner' | 'finder' | 'admin';
export type Language = 'en' | 'hi' | 'te';

export type ItemCategory =
  | 'id_card'
  | 'phone'
  | 'wallet'
  | 'book'
  | 'bag'
  | 'keys'
  | 'accessories'
  | 'other';

export type ItemStatus =
  | 'Lost'
  | 'Possible Match'
  | 'Verified'
  | 'Handover Scheduled'
  | 'Returned'
  | 'Archived';

export interface PrivacyRegion {
  label: string;
  ymin: number;
  xmin: number;
  ymax: number;
  xmax: number;
}

export interface SecretQA {
  id: string;
  question: string;
  expectedAnswer: string;
}

export interface GeoPoint {
  lat: number;
  lng: number;
  zoneName: string;
}

export interface ContactInfo {
  realName: string;
  phone: string;
  email: string;
}

export interface LostReport {
  id: string;
  alias: string;
  contact: ContactInfo;
  title: string;
  description: string;
  translatedDescription?: string;
  category: ItemCategory;
  brand: string;
  color: string;
  material: string;
  condition: string;
  distinguishingMarks: string[];
  visibleText: string;
  imageUrl?: string;
  privacyShieldActive: boolean;
  redactedRegions: PrivacyRegion[];
  location: GeoPoint;
  lostAt: string;
  createdAt: string;
  secretQuestions: SecretQA[];
  status: ItemStatus;
}

export interface FoundItem {
  id: string;
  alias: string;
  contact: ContactInfo;
  title: string;
  description: string;
  translatedDescription?: string;
  category: ItemCategory;
  brand: string;
  color: string;
  material: string;
  condition: string;
  distinguishingMarks: string[];
  visibleText: string;
  hiddenDetails: string;
  imageUrl?: string;
  privacyShieldActive: boolean;
  redactedRegions: PrivacyRegion[];
  location: GeoPoint;
  foundAt: string;
  createdAt: string;
  status: ItemStatus;
  archived?: boolean;
}

export interface VerificationAttemptLog {
  timestamp: string;
  score: number;
  passed: boolean;
  summary: string;
  answers: string[];
}

export interface VerificationSideState {
  attempts: number;
  maxAttempts: number;
  passed: boolean;
  lastScore?: number;
  feedback?: string;
  locked: boolean;
  history: VerificationAttemptLog[];
}

export interface OwnerChallengeQuestion {
  id: string;
  question: string;
  expectedConcept: string;
}

export interface HandoverBooking {
  pointId: string;
  pointName: string;
  timeSlot: string;
  otpCode: string;
  qrPayload: string;
  scheduledAt: string;
  collectedAt?: string;
  verifiedBy?: 'admin_scanner' | 'owner_otp';
}

export interface MatchRecord {
  id: string;
  lostId: string;
  foundId: string;
  stage1Score: number;
  aiProbability: number;
  textSimilarity: number;
  timeScore: number;
  distanceScore: number;
  distanceMeters: number;
  timeDiffMinutes: number;
  finalScore: number;
  matchingFeatures: string[];
  conflictingFeatures: string[];
  distinguishingMarks: string[];
  explanation: string;
  usedFallback?: boolean;
  status:
    | 'Possible Match'
    | 'Verified'
    | 'Handover Scheduled'
    | 'Returned'
    | 'Escalated'
    | 'Dismissed';
  finderVerification: VerificationSideState;
  ownerVerification: VerificationSideState & {
    generatedQuestions: OwnerChallengeQuestion[];
  };
  suspiciousFlags: string[];
  handover?: HandoverBooking;
  chatMovedToHelpDesk?: boolean;
  chatReportedBy?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface HandoverPoint {
  id: string;
  name: string;
  type: 'Help Desk' | 'Security Office' | 'Info Counter';
  location: GeoPoint;
  hours: string;
  description: string;
  contactPhone: string;
  contactEmail: string;
}

export interface HelpDesk {
  id: string;
  name: string;
  staffLead: string;
  phone: string;
  email: string;
  hours: string;
  location: GeoPoint;
  deskCode: string;
}

export interface ChatMessage {
  id: string;
  matchId: string;
  senderAlias: string;
  senderRole: Role;
  text: string;
  translatedText?: string;
  translatedLang?: Language;
  imageUrl?: string;
  privacyShieldActive?: boolean;
  timestamp: string;
  isSystem?: boolean;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  category: 'match' | 'verification' | 'chat' | 'handover' | 'return';
  targetRole: Role | 'all';
  matchId?: string;
  emailSubject: string;
  emailBody: string;
  read: boolean;
  createdAt: string;
}

export type AgentName =
  | 'Intake Agent'
  | 'Matching Agent'
  | 'Verification Agent'
  | 'Notification Agent'
  | 'Handover Agent';

export interface AgentLogEntry {
  id: string;
  agent: AgentName;
  action: string;
  reason: string;
  status: 'completed' | 'warning' | 'fallback';
  details?: string;
  timestamp: string;
}

export interface FinderRewardProfile {
  alias: string;
  points: number;
  badges: string[];
  returnsCompleted: number;
}
