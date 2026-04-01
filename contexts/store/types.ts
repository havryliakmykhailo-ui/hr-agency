import { 
  User, Factory, Housing, HousingRoom, HousingBed, Advance, AdvanceSettings, Payroll, 
  QnA, AILog, AuditLog, WorkerDocument, Shift, BlacklistEntry, Broadcast, SystemRequest, 
  Note, RegistrationLink, WorkerNote, WorkerRequest, ChatMessage, AppNotification, ChatGroup,
  PayrollBatch, PayrollLine, Task, ShiftSchedule, WorkerShiftAccess, PayrollFile, PayrollHistory,
  PayrollCoefficient, PayrollTemplate, WorkerGeneratedDocument
} from '../../types';

export interface StoreState {
  users: User[];
  factories: Factory[];
  housing: Housing[];
  rooms: HousingRoom[];
  beds: HousingBed[];
  advances: Advance[];
  advanceSettings: AdvanceSettings;
  payrolls: Payroll[];
  payrollBatches: PayrollBatch[];
  payrollLines: PayrollLine[];
  payrollFiles: PayrollFile[];
  payrollHistory: PayrollHistory[];
  payrollCoefficients: PayrollCoefficient[];
  payrollTemplates: PayrollTemplate[];
  tasks: Task[];
  qna: QnA[];
  aiLogs: AILog[];
  auditLogs: AuditLog[];
  documents: WorkerDocument[];
  shifts: Shift[];
  blacklist: BlacklistEntry[];
  broadcasts: Broadcast[];
  requests: SystemRequest[];
  notes: Note[];
  registrationLinks: RegistrationLink[];
  
  // NEW WORKER APP STATE
  workerNotes: WorkerNote[];
  workerGeneratedDocuments: WorkerGeneratedDocument[];
  workerRequests: WorkerRequest[];
  chatMessages: ChatMessage[];
  chatGroups: ChatGroup[];
  notifications: AppNotification[];
  shiftSchedules: ShiftSchedule[];
  workerShiftAccesses: WorkerShiftAccess[];
}

export interface StoreContextType extends StoreState {
  updateUser: (id: string, data: Partial<User>) => Promise<boolean>;
  addUser: (worker: Omit<User, 'id'>) => Promise<void>;
  addAuditLog: (action: string, entity: string, details: string) => void;
  approveAdvance: (id: string) => void;
  rejectAdvance: (id: string) => void;
  requestAdvance: (workerId: string, amount: number) => void;
  updateAdvanceSettings: (settings: AdvanceSettings) => void;
  approveLeave: (workerId: string) => void;
  rejectLeave: (workerId: string) => void;
  addDraftFactory: (factory: Omit<Factory, 'id'>) => Promise<{ ok: boolean; error?: string }>;
  updateFactory: (id: string, data: Partial<Factory>) => Promise<void>;
  deleteFactory: (id: string) => Promise<void>;
  simulateOCR: (workerId: string) => void;
  addBlacklist: (entry: Omit<BlacklistEntry, 'id' | 'date' | 'addedBy'>) => void;
  removeBlacklist: (id: string) => void;
  addQnA: (entry: Omit<QnA, 'id' | 'createdAt'>) => void;
  updateQnA: (id: string, data: Partial<QnA>) => void;
  deleteQnA: (id: string) => void;
  addAILog: (log: Omit<AILog, 'id' | 'timestamp'>) => void;
  updateAILogFeedback: (id: string, feedback: 'LIKE' | 'DISLIKE') => void;
  assignBed: (workerId: string, bedId: string) => void;
  addBroadcast: (b: Omit<Broadcast, 'id' | 'sentAt' | 'sentBy'>) => void;
  addRequest: (r: Omit<SystemRequest, 'id' | 'createdAt' | 'status'>) => void;
  importTimesheet: () => void;
  confirmPayroll: (id: string) => void;
  updatePayroll: (id: string, data: Partial<Payroll>) => void;
  addNote: (note: Omit<Note, 'id' | 'createdAt' | 'isArchived' | 'isDone' | 'isPinned'>) => void;
  updateNote: (id: string, data: Partial<Note>) => void;
  deleteNote: (id: string) => void;
  
  // PAYROLL BATCH METHODS
  addPayrollBatch: (batch: Omit<PayrollBatch, 'id' | 'createdAt' | 'status'>, lines: Omit<PayrollLine, 'id' | 'batchId'>[]) => Promise<string>;
  updatePayrollBatch: (id: string, data: Partial<PayrollBatch>) => void;
  applyPayrollBatch: (batchId: string) => Promise<void>;
  addPayrollFile: (file: Omit<PayrollFile, 'id' | 'uploadedAt'>) => void;
  deletePayrollFile: (id: string) => void;
  addPayrollHistory: (history: Omit<PayrollHistory, 'id' | 'changedAt'>) => void;
  updatePayrollCoefficient: (id: string, data: Partial<PayrollCoefficient>) => void;
  addPayrollCoefficient: (coeff: Omit<PayrollCoefficient, 'id'>) => void;
  deletePayrollCoefficient: (id: string) => void;
  addPayrollTemplate: (template: Omit<PayrollTemplate, 'id'>) => void;
  updatePayrollTemplate: (id: string, data: Partial<PayrollTemplate>) => void;
  deletePayrollTemplate: (id: string) => void;

  // TASK METHODS
  addTask: (task: Omit<Task, 'id' | 'createdAt' | 'status'>) => void;
  updateTask: (id: string, data: Partial<Task>) => void;
  deleteTask: (id: string) => void;

  // HOUSING & BED METHODS
  addHousing: (housing: Omit<Housing, 'id'>) => Promise<void>;
  updateHousing: (id: string, data: Partial<Housing>) => Promise<void>;
  addRoom: (room: Omit<HousingRoom, 'id'>) => Promise<void>;
  removeRoom: (id: string) => Promise<void>;
  addBed: (bed: Omit<HousingBed, 'id'>) => Promise<void>;
  updateBed: (id: string, data: Partial<HousingBed>) => Promise<void>;
  removeBed: (id: string) => Promise<void>;
  unassignBed: (id: string) => Promise<void>;

  // REGISTRATION & ACCESS METHODS
  regenerateGlobalLink: () => Promise<void>;
  toggleGlobalLinkStatus: () => Promise<void>;
  updateGlobalLinkBindings: (factoryId?: string, housingId?: string) => Promise<void>;
  registerWorkerViaLink: (token: string, email: string, password?: string) => Promise<string | true>;
  toggleWorkerAccess: (id: string, enabled: boolean) => Promise<void>;
  resetWorkerPassword: (id: string) => Promise<void>;
  generateInviteLink: (data: Omit<RegistrationLink, 'id' | 'token' | 'createdAt' | 'currentUses' | 'status'>) => Promise<boolean>;
  updateInviteLinkStatus: (id: string, status: 'ACTIVE' | 'EXPIRED') => Promise<void>;
  deleteUser: (id: string) => Promise<void>;

  // VERIFICATION METHODS
  approveVerification: (id: string) => Promise<void>;
  rejectVerification: (id: string, reason: string) => Promise<void>;
  submitFixes: (id: string, fixes: any) => Promise<void>;

  // WORKER ACTIONS
  addWorkerNote: (workerId: string, text: string) => Promise<void>;
  updateWorkerNote: (id: string, text: string) => Promise<void>;
  deleteWorkerNote: (id: string) => Promise<void>;
  addWorkerGeneratedDocument: (doc: Omit<WorkerGeneratedDocument, 'id' | 'generatedAt'>) => Promise<WorkerGeneratedDocument>;
  updateWorkerGeneratedDocument: (id: string, data: Partial<WorkerGeneratedDocument>) => Promise<void>;
  deleteWorkerGeneratedDocument: (id: string) => Promise<void>;
  addWorkerRequest: (req: Omit<WorkerRequest, 'id' | 'createdAt' | 'status'>) => Promise<void>;
  updateWorkerRequest: (id: string, data: Partial<WorkerRequest>) => Promise<void>;
  addChatMessage: (msg: Omit<ChatMessage, 'id' | 'createdAt' | 'isRead'>) => Promise<void>;
  updateChatMessage: (id: string, data: Partial<ChatMessage>) => Promise<void>;
  markNotificationsRead: (userId: string) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  addNotification: (notif: Omit<AppNotification, 'id' | 'isRead' | 'createdAt'>) => void;
  createChatGroup: (group: Omit<ChatGroup, 'id' | 'createdAt'>) => Promise<void>;
  updateChatGroup: (id: string, data: Partial<ChatGroup>) => Promise<void>;
  markMessagesAsRead: (groupId: string, userId: string) => Promise<void>;
  addDocument: (doc: Omit<WorkerDocument, 'id' | 'uploadedAt' | 'status'>) => Promise<void>;
  updateDocument: (id: string, data: Partial<WorkerDocument>) => Promise<void>;
  deleteDocument: (id: string) => Promise<void>;

  // SHIFT METHODS
  addShiftSchedule: (schedule: Omit<ShiftSchedule, 'id' | 'createdAt'>) => void;
  updateShiftSchedule: (id: string, data: Partial<ShiftSchedule>) => void;
  deleteShiftSchedule: (id: string) => void;
  updateWorkerShiftAccess: (workerId: string, factoryId: string, allowedShiftIds: string[]) => void;
  selectWorkerShift: (workerId: string, shiftId: string) => void;
  updateWorkerShiftStatus: (workerId: string, status: 'PENDING' | 'APPROVED' | 'REJECTED') => void;

  currentUser: User | null;
}
