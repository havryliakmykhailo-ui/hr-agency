-- Повний SQL скрипт для Supabase (Agency ERP)
-- Виконайте цей скрипт у SQL Editor вашого Supabase проекту

-- Увімкнення розширення для UUID
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Користувачі (Users)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL,
  status TEXT NOT NULL,
  phone TEXT,
  dob DATE,
  gender TEXT,
  "hourlyRate" NUMERIC,
  "avgHours" NUMERIC,
  "joinedAt" DATE,
  "terminationDate" DATE,
  "factoryId" UUID,
  "housingId" UUID,
  "roomId" UUID,
  "bedId" UUID,
  "coordinatorId" UUID,
  "ownerId" UUID,
  "accessStatus" TEXT DEFAULT 'ACTIVE',
  "verificationStatus" TEXT DEFAULT 'PENDING',
  "hasPassword" BOOLEAN DEFAULT false,
  "registeredViaLinkId" UUID,
  theme TEXT DEFAULT 'light',
  language TEXT DEFAULT 'uk',
  avatar TEXT,
  iban TEXT,
  "passportNumber" TEXT,
  "passportExpiry" DATE,
  "visaType" TEXT,
  "visaExpiry" DATE,
  pesel TEXT,
  "insuranceName" TEXT,
  "insuranceExpiry" DATE,
  "birthPlace" TEXT,
  "shiftCode" TEXT,
  position TEXT,
  "paymentModel" TEXT,
  "housingType" TEXT,
  "housingAmount" NUMERIC,
  viber TEXT,
  telegram TEXT,
  whatsapp TEXT,
  "isLeaving" BOOLEAN DEFAULT false,
  "leaveStatus" TEXT DEFAULT 'NONE',
  "leaveDate" DATE,
  "leaveReason" TEXT,
  "leaveRequestDate" DATE,
  "calculationConditions" TEXT,
  "calculationLogic" TEXT,
  "importTemplate" TEXT,
  tags JSONB DEFAULT '[]'::jsonb,
  "addressUA" TEXT,
  "addressCZ" TEXT,
  "rodneCislo" TEXT,
  "maritalStatus" BOOLEAN,
  "childrenCount" INTEGER,
  "childrenAges" JSONB DEFAULT '[]'::jsonb,
  "fixFields" JSONB DEFAULT '[]'::jsonb,
  "fixComment" TEXT,
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Заводи (Factories)
CREATE TABLE IF NOT EXISTS public.factories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  location TEXT,
  status TEXT DEFAULT 'ACTIVE',
  "marginPercent" NUMERIC,
  "commercialTerms" TEXT,
  contacts JSONB DEFAULT '[]'::jsonb,
  "churnRate" NUMERIC,
  "avgHours" NUMERIC,
  "hourlyRateAgency" NUMERIC,
  positions JSONB DEFAULT '[]'::jsonb,
  "positionsList" JSONB DEFAULT '[]'::jsonb,
  "factoryModelConfig" JSONB,
  "agencyModelConfig" JSONB,
  "coordinatorId" UUID REFERENCES public.users(id),
  "coordinatorIds" UUID[] DEFAULT '{}'::uuid[],
  "baseRate" NUMERIC,
  rates JSONB DEFAULT '[]'::jsonb,
  "assignedHousingIds" UUID[] DEFAULT '{}'::uuid[],
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Житло (Housing)
CREATE TABLE IF NOT EXISTS public.housing (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  address TEXT NOT NULL,
  capacity INTEGER,
  occupied INTEGER DEFAULT 0,
  status TEXT DEFAULT 'ACTIVE',
  type TEXT,
  "pricePerMonth" NUMERIC,
  "fixedPriceTotal" NUMERIC,
  amenities JSONB DEFAULT '[]'::jsonb,
  "coordinatorId" UUID REFERENCES public.users(id),
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Кімнати (Rooms)
CREATE TABLE IF NOT EXISTS public.rooms (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "housingId" UUID REFERENCES public.housing(id) ON DELETE CASCADE,
  number TEXT NOT NULL,
  capacity INTEGER,
  gender TEXT,
  amenities JSONB DEFAULT '[]'::jsonb,
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Ліжка (Beds)
CREATE TABLE IF NOT EXISTS public.beds (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "roomId" UUID REFERENCES public.rooms(id) ON DELETE CASCADE,
  number TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'FREE',
  price NUMERIC,
  "workerId" UUID REFERENCES public.users(id) ON DELETE SET NULL,
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. Посилання для реєстрації (Registration Links)
CREATE TABLE IF NOT EXISTS public.registration_links (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  token TEXT UNIQUE NOT NULL,
  "factoryId" UUID REFERENCES public.factories(id),
  "housingId" UUID REFERENCES public.housing(id),
  "expiresAt" TIMESTAMP WITH TIME ZONE,
  "maxUses" INTEGER,
  "currentUses" INTEGER DEFAULT 0,
  "createdBy" UUID REFERENCES public.users(id),
  status TEXT NOT NULL,
  "isGlobal" BOOLEAN DEFAULT false,
  role TEXT NOT NULL,
  "registeredUserId" UUID REFERENCES public.users(id),
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. Аванси (Advances)
CREATE TABLE IF NOT EXISTS public.advances (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "workerId" UUID REFERENCES public.users(id),
  amount NUMERIC NOT NULL,
  currency TEXT DEFAULT 'CZK',
  status TEXT DEFAULT 'PENDING',
  date DATE DEFAULT CURRENT_DATE,
  "qrCodeUrl" TEXT,
  "payrollId" UUID,
  comment TEXT,
  "givenByUserId" UUID REFERENCES public.users(id),
  "deductedFromSalary" BOOLEAN DEFAULT false,
  "deductedMonth" TEXT,
  "deductedPayrollBatchId" UUID,
  "deductedAt" TIMESTAMP WITH TIME ZONE,
  "deductedBy" UUID REFERENCES public.users(id),
  notes TEXT,
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 8. Зарплати (Payrolls)
CREATE TABLE IF NOT EXISTS public.payrolls (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "workerId" UUID REFERENCES public.users(id),
  "factoryId" UUID REFERENCES public.factories(id),
  month TEXT NOT NULL,
  "manualCoefficients" JSONB,
  "rateType" TEXT,
  "hourlyRate" NUMERIC,
  "workedHours" NUMERIC,
  "dayHours" NUMERIC,
  "nightHours" NUMERIC,
  "weekendHours" NUMERIC,
  "holidayHours" NUMERIC,
  "overtimeHours" NUMERIC,
  "vacationHours" NUMERIC,
  "sickLeaveHours" NUMERIC,
  "unpaidLeaveHours" NUMERIC,
  "baseSalary" NUMERIC DEFAULT 0,
  "overtimeMultiplier" NUMERIC,
  "holidayMultiplier" NUMERIC,
  "nightMultiplier" NUMERIC,
  "weekendMultiplier" NUMERIC,
  bonus NUMERIC,
  premium NUMERIC,
  "otherBonuses" NUMERIC,
  "housingCompensation" NUMERIC,
  "prumerVydalek" NUMERIC,
  "signedTaxDeclaration" BOOLEAN,
  "monthlyTaxRelief" NUMERIC,
  "childBonus" NUMERIC,
  "extraTaxReliefs" NUMERIC,
  "advanceDeductions" NUMERIC DEFAULT 0,
  "advanceIds" UUID[] DEFAULT '{}'::uuid[],
  "housingType" TEXT,
  "housingDeductions" NUMERIC DEFAULT 0,
  penalty NUMERIC,
  "otherDeductions" NUMERIC,
  "socialInsurance" NUMERIC,
  "healthInsurance" NUMERIC,
  tax NUMERIC,
  "grossPay" NUMERIC,
  "employerCost" NUMERIC,
  "netPay" NUMERIC DEFAULT 0,
  adjustments NUMERIC,
  note TEXT,
  status TEXT DEFAULT 'DRAFT',
  "statusChangedBy" UUID REFERENCES public.users(id),
  "statusUpdatedAt" TIMESTAMP WITH TIME ZONE,
  "paymentDate" DATE,
  "qrCodeUrl" TEXT,
  "importedFrom" TEXT,
  "templateId" UUID,
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 9. Задачі (Tasks)
CREATE TABLE IF NOT EXISTS public.tasks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "coordinatorId" UUID REFERENCES public.users(id),
  title TEXT NOT NULL,
  description TEXT,
  priority TEXT DEFAULT 'MEDIUM',
  status TEXT DEFAULT 'OPEN',
  "dueDate" DATE,
  "doneAt" TIMESTAMP WITH TIME ZONE,
  "sourceMessageId" UUID,
  "sourceChatId" UUID,
  "sourceType" TEXT,
  "createdFromRole" TEXT,
  "createdFromUserId" UUID REFERENCES public.users(id),
  "workerId" UUID REFERENCES public.users(id),
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 10. Стан додатка (App State)
CREATE TABLE IF NOT EXISTS public.app_state (
  id TEXT PRIMARY KEY DEFAULT 'current',
  state JSONB NOT NULL DEFAULT '{}'::jsonb,
  "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 11. Повідомлення (Notifications)
CREATE TABLE IF NOT EXISTS public.app_notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "userId" TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT DEFAULT 'INFO',
  "isRead" BOOLEAN DEFAULT false,
  "linkTo" TEXT,
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 12. Чорний список (Blacklist)
CREATE TABLE IF NOT EXISTS public.blacklist (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  reason TEXT,
  phone TEXT,
  "addedBy" TEXT,
  date DATE DEFAULT CURRENT_DATE,
  dob DATE,
  "docNumber" TEXT,
  "passportNumber" TEXT,
  "lastFactory" TEXT,
  comment TEXT,
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 13. Чат (Messages)
CREATE TABLE IF NOT EXISTS public.chat_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "chatId" UUID,
  "senderId" UUID REFERENCES public.users(id),
  "receiverId" UUID REFERENCES public.users(id),
  "groupId" UUID,
  text TEXT,
  "messageType" TEXT DEFAULT 'text',
  "audioUrl" TEXT,
  "durationSeconds" NUMERIC,
  transcript TEXT,
  "fileUrl" TEXT,
  "fileType" TEXT,
  "mimeType" TEXT,
  "fileName" TEXT,
  "previewUrl" TEXT,
  "documentCategory" TEXT,
  "ocrText" TEXT,
  "linkedToWorkerProfile" BOOLEAN DEFAULT false,
  "linkedWorkerId" UUID REFERENCES public.users(id),
  "attachmentUrl" TEXT,
  "attachmentType" TEXT,
  "taskId" UUID REFERENCES public.tasks(id),
  "taskStatus" TEXT,
  "readBy" UUID[] DEFAULT '{}'::uuid[],
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 14. Payroll Batches
CREATE TABLE IF NOT EXISTS public.payroll_batches (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  month TEXT NOT NULL,
  "factoryId" UUID REFERENCES public.factories(id),
  "fileUrl" TEXT NOT NULL,
  "uploadedBy" UUID REFERENCES public.users(id),
  "roleUploaded" TEXT,
  "parsedJson" JSONB,
  status TEXT DEFAULT 'DRAFT',
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 15. Payroll Lines
CREATE TABLE IF NOT EXISTS public.payroll_lines (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "batchId" UUID REFERENCES public.payroll_batches(id) ON DELETE CASCADE,
  "workerId" UUID REFERENCES public.users(id),
  "workerName" TEXT,
  gross NUMERIC,
  net NUMERIC NOT NULL,
  hours NUMERIC,
  rate NUMERIC,
  bonuses NUMERIC,
  deductions NUMERIC,
  "detectedAdvancesTotal" NUMERIC,
  "matchedConfidence" NUMERIC,
  status TEXT DEFAULT 'UNMATCHED',
  notes TEXT
);

-- 16. Payroll Coefficients
CREATE TABLE IF NOT EXISTS public.payroll_coefficients (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "factoryId" UUID REFERENCES public.factories(id),
  "workerId" UUID REFERENCES public.users(id),
  base NUMERIC NOT NULL,
  weekend NUMERIC NOT NULL,
  holiday NUMERIC NOT NULL,
  overtime NUMERIC NOT NULL,
  night NUMERIC NOT NULL,
  vacation NUMERIC NOT NULL,
  sick NUMERIC NOT NULL,
  bonus NUMERIC NOT NULL,
  premium NUMERIC NOT NULL,
  "housingCompensation" NUMERIC NOT NULL,
  "otherAdditions" NUMERIC NOT NULL
);

-- 17. Payroll Templates
CREATE TABLE IF NOT EXISTS public.payroll_templates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "factoryId" UUID REFERENCES public.factories(id),
  name TEXT NOT NULL,
  prompt TEXT NOT NULL,
  "isDefault" BOOLEAN DEFAULT false
);

-- 18. Payroll Files
CREATE TABLE IF NOT EXISTS public.payroll_files (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "payrollId" UUID REFERENCES public.payrolls(id) ON DELETE CASCADE,
  "workerId" UUID REFERENCES public.users(id),
  month TEXT NOT NULL,
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  type TEXT NOT NULL,
  "uploadedBy" UUID REFERENCES public.users(id),
  "uploadedAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 19. Payroll History
CREATE TABLE IF NOT EXISTS public.payroll_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "payrollId" UUID REFERENCES public.payrolls(id) ON DELETE CASCADE,
  "changedBy" UUID REFERENCES public.users(id),
  "changedAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  changes TEXT NOT NULL,
  "oldNetPay" NUMERIC NOT NULL,
  "newNetPay" NUMERIC NOT NULL,
  version INTEGER NOT NULL
);

-- 20. QnA
CREATE TABLE IF NOT EXISTS public.qna (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  language TEXT NOT NULL,
  triggers TEXT[] DEFAULT '{}'::text[],
  conditions JSONB,
  answer TEXT NOT NULL,
  actions TEXT[] DEFAULT '{}'::text[],
  priority INTEGER NOT NULL,
  "isActive" BOOLEAN DEFAULT true,
  "createdBy" UUID REFERENCES public.users(id),
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 21. AI Logs
CREATE TABLE IF NOT EXISTS public.ai_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "workerId" UUID REFERENCES public.users(id),
  "workerName" TEXT NOT NULL,
  question TEXT NOT NULL,
  "matchedTemplateId" UUID REFERENCES public.qna(id),
  "isResolved" BOOLEAN NOT NULL,
  feedback TEXT,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 22. Audit Logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  "userId" UUID REFERENCES public.users(id),
  "userEmail" TEXT NOT NULL,
  role TEXT NOT NULL,
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  "entityId" UUID,
  details TEXT NOT NULL,
  "diffJson" TEXT,
  "visibilityScope" TEXT
);

-- 23. Worker Generated Documents
CREATE TABLE IF NOT EXISTS public.worker_generated_documents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "workerId" UUID REFERENCES public.users(id),
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  "periodMonth" TEXT,
  "periodYear" TEXT,
  "periodFrom" DATE,
  "periodTo" DATE,
  "generatedAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  "generatedBy" UUID REFERENCES public.users(id),
  status TEXT NOT NULL,
  "fileUrl" TEXT,
  "pdfData" JSONB,
  "previewUrl" TEXT,
  "pdfUrl" TEXT,
  "htmlContent" TEXT,
  "templateData" JSONB,
  "fileName" TEXT,
  "storagePath" TEXT
);

-- 24. Worker Documents
CREATE TABLE IF NOT EXISTS public.worker_documents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "workerId" UUID REFERENCES public.users(id),
  type TEXT NOT NULL,
  status TEXT NOT NULL,
  "expiryDate" DATE,
  number TEXT,
  "uploadDate" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  "imageUrl" TEXT NOT NULL,
  "extractedFieldsJson" TEXT,
  "reviewedBy" UUID REFERENCES public.users(id),
  "reviewedAt" TIMESTAMP WITH TIME ZONE
);

-- 25. Shift Schedules
CREATE TABLE IF NOT EXISTS public.shift_schedules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "factoryId" UUID REFERENCES public.factories(id),
  name TEXT NOT NULL,
  description TEXT,
  "startTime" TIME NOT NULL,
  "endTime" TIME NOT NULL,
  "daysOfWeek" INTEGER[] DEFAULT '{}'::integer[],
  status TEXT NOT NULL,
  "createdBy" UUID REFERENCES public.users(id),
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 26. Worker Shift Access
CREATE TABLE IF NOT EXISTS public.worker_shift_access (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "workerId" UUID REFERENCES public.users(id),
  "factoryId" UUID REFERENCES public.factories(id),
  "allowedShiftIds" UUID[] DEFAULT '{}'::uuid[],
  "selectedShiftId" UUID REFERENCES public.shift_schedules(id),
  "selectionStatus" TEXT,
  "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 27. Shifts
CREATE TABLE IF NOT EXISTS public.shifts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "workerId" UUID REFERENCES public.users(id),
  "factoryId" UUID REFERENCES public.factories(id),
  date DATE NOT NULL,
  hours NUMERIC NOT NULL,
  status TEXT NOT NULL,
  "shiftCode" TEXT
);

-- 28. Broadcasts
CREATE TABLE IF NOT EXISTS public.broadcasts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  segment TEXT NOT NULL,
  channel TEXT NOT NULL,
  message TEXT NOT NULL,
  subject TEXT,
  "emailCount" INTEGER,
  "smsCount" INTEGER,
  "sentAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  "sentBy" UUID REFERENCES public.users(id)
);

-- 29. System Requests
CREATE TABLE IF NOT EXISTS public.system_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "fromId" UUID REFERENCES public.users(id),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL,
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 30. Notes
CREATE TABLE IF NOT EXISTS public.notes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  type TEXT NOT NULL,
  title TEXT,
  content TEXT NOT NULL,
  priority TEXT NOT NULL,
  deadline TIMESTAMP WITH TIME ZONE,
  links JSONB,
  "coordinatorId" UUID REFERENCES public.users(id),
  "coordinatorName" TEXT,
  "isDone" BOOLEAN DEFAULT false,
  "isPinned" BOOLEAN DEFAULT false,
  "isArchived" BOOLEAN DEFAULT false,
  "ownerComment" TEXT,
  "createdBy" UUID REFERENCES public.users(id),
  "creatorRole" TEXT,
  "assignedToOwner" BOOLEAN DEFAULT false,
  status TEXT,
  "completedAt" TIMESTAMP WITH TIME ZONE,
  "completedBy" UUID REFERENCES public.users(id),
  "visibleToOwner" BOOLEAN DEFAULT false,
  "visibleToCoordinator" BOOLEAN DEFAULT false,
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 31. Worker Notes
CREATE TABLE IF NOT EXISTS public.worker_notes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "workerId" UUID REFERENCES public.users(id),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 32. Worker Requests
CREATE TABLE IF NOT EXISTS public.worker_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "workerId" UUID REFERENCES public.users(id),
  type TEXT NOT NULL,
  status TEXT NOT NULL,
  title TEXT,
  body TEXT,
  priority TEXT,
  "dateFrom" DATE,
  "dateTo" DATE,
  reason TEXT,
  "preferredHousing" TEXT,
  "currentPosition" TEXT,
  "desiredPosition" TEXT,
  "attachmentUrl" TEXT,
  attachments TEXT[] DEFAULT '{}'::text[],
  "coordinatorComment" TEXT,
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 33. Chat Groups
CREATE TABLE IF NOT EXISTS public.chat_groups (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  "participantIds" UUID[] DEFAULT '{}'::uuid[],
  "createdBy" UUID REFERENCES public.users(id),
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  "lastMessageAt" TIMESTAMP WITH TIME ZONE
);

