import { User, Factory, Housing, HousingRoom, HousingBed, Advance, Payroll, QnA, AuditLog, WorkerDocument, Shift, BlacklistEntry, Broadcast, SystemRequest, Note, AILog, RegistrationLink, WorkerNote, WorkerRequest, ChatMessage, ChatGroup, AppNotification, PayrollBatch, PayrollLine, Task, ShiftSchedule, WorkerShiftAccess } from './types';

export const t = (lang: string | undefined, key: string): string => {
  const dict: Record<string, Record<string, string>> = {
    'ai_assistant': { 'en': 'AI Assistant', 'uk': 'AI Асистент' },
    'type_message': { 'en': 'Type a message...', 'uk': 'Напишіть повідомлення...' },
    'factories': { 'en': 'Factories', 'uk': 'Заводи' },
    'housing': { 'en': 'Housing', 'uk': 'Житло' },
    'margin': { 'en': 'Margin', 'uk': 'Маржа' },
    'add_factory': { 'en': 'Add Factory', 'uk': '+ Додати завод' },
    'overview': { 'en': 'Overview', 'uk': 'Огляд' },
    'workers': { 'en': 'Workers', 'uk': 'Працівники' },
    'contacts': { 'en': 'Contacts', 'uk': 'Контакти' },
    'analytics': { 'en': 'Analytics', 'uk': 'Аналітика' },
    'bed_planner': { 'en': 'Bed Planner', 'uk': 'Планування місць' }
  };
  return dict[key]?.[lang || 'uk'] || key;
};

const today = new Date();
const todayStr = today.toISOString().split('T')[0];
const past15Days = new Date(today.getTime() - 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
const past60Days = new Date(today.getTime() - 60 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

// ==========================================
// SEED DATA - USERS
// ==========================================
export const SEED_USERS: User[] = [
  // OWNER
  { 
    id: '00000000-0000-0000-0000-000000000001', 
    email: 'owner@demo.cz', 
    name: 'Олександр Власник', 
    role: 'OWNER', 
    theme: 'light', 
    language: 'uk', 
    status: 'ACTIVE',
    accessStatus: 'ACTIVE',
    hasPassword: true
  },
  // COORDINATOR
  { 
    id: '00000000-0000-0000-0000-000000000002', 
    email: 'coord@demo.cz', 
    name: 'Петро Координатор', 
    role: 'COORDINATOR', 
    theme: 'light', 
    language: 'uk', 
    status: 'ACTIVE',
    accessStatus: 'ACTIVE',
    hasPassword: true
  },
  // WORKERS (Factory 1)
  { 
    id: '00000000-0000-0000-0000-000000000003', 
    email: 'worker.test@demo.cz', 
    name: 'Іван Петренко', 
    role: 'WORKER', 
    theme: 'light', 
    language: 'uk', 
    status: 'ACTIVE', 
    factoryId: '00000000-0000-0000-0000-0000000000f1', 
    housingId: '00000000-0000-0000-0000-0000000000h1', 
    coordinatorId: '00000000-0000-0000-0000-000000000002',
    joinedAt: '2023-01-15',
    accessStatus: 'ACTIVE',
    hasPassword: true,
    paymentModel: 'AGENCY'
  },
  { 
    id: '00000000-0000-0000-0000-000000000004', 
    email: 'maria@worker.cz', 
    name: 'Марія Коваль', 
    role: 'WORKER', 
    theme: 'light', 
    language: 'uk', 
    status: 'ACTIVE', 
    factoryId: '00000000-0000-0000-0000-0000000000f1', 
    housingId: '00000000-0000-0000-0000-0000000000h1', 
    coordinatorId: '00000000-0000-0000-0000-000000000002',
    joinedAt: '2023-02-20',
    accessStatus: 'ACTIVE',
    hasPassword: true,
    paymentModel: 'AGENCY'
  },
  // WORKERS (Factory 2)
  { 
    id: '00000000-0000-0000-0000-000000000005', 
    email: 'andriy@worker.cz', 
    name: 'Андрій Сидоренко', 
    role: 'WORKER', 
    theme: 'light', 
    language: 'uk', 
    status: 'ACTIVE', 
    factoryId: '00000000-0000-0000-0000-0000000000f2', 
    housingId: '00000000-0000-0000-0000-0000000000h2', 
    coordinatorId: '00000000-0000-0000-0000-000000000002',
    joinedAt: '2023-03-10',
    accessStatus: 'ACTIVE',
    hasPassword: true,
    paymentModel: 'FACTORY'
  },
  { 
    id: '00000000-0000-0000-0000-000000000006', 
    email: 'olena@worker.cz', 
    name: 'Олена Бойко', 
    role: 'WORKER', 
    theme: 'light', 
    language: 'uk', 
    status: 'ACTIVE', 
    factoryId: '00000000-0000-0000-0000-0000000000f2', 
    housingId: '00000000-0000-0000-0000-0000000000h2', 
    coordinatorId: '00000000-0000-0000-0000-000000000002',
    joinedAt: '2023-04-05',
    accessStatus: 'ACTIVE',
    hasPassword: true,
    paymentModel: 'FACTORY'
  },
  // WORKERS (Factory 3)
  { 
    id: '00000000-0000-0000-0000-000000000007', 
    email: 'dmytro@worker.cz', 
    name: 'Дмитро Вовк', 
    role: 'WORKER', 
    theme: 'light', 
    language: 'uk', 
    status: 'ACTIVE', 
    factoryId: '00000000-0000-0000-0000-0000000000f3', 
    housingId: '00000000-0000-0000-0000-0000000000h2', 
    coordinatorId: '00000000-0000-0000-0000-000000000002',
    joinedAt: '2023-05-12',
    accessStatus: 'ACTIVE',
    hasPassword: true,
    paymentModel: 'FACTORY'
  },
  // TERMINATED WORKER
  { 
    id: '00000000-0000-0000-0000-000000000008', 
    email: 'taras@worker.cz', 
    name: 'Тарас Шевченко', 
    role: 'WORKER', 
    theme: 'light', 
    language: 'uk', 
    status: 'TERMINATED', 
    factoryId: '00000000-0000-0000-0000-0000000000f3', 
    coordinatorId: '00000000-0000-0000-0000-000000000002',
    joinedAt: '2023-01-01',
    terminationDate: past15Days,
    accessStatus: 'BLOCKED',
    hasPassword: true
  }
];

// ==========================================
// SEED DATA - FACTORIES
// ==========================================
export const SEED_FACTORIES: Factory[] = [
  { 
    id: '00000000-0000-0000-0000-0000000000f1', 
    name: 'Skoda Auto', 
    location: 'Mlada Boleslav', 
    status: 'ACTIVE', 
    coordinatorId: '00000000-0000-0000-0000-000000000002',
    coordinatorIds: ['00000000-0000-0000-0000-000000000002'],
    positions: ['Operator', 'Welder', 'Forklift Driver'],
    activeWorkerCount: 2,
    assignedHousingIds: ['00000000-0000-0000-0000-0000000000h1']
  },
  { 
    id: '00000000-0000-0000-0000-0000000000f2', 
    name: 'Lego Production', 
    location: 'Kladno', 
    status: 'ACTIVE', 
    coordinatorId: '00000000-0000-0000-0000-000000000002',
    coordinatorIds: ['00000000-0000-0000-0000-000000000002'],
    positions: ['Packer', 'Quality Control'],
    activeWorkerCount: 2
  },
  { 
    id: '00000000-0000-0000-0000-0000000000f3', 
    name: 'Foxconn', 
    location: 'Pardubice', 
    status: 'ACTIVE', 
    coordinatorId: '00000000-0000-0000-0000-000000000002',
    coordinatorIds: ['00000000-0000-0000-0000-000000000002'],
    positions: ['Assembler', 'Technician'],
    activeWorkerCount: 1
  }
];

// ==========================================
// SEED DATA - HOUSING
// ==========================================
export const SEED_HOUSING: Housing[] = [
  { 
    id: '00000000-0000-0000-0000-0000000000h1', 
    address: 'Ubytovna Mlada, Palackeho 12', 
    capacity: 20, 
    occupied: 2, 
    status: 'ACTIVE', 
    type: 'Гуртожиток', 
    pricePerMonth: 4500,
    coordinatorId: '00000000-0000-0000-0000-000000000002'
  },
  { 
    id: '00000000-0000-0000-0000-0000000000h2', 
    address: 'Apartments Kladno, Prazska 55', 
    capacity: 10, 
    occupied: 3, 
    status: 'ACTIVE', 
    type: 'Квартира', 
    pricePerMonth: 5500,
    coordinatorId: '00000000-0000-0000-0000-000000000002'
  }
];

export const SEED_ROOMS: HousingRoom[] = [
  { id: '00000000-0000-0000-0000-0000000000r1', housingId: '00000000-0000-0000-0000-0000000000h1', number: '101', capacity: 4 },
  { id: '00000000-0000-0000-0000-0000000000r2', housingId: '00000000-0000-0000-0000-0000000000h1', number: '102', capacity: 4 },
  { id: '00000000-0000-0000-0000-0000000000r3', housingId: '00000000-0000-0000-0000-0000000000h2', number: 'A1', capacity: 2 },
  { id: '00000000-0000-0000-0000-0000000000r4', housingId: '00000000-0000-0000-0000-0000000000h2', number: 'A2', capacity: 2 }
];

export const SEED_BEDS: HousingBed[] = [
  { id: '00000000-0000-0000-0000-0000000000b1', roomId: '00000000-0000-0000-0000-0000000000r1', number: '1', status: 'OCCUPIED', workerId: '00000000-0000-0000-0000-000000000003' },
  { id: '00000000-0000-0000-0000-0000000000b2', roomId: '00000000-0000-0000-0000-0000000000r1', number: '2', status: 'OCCUPIED', workerId: '00000000-0000-0000-0000-000000000004' },
  { id: '00000000-0000-0000-0000-0000000000b3', roomId: '00000000-0000-0000-0000-0000000000r1', number: '3', status: 'FREE' },
  { id: '00000000-0000-0000-0000-0000000000b4', roomId: '00000000-0000-0000-0000-0000000000r1', number: '4', status: 'FREE' },
  { id: '00000000-0000-0000-0000-0000000000b5', roomId: '00000000-0000-0000-0000-0000000000r3', number: '1', status: 'OCCUPIED', workerId: '00000000-0000-0000-0000-000000000005' },
  { id: '00000000-0000-0000-0000-0000000000b6', roomId: '00000000-0000-0000-0000-0000000000r3', number: '2', status: 'OCCUPIED', workerId: '00000000-0000-0000-0000-000000000006' },
  { id: '00000000-0000-0000-0000-0000000000b7', roomId: '00000000-0000-0000-0000-0000000000r4', number: '1', status: 'OCCUPIED', workerId: '00000000-0000-0000-0000-000000000007' },
  { id: '00000000-0000-0000-0000-0000000000b8', roomId: '00000000-0000-0000-0000-0000000000r4', number: '2', status: 'FREE' }
];

// ==========================================
// SEED DATA - REQUESTS
// ==========================================
export const SEED_WORKER_REQUESTS: WorkerRequest[] = [
  { 
    id: 'req1', 
    workerId: 'w1', 
    type: 'VACATION', 
    status: 'PENDING', 
    title: 'Відпустка в серпні',
    body: 'Хочу поїхати додому на 2 тижні.',
    dateFrom: '2026-08-01', 
    dateTo: '2026-08-14', 
    createdAt: todayStr,
    priority: 'MEDIUM'
  },
  { 
    id: 'req2', 
    workerId: 'w2', 
    type: 'ADVANCE_REQUEST', 
    status: 'APPROVED', 
    title: 'Аванс на продукти',
    body: 'Прошу видати аванс 2000 крон.',
    createdAt: past15Days,
    priority: 'HIGH',
    updatedAt: past15Days
  },
  { 
    id: 'req3', 
    workerId: 'w3', 
    type: 'DOCUMENT_ISSUE', 
    status: 'NEW', 
    title: 'Проблема з візою',
    body: 'Моя віза закінчується, потрібна допомога.',
    createdAt: todayStr,
    priority: 'HIGH'
  },
  { 
    id: 'req4', 
    workerId: 'w4', 
    type: 'HOUSING_MOVE', 
    status: 'REJECTED', 
    title: 'Зміна кімнати',
    body: 'Хочу переселитися в кімнату 102.',
    coordinatorComment: 'Кімната 102 зайнята.',
    createdAt: past60Days,
    priority: 'LOW',
    updatedAt: past60Days
  },
  { 
    id: 'req5', 
    workerId: 'w5', 
    type: 'OTHER', 
    status: 'DONE', 
    title: 'Довідка про доходи',
    body: 'Потрібна довідка для банку.',
    createdAt: past15Days,
    priority: 'MEDIUM',
    updatedAt: todayStr
  }
] as any;

// ==========================================
// SEED DATA - DOCUMENTS
// ==========================================
export const SEED_DOCUMENTS: WorkerDocument[] = [
  { id: 'd1', workerId: 'w1', type: 'PASSPORT', status: 'VALID', expiryDate: '2028-01-01', uploadDate: '2023-01-15', imageUrl: 'https://placehold.co/400x600?text=Passport' },
  { id: 'd2', workerId: 'w1', type: 'VISA', status: 'EXPIRING', expiryDate: '2026-04-01', uploadDate: '2023-01-15', imageUrl: 'https://placehold.co/400x600?text=Visa' },
  { id: 'd3', workerId: 'w2', type: 'PASSPORT', status: 'VALID', expiryDate: '2029-05-20', uploadDate: '2023-02-20', imageUrl: 'https://placehold.co/400x600?text=Passport' },
  { id: 'd4', workerId: 'w3', type: 'INSURANCE', status: 'EXPIRED', expiryDate: '2025-12-31', uploadDate: '2023-03-10', imageUrl: 'https://placehold.co/400x600?text=Insurance' },
  { id: 'd5', workerId: 'w4', type: 'CONTRACT', status: 'VALID', expiryDate: '2026-12-31', uploadDate: '2023-04-05', imageUrl: 'https://placehold.co/400x600?text=Contract' },
  { id: 'd6', workerId: 'w5', type: 'PASSPORT', status: 'UPLOADED', expiryDate: '', uploadDate: todayStr, imageUrl: 'https://placehold.co/400x600?text=New+Passport' }, 
  { id: 'd7', workerId: 'w5', type: 'VISA', status: 'OCR_DONE', expiryDate: '2027-01-01', uploadDate: todayStr, imageUrl: 'https://placehold.co/400x600?text=New+Visa', extractedFieldsJson: '{"expiry": "2027-01-01", "number": "V123456"}' },
  { id: 'd8', workerId: 'w6', type: 'PASSPORT', status: 'VALID', expiryDate: '2030-01-01', uploadDate: '2023-01-01', imageUrl: 'https://placehold.co/400x600?text=Passport' }
];

// ==========================================
// SEED DATA - ADVANCES
// ==========================================
export const SEED_ADVANCES: Advance[] = [
  { id: 'adv1', workerId: 'w1', amount: 1000, currency: 'CZK', status: 'PAID', date: past60Days, deductedFromSalary: true, deductedMonth: '2026-02', givenByUserId: 'u2' },
  { id: 'adv2', workerId: 'w1', amount: 2000, currency: 'CZK', status: 'PAID', date: past15Days, deductedFromSalary: false, givenByUserId: 'u2' }, 
  { id: 'adv3', workerId: 'w2', amount: 1500, currency: 'CZK', status: 'APPROVED', date: todayStr, givenByUserId: 'u2' },
  { id: 'adv4', workerId: 'w3', amount: 1000, currency: 'CZK', status: 'PENDING', date: todayStr, givenByUserId: 'u2' },
  { id: 'adv5', workerId: 'w4', amount: 5000, currency: 'CZK', status: 'REJECTED', date: past15Days, comment: 'Завеликий ліміт', givenByUserId: 'u2' },
  { id: 'adv6', workerId: 'w5', amount: 1000, currency: 'CZK', status: 'PAID', date: past60Days, deductedFromSalary: true, deductedMonth: '2026-02', givenByUserId: 'u1' }
];

// ==========================================
// SEED DATA - PAYROLL
// ==========================================
export const SEED_PAYROLL_BATCHES: PayrollBatch[] = [
  { id: 'pb1', month: '2026-02', factoryId: 'f1', fileUrl: '/files/payroll_feb.xlsx', uploadedBy: 'u2', roleUploaded: 'COORDINATOR', status: 'APPLIED', createdAt: past15Days }
];

export const SEED_PAYROLL_LINES: PayrollLine[] = [
  { id: 'pl1', batchId: 'pb1', workerId: 'w1', net: 25000, hours: 160, rate: 150, deductions: 1000, detectedAdvancesTotal: 1000, status: 'CONFIRMED' },
  { id: 'pl2', batchId: 'pb1', workerId: 'w2', net: 24000, hours: 155, rate: 150, deductions: 0, detectedAdvancesTotal: 0, status: 'CONFIRMED' }
];

// ==========================================
// SEED DATA - TASKS
// ==========================================
export const SEED_TASKS: Task[] = [
  { id: 't1', coordinatorId: 'u2', title: 'Перевірити документи Івана', description: 'Віза закінчується', priority: 'HIGH', status: 'OPEN', createdAt: todayStr },
  { id: 't2', coordinatorId: 'u2', title: 'Замовити форму для нових', priority: 'MEDIUM', status: 'OPEN', createdAt: todayStr },
  { id: 't3', coordinatorId: 'u2', title: 'Звіт по авансам', priority: 'LOW', status: 'DONE', createdAt: past15Days, doneAt: todayStr },
  { id: 't4', coordinatorId: 'u2', title: 'Зустріти групу з України', priority: 'HIGH', status: 'OPEN', dueDate: '2026-03-10', createdAt: todayStr },
  { id: 't5', coordinatorId: 'u2', title: 'Оновити дані по житлу', priority: 'MEDIUM', status: 'OPEN', createdAt: past15Days },
  { id: 't6', coordinatorId: 'u2', title: 'Підготувати договір для Марії', priority: 'HIGH', status: 'DONE', createdAt: past60Days, doneAt: past15Days }
];

// ==========================================
// SEED DATA - CHATS
// ==========================================
export const SEED_CHAT_GROUPS: ChatGroup[] = [
  { id: 'cg1', name: 'Координатори (Загальний)', type: 'GROUP', participantIds: ['u1', 'u2'], createdBy: 'u1', createdAt: past60Days },
  { id: 'dm1', name: 'Іван Петренко', type: 'DM', participantIds: ['u2', 'w1'], createdBy: 'w1', createdAt: past60Days }
];

export const SEED_CHAT_MESSAGES: ChatMessage[] = [
  { id: 'cm1', chatId: 'dm1', senderId: 'u2', text: 'Привіт, Іване. Тобі призначено зміну A.', createdAt: past15Days, readBy: ['u2', 'w1'] },
  { id: 'cm2', chatId: 'dm1', senderId: 'w1', text: 'Дякую, зрозумів.', createdAt: past15Days, readBy: ['w1', 'u2'] },
  { id: 'cm3', chatId: 'cg1', senderId: 'u1', text: 'Нагадую про звіт.', createdAt: todayStr, readBy: ['u1'] }
];

// ==========================================
// SEED DATA - OTHER
// ==========================================
export const SEED_QNA: QnA[] = [
  {
    id: 'tpl_advance',
    title: 'Як взяти аванс',
    triggers: ['аванс', 'гроші', 'зп', 'зарплата'],
    category: 'Фінанси',
    language: 'uk',
    conditions: { workerStatus: 'ACTIVE' },
    answer: 'Ви можете подати заявку на аванс безпосередньо через систему. Стандартна сума авансу становить 1000 CZK. Видача відбувається щочетверга та щоп\'ятниці.',
    actions: ['REQUEST_ADVANCE'],
    priority: 10,
    isActive: true,
    createdBy: 'Олександр Власник',
    createdAt: '2023-11-01T10:00:00Z'
  }
];

export const SEED_AUDIT: AuditLog[] = [
  { id: 'al1', timestamp: past15Days, userId: 'u2', userEmail: 'coord@demo.cz', role: 'COORDINATOR', action: 'CREATE', entity: 'Advance', details: 'Issued advance to w1' },
  { id: 'al2', timestamp: todayStr, userId: 'w1', userEmail: 'ivan@worker.cz', role: 'WORKER', action: 'UPLOAD', entity: 'Document', details: 'Uploaded Passport' }
];

export const SEED_NOTIFICATIONS: AppNotification[] = [
  { id: 'n1', userId: 'u2', title: 'Новий документ', message: 'Іван завантажив паспорт', type: 'INFO', isRead: false, createdAt: todayStr, linkTo: 'DOCUMENTS' },
  { id: 'n2', userId: 'w1', title: 'Аванс погоджено', message: 'Ваш запит на аванс 2000 CZK погоджено.', type: 'SUCCESS', isRead: false, createdAt: todayStr, linkTo: 'ADVANCES' }
];

export const SEED_REGISTRATION_LINKS: RegistrationLink[] = [
  { id: '00000000-0000-0000-0000-0000000000l1', token: 'GLOBAL2026', currentUses: 50, createdBy: '00000000-0000-0000-0000-000000000001', status: 'ACTIVE', createdAt: '2023-01-01', isGlobal: true, role: 'WORKER' }
];

export const SEED_NOTES: Note[] = [];
export const SEED_WORKER_NOTES: WorkerNote[] = [];
export const SEED_BLACKLIST: BlacklistEntry[] = [];
export const SEED_BROADCASTS: Broadcast[] = [];
export const SEED_SYSTEM_REQUESTS: SystemRequest[] = [];
export const SEED_AILOGS: AILog[] = [];
export const SEED_SHIFTS: Shift[] = [
  { id: 's1', workerId: 'w1', factoryId: 'f1', date: todayStr, hours: 8, status: 'PLANNED', shiftCode: 'MORNING' },
  { id: 's2', workerId: 'w1', factoryId: 'f1', date: past15Days, hours: 12, status: 'COMPLETED', shiftCode: 'NIGHT' },
  { id: 's3', workerId: 'w2', factoryId: 'f1', date: todayStr, hours: 8, status: 'PLANNED', shiftCode: 'AFTERNOON' }
];

export const SEED_SHIFT_SCHEDULES: ShiftSchedule[] = [
  { id: 'sch1', factoryId: 'f1', name: 'Ранкова зміна', startTime: '06:00', endTime: '14:00', daysOfWeek: [1,2,3,4,5], status: 'ACTIVE', createdBy: 'u1', createdAt: '2023-01-01' },
  { id: 'sch2', factoryId: 'f1', name: 'Денна зміна', startTime: '14:00', endTime: '22:00', daysOfWeek: [1,2,3,4,5], status: 'ACTIVE', createdBy: 'u1', createdAt: '2023-01-01' },
  { id: 'sch3', factoryId: 'f1', name: 'Нічна зміна', startTime: '22:00', endTime: '06:00', daysOfWeek: [1,2,3,4,5], status: 'ACTIVE', createdBy: 'u1', createdAt: '2023-01-01' },
  { id: 'sch4', factoryId: 'f2', name: '12 годин (день)', startTime: '08:00', endTime: '20:00', daysOfWeek: [1,2,3,4,5,6], status: 'ACTIVE', createdBy: 'u1', createdAt: '2023-01-01' }
];

export const SEED_WORKER_SHIFT_ACCESSES: WorkerShiftAccess[] = [
  { id: 'wsa1', workerId: 'w1', factoryId: 'f1', allowedShiftIds: ['sch1', 'sch2', 'sch3'], selectedShiftId: 'sch1', selectionStatus: 'APPROVED', updatedAt: todayStr },
  { id: 'wsa2', workerId: 'w2', factoryId: 'f1', allowedShiftIds: ['sch1', 'sch2'], selectedShiftId: 'sch2', selectionStatus: 'PENDING', updatedAt: todayStr }
];
export const SEED_PAYROLLS: Payroll[] = [
  // 1. AGENTURA PODMÍNKA, SIMPLE
  { 
    id: 'p1', workerId: 'w1', factoryId: 'f1', month: '2026-02', 
    workedHours: 160, hourlyRate: 150, baseSalary: 24000, 
    netPay: 24000, status: 'PAID', advanceDeductions: 0, housingDeductions: 0,
    grossPay: 24000
  },
  // 2. AGENTURA PODMÍNKA WITH ADVANCE
  { 
    id: 'p2', workerId: 'w2', factoryId: 'f1', month: '2026-02', 
    workedHours: 180, hourlyRate: 150, baseSalary: 27000, 
    netPay: 22000, status: 'PAID', advanceDeductions: 5000, housingDeductions: 0,
    grossPay: 27000
  },
  // 3. KMENOVÝ PRACOVNÍK WITH BONUSES
  { 
    id: 'p3', workerId: 'w3', factoryId: 'f2', month: '2026-02', 
    workedHours: 160, hourlyRate: 180, baseSalary: 28800, 
    bonus: 3000, premium: 1500,
    netPay: 26500, status: 'PAID', advanceDeductions: 0, housingDeductions: 0,
    grossPay: 33300, tax: 3500, socialInsurance: 2100, healthInsurance: 1200
  },
  // 4. KMENOVÝ PRACOVNÍK WITH FULL SET OF ADDITIONS
  { 
    id: 'p4', workerId: 'w4', factoryId: 'f2', month: '2026-02', 
    workedHours: 180, hourlyRate: 180, baseSalary: 32400, 
    nightHours: 20, weekendHours: 16, holidayHours: 8, overtimeHours: 10,
    bonus: 2000, premium: 1000, otherBonuses: 500, housingCompensation: 1500,
    netPay: 32000, status: 'PAID', advanceDeductions: 2000, housingDeductions: 0,
    grossPay: 40000, tax: 4000, socialInsurance: 2500, healthInsurance: 1500
  },
  // 5. COMPLEX EXAMPLE FOR LOGIC CHECK
  { 
    id: 'p5', workerId: 'w5', factoryId: 'f3', month: '2026-02', 
    workedHours: 200, hourlyRate: 200, baseSalary: 40000, 
    nightHours: 40, weekendHours: 24, holidayHours: 16, overtimeHours: 20,
    vacationHours: 16, sickLeaveHours: 8,
    bonus: 5000, premium: 2000, otherBonuses: 1000, housingCompensation: 2000,
    penalty: 500, otherDeductions: 300,
    netPay: 45000, status: 'PAID', advanceDeductions: 3000, housingDeductions: 4000,
    grossPay: 60000, tax: 6000, socialInsurance: 3500, healthInsurance: 2000, employerCost: 80000
  }
];
