export type Role = 'OWNER' | 'COORDINATOR' | 'WORKER' | 'ADMIN';
export type UserStatus = 'ACTIVE' | 'INACTIVE' | 'ON_LEAVE' | 'TERMINATED' | 'BLOCKED';
export type Theme = 'light' | 'dark';
export type VerificationStatus = 'PENDING' | 'VERIFIED' | 'NEED_FIX';

export interface User {
  id: string;
  email: string;
  name: string;
  phone?: string;
  role: Role;
  theme: Theme;
  language?: string;
  status: UserStatus;
  avatar?: string;
  iban?: string;
  
  // Worker Profile Data
  factoryId?: string; 
  housingId?: string;
  roomId?: string;
  bedId?: string;
  coordinatorId?: string; // Assigned coordinator
  ownerId?: string; // Tenant/Org owner
  
  joinedAt?: string; // Start Date
  terminationDate?: string; // End Date
  
  /** Табельний / особистий номер у роботодавця (напр. «Osobní číslo» у PDF) — для зіставлення сторінки працівника з профілем */
  employeeNumber?: string;
  shiftCode?: string;
  position?: string;
  paymentModel?: 'FACTORY' | 'AGENCY';
  calculationConditions?: string;
  calculationLogic?: string;
  importTemplate?: string;
  
  // Recruitment & Leave
  isLeaving?: boolean;
  leaveDate?: string;
  leaveStatus?: 'NONE' | 'PENDING' | 'APPROVED' | 'REJECTED';
  leaveReason?: string;
  leaveRequestDate?: string;
  
  hourlyRate?: number;
  avgHours?: number;
  dob?: string;
  
  // Extended worker logic
  housingType?: 'FREE' | 'DEDUCTED' | 'COMPENSATED';
  housingAmount?: number;
  birthPlace?: string;
  insuranceName?: string;
  tags?: string[];
  addressUA?: string;
  addressCZ?: string;
  rodneCislo?: string;
  maritalStatus?: boolean; // true = married, false = single
  childrenCount?: number;
  childrenAges?: number[];

  // Messengers
  viber?: string;
  telegram?: string;
  whatsapp?: string;

  // Access Management
  accessStatus?: 'ACTIVE' | 'BLOCKED';
  hasPassword?: boolean;
  registeredViaLinkId?: string;
  
  // Verification
  verificationStatus?: VerificationStatus;
  fixFields?: string[];
  fixComment?: string;

  // Documents & Bio
  passportNumber?: string;
  passportExpiry?: string;
  visaType?: string;
  visaExpiry?: string;
  pesel?: string;
  insuranceExpiry?: string;
  gender?: 'MALE' | 'FEMALE' | 'OTHER';
}

export interface RegistrationLink {
  id: string;
  token: string;
  role: Role;
  factoryId?: string;
  housingId?: string;
  expiresAt?: string;
  maxUses?: number;
  currentUses: number;
  createdBy: string;
  status: 'PENDING' | 'REGISTERED' | 'EXPIRED' | 'BLOCKED' | 'ACTIVE' | 'INACTIVE';
  createdAt: string;
  isGlobal?: boolean;
  registeredUserId?: string;
}

export interface FactoryRate {
  id: string;
  name: string;
  amount: number;
}

export interface FactoryPosition {
  id: string;
  name: string;
  factoryRate: number;
  agencyRate: number;
}

export interface FactoryModelConfig {
  conditions: string;
  logic: string;
  importTemplate: string;
}

export interface Factory {
  id: string;
  name: string;
  location: string;
  status: 'ACTIVE' | 'DRAFT';
  marginPercent?: number; 
  commercialTerms?: string; 
  contacts?: { name: string; phone: string; role: string }[];
  churnRate?: number; 
  avgHours?: number;
  hourlyRateAgency?: number;
  positions?: string[];
  positionsList?: FactoryPosition[];
  factoryModelConfig?: FactoryModelConfig;
  agencyModelConfig?: FactoryModelConfig;
  coordinatorId?: string;
  coordinatorIds?: string[];
  baseRate?: number;
  rates?: FactoryRate[];
  assignedHousingIds?: string[];
  activeWorkerCount?: number; // Computed
}

export interface HousingBed {
  id: string;
  roomId: string;
  number: string;
  workerId?: string; 
  price?: number;
  status?: 'OCCUPIED' | 'FREE' | 'MAINTENANCE';
}

export interface HousingRoom {
  id: string;
  housingId: string;
  number: string;
  capacity: number;
  gender?: 'MALE' | 'FEMALE' | 'MIXED';
  amenities?: string[];
}

export interface Housing {
  id: string;
  address: string;
  capacity: number;
  occupied: number;
  status: 'ACTIVE' | 'DRAFT';
  type: 'Гуртожиток' | 'Квартира' | 'Будинок' | 'Інше';
  pricePerMonth: number;
  fixedPriceTotal?: number;
  coordinatorId?: string;
  amenities?: string[];
  rooms?: HousingRoom[];
}

export interface Advance {
  id: string;
  workerId: string;
  amount: number;
  currency: string;
  status: 'PENDING' | 'APPROVED' | 'PAID' | 'REJECTED' | 'GIVEN' | 'CONFIRMED' | 'CANCELLED';
  date: string; // Date requested/given
  qrCodeUrl?: string;
  payrollId?: string;
  comment?: string;
  
  givenByUserId?: string; // Owner/Coordinator who issued it
  
  // Deduction logic
  deductedFromSalary?: boolean;
  deductedMonth?: string; // YYYY-MM
  deductedPayrollBatchId?: string;
  deductedAt?: string;
  deductedBy?: string;
  notes?: string;
}

export interface PayrollBatch {
  id: string;
  month: string; // YYYY-MM
  factoryId?: string;
  fileUrl: string;
  uploadedBy: string; // coordinator_id or owner_id
  roleUploaded?: Role;
  parsedJson?: any;
  status: 'DRAFT' | 'PARSED' | 'NEEDS_MAPPING' | 'FINALIZED' | 'APPLIED';
  createdAt: string;
  appliedAt?: string;
}

export interface PayrollLine {
  id: string;
  batchId: string;
  workerId: string;
  workerName?: string;
  /** Osobní číslo з файлу відомості (табельний номер у роботодавця) */
  personalNumber?: string;
  gross?: number;
  net: number;
  hours?: number;
  rate?: number;
  bonuses?: number;
  deductions?: number;
  detectedAdvancesTotal?: number;
  matchedConfidence?: number;
  status?: 'MATCHED' | 'UNMATCHED' | 'CONFIRMED';
  notes?: string;
  baseHours?: number;
  odpoledniHours_14_22?: number;
  nightHours?: number;
  weekendHours?: number;
  holidayHours?: number;
  overtimeHours?: number;
  overtimeWeekendHours?: number;
  safetyBreakHours?: number;
  /** Přestávka na odpočinek (відпочинок), окремо від bezpečnostní přestávky */
  restBreakHours?: number;
  /** Bonus za nepřetržitý provoz (CZK), якщо в документі є сума */
  nepetrzityProvozBonusCzk?: number;
  obstaclesJson?: any;
  vyrobniPremie?: number;
  vyrobniPremieEligible?: boolean;
  missingFields?: string[];
  /** Průměrný výdělek (CZK/h) — з файлу / AI */
  prumerVydalek?: number;
  vacationHours?: number;
  sickLeaveHours?: number;
  /** Prémie (CZK) */
  premium?: number;
  /** Jiné příplatky (CZK) */
  otherBonuses?: number;
  housingCompensation?: number;
}

export interface Task {
  id: string;
  coordinatorId: string;
  title: string;
  description?: string;
  dueDate?: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  status: 'OPEN' | 'DONE';
  createdAt: string;
  doneAt?: string;
  
  // Linking to chat messages
  sourceMessageId?: string;
  sourceChatId?: string;
  sourceType?: 'chat_message' | 'manual';
  createdFromRole?: 'owner' | 'coordinator' | 'worker';
  createdFromUserId?: string;
  workerId?: string; // If task is related to a specific worker
}

export interface AdvanceSettings {
  days: string;
  amount: number;
}

export interface PayrollManualCoefficients {
  socialInsuranceWorkerPct?: number;
  healthInsuranceWorkerPct?: number;
  taxAdvancePct?: number;
  socialInsuranceEmployerPct?: number;
  healthInsuranceEmployerPct?: number;
  overtime?: number;
  night?: number;
  weekend?: number;
  holiday?: number;
  vacation?: number;
  housingCompensation?: number;
  otherAdditions?: number;
}

export interface Payroll {
  id: string;
  workerId: string;
  factoryId?: string;
  month: string;
  
  manualCoefficients?: PayrollManualCoefficients;
  
  rateType?: 'HOURLY' | 'MONTHLY';
  hourlyRate?: number;
  workedHours?: number;
  dayHours?: number;
  nightHours?: number;
  weekendHours?: number;
  holidayHours?: number;
  overtimeHours?: number;
  vacationHours?: number;
  sickLeaveHours?: number;
  unpaidLeaveHours?: number;

  baseSalary: number;
  overtimeMultiplier?: number;
  holidayMultiplier?: number;
  nightMultiplier?: number;
  weekendMultiplier?: number;
  
  bonus?: number;
  premium?: number;
  otherBonuses?: number;
  housingCompensation?: number;
  prumerVydalek?: number;
  signedTaxDeclaration?: boolean;
  monthlyTaxRelief?: number;
  childBonus?: number;
  extraTaxReliefs?: number;

  advanceDeductions: number;
  advanceIds?: string[];
  housingType?: 'FREE' | 'DEDUCTED' | 'COMPENSATED';
  housingDeductions: number;
  penalty?: number;
  otherDeductions?: number;

  socialInsurance?: number;
  healthInsurance?: number;
  tax?: number;

  grossPay?: number;
  employerCost?: number;
  netPay: number;
  
  adjustments?: number;
  note?: string;
  status: 'DRAFT' | 'CALCULATED' | 'READY' | 'PAID' | 'CANCELLED';
  statusChangedBy?: string;
  statusUpdatedAt?: string;
  paymentDate?: string;
  qrCodeUrl?: string;
  importedFrom?: string;
  templateId?: string;
  parsedBreakdown?: any;
}

export interface PayrollCoefficient {
  id: string;
  factoryId?: string; // null means global
  workerId?: string; // null means global or factory
  base: number;
  weekend: number;
  holiday: number;
  overtime: number;
  night: number;
  vacation: number;
  sick: number;
  bonus: number;
  premium: number;
  housingCompensation: number;
  otherAdditions: number;
}

export interface PayrollTemplate {
  id: string;
  factoryId: string;
  name: string;
  prompt: string;
  isDefault: boolean;
}

export interface PayrollFile {
  id: string;
  payrollId: string;
  workerId: string;
  month: string;
  name: string;
  url: string;
  type: string;
  uploadedBy: string;
  uploadedAt: string;
}

export interface PayrollHistory {
  id: string;
  payrollId: string;
  changedBy: string;
  changedAt: string;
  changes: string;
  oldNetPay: number;
  newNetPay: number;
  version: number;
}

export type AIAction = 'REQUEST_ADVANCE' | 'SHOW_HOUSING' | 'CONTACT_COORD';

export interface QnA {
  id: string;
  title: string;
  category: string;
  language: string;
  triggers: string[];
  conditions?: {
    factoryId?: string;
    workerStatus?: UserStatus;
  };
  answer: string;
  actions?: AIAction[];
  priority: number;
  isActive: boolean;
  createdBy: string;
  createdAt: string;
}

export interface AILog {
  id: string;
  workerId: string;
  workerName: string;
  question: string;
  matchedTemplateId?: string;
  isResolved: boolean;
  feedback?: 'LIKE' | 'DISLIKE';
  timestamp: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  userId: string;
  userEmail: string;
  role: Role; // Actor role
  action: string;
  entity: string; // Entity Type
  entityId?: string;
  details: string;
  diffJson?: string;
  visibilityScope?: 'GLOBAL' | 'COORDINATOR_ONLY' | 'WORKER_OWN';
}

export type WorkerDocumentType = 
  | 'VYPLATNI_PASKA' 
  | 'POTVRZENI_PRIJEM' 
  | 'POTVRZENI_ZDANITELNE_PRIJMY' 
  | 'ELDP_NAHLED' 
  | 'ELDP_ROCNI' 
  | 'ELDP_VYSTUPNI'
  | 'POTVRZENI_ZAMESTNANI';

export interface WorkerGeneratedDocument {
  id: string;
  workerId: string;
  type: WorkerDocumentType;
  title: string;
  periodMonth?: string; // YYYY-MM
  periodYear?: string; // YYYY
  periodFrom?: string; // YYYY-MM-DD
  periodTo?: string; // YYYY-MM-DD
  generatedAt: string;
  generatedBy: string; // User ID
  status: 'DRAFT' | 'READY' | 'SENT' | 'DOWNLOADED';
  fileUrl?: string; // If stored
  pdfData?: any; // For preview/generation
  previewUrl?: string;
  pdfUrl?: string;
  htmlContent?: string;
  templateData?: any;
  fileName?: string;
  storagePath?: string;
}

export interface WorkerDocument {
  id: string;
  workerId: string;
  type: 'PASSPORT' | 'VISA' | 'INSURANCE' | 'EU_PASS' | 'CONTRACT' | 'OTHER';
  status: 'VALID' | 'EXPIRING' | 'EXPIRED' | 'UPLOADED' | 'OCR_DONE' | 'NEEDS_FIX' | 'APPROVED' | 'REJECTED';
  expiryDate?: string;
  number?: string;
  uploadDate: string;
  imageUrl: string;
  extractedFieldsJson?: string;
  reviewedBy?: string;
  reviewedAt?: string;
}

export interface ShiftSchedule {
  id: string;
  factoryId: string;
  name: string;
  description?: string;
  startTime: string;
  endTime: string;
  daysOfWeek?: number[];
  status: 'ACTIVE' | 'ARCHIVED' | 'DRAFT';
  createdBy: string;
  createdAt: string;
}

export interface WorkerShiftAccess {
  id: string;
  workerId: string;
  factoryId: string;
  allowedShiftIds: string[];
  selectedShiftId?: string;
  selectionStatus?: 'PENDING' | 'APPROVED' | 'REJECTED';
  updatedAt: string;
}

export interface Shift {
  id: string;
  workerId: string;
  factoryId: string;
  date: string;
  hours: number;
  status: 'PLANNED' | 'COMPLETED' | 'MISSED';
  shiftCode?: string;
}

export interface BlacklistEntry {
  id: string;
  name: string;
  reason: string;
  addedBy: string;
  date: string;
  phone?: string;
  dob?: string;
  docNumber?: string;
  passportNumber?: string;
  lastFactory?: string;
  comment?: string;
}

export interface Broadcast {
  id: string;
  segment: string;
  channel: 'EMAIL' | 'SMS' | 'EMAIL_SMS';
  message: string;
  subject?: string;
  emailCount?: number;
  smsCount?: number;
  sentAt: string;
  sentBy: string;
}

export interface SystemRequest {
  id: string;
  fromId: string;
  title: string;
  description: string;
  status: 'OPEN' | 'RESOLVED';
  createdAt: string;
}

export type NotePriority = 'LOW' | 'MEDIUM' | 'HIGH';
export type NoteType = 'OWNER_SELF' | 'COORDINATOR';

export interface Note {
  id: string;
  type: NoteType;
  title?: string;
  content: string; // Maps to 'text'
  priority: NotePriority;
  deadline?: string;
  links?: { factoryId?: string; workerId?: string; housingId?: string };
  
  // Legacy fields
  coordinatorId?: string;
  coordinatorName?: string;
  isDone: boolean; // Maps to 'status'
  isPinned: boolean;
  isArchived: boolean; // Maps to 'archived'
  ownerComment?: string;
  createdAt: string; // Maps to 'created_at'

  // New fields for shared notes
  createdBy?: string; // Maps to 'created_by'
  creatorRole?: 'OWNER' | 'COORDINATOR'; // Maps to 'creator_role'
  assignedToOwner?: boolean; // Maps to 'assigned_to_owner'
  status?: 'active' | 'completed'; // Maps to 'status'
  completedAt?: string; // Maps to 'completed_at'
  completedBy?: string; // Maps to 'completed_by'
  visibleToOwner?: boolean; // Maps to 'visible_to_owner'
  visibleToCoordinator?: boolean; // Maps to 'visible_to_coordinator'
}

export interface WorkerNote {
  id: string;
  workerId: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export type WorkerRequestType = 'RELOCATION' | 'VACATION' | 'SICK_LEAVE' | 'POSITION_CHANGE' | 'ABSENCE' | 'RESIGNATION' | 'ADVANCE_REQUEST' | 'DOCUMENT_ISSUE' | 'FACTORY_CHANGE' | 'OTHER';
export type WorkerRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'IGNORED' | 'NEW' | 'IN_REVIEW' | 'DONE' | 'CANCELLED';

export interface WorkerRequest {
  id: string;
  workerId: string;
  type: WorkerRequestType;
  status: WorkerRequestStatus;
  title?: string;
  body?: string; // Description/Reason
  priority?: 'LOW' | 'MEDIUM' | 'HIGH';
  
  dateFrom?: string;
  dateTo?: string;
  reason?: string; // Legacy field, map to body
  preferredHousing?: string;
  currentPosition?: string;
  desiredPosition?: string;
  
  attachmentUrl?: string;
  attachments?: string[];
  
  coordinatorComment?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface ChatGroup {
  id: string;
  name: string;
  type: 'DM' | 'GROUP';
  participantIds: string[];
  createdBy: string;
  createdAt: string;
  lastMessageAt?: string;
}

export interface ChatMessage {
  id: string;
  chatId?: string; // Link to ChatGroup
  senderId: string;
  receiverId?: string; // Legacy DM support
  groupId?: string; // Legacy Group support
  text: string;
  
  // New fields for voice and attachments
  messageType?: 'text' | 'voice' | 'image' | 'document_scan' | 'file';
  audioUrl?: string;
  durationSeconds?: number;
  transcript?: string;
  
  fileUrl?: string;
  fileType?: string;
  mimeType?: string;
  fileName?: string;
  previewUrl?: string;
  documentCategory?: 'Паспорт' | 'Віза' | 'Договір' | 'Довідка' | 'Інше';
  ocrText?: string;
  linkedToWorkerProfile?: boolean;
  linkedWorkerId?: string;
  
  // Legacy attachment support
  attachmentUrl?: string;
  attachmentType?: 'IMAGE' | 'PDF' | 'FILE';
  
  // Task linking
  taskId?: string;
  taskStatus?: 'OPEN' | 'DONE' | 'new' | 'in_progress' | 'completed' | 'canceled';
  
  readBy?: string[];
  createdAt: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'INFO' | 'SUCCESS' | 'WARNING' | 'ERROR';
  isRead: boolean;
  createdAt: string;
  linkTo?: string;
}